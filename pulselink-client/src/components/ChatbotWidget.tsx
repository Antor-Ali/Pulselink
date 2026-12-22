"use client";

import { useEffect, useRef, useState } from "react";
import { X, MessageCircle, Send, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { toast } from "sonner";

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

type Message = {
  id: string;
  role: "bot" | "user";
  content: string;
};

const quickQuestions = [
  "Am I eligible to donate?",
  "What happens during donation?",
  "How should I prepare?",
  "What aftercare do I need?",
];

const greeting =
  "Hi, I'm PulseLink's donation assistant. Ask me about eligibility, preparation, the donation process, or aftercare. Remember, this is general information, not medical advice.";

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: "welcome", role: "bot", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || sending) return;

    setInput("");
    setMessages((current) => [...current, { id: `user-${Date.now()}`, role: "user", content: text }]);
    setSending(true);

    try {
      const response = await apiFetch<ApiEnvelope<{ reply: string }>>("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      setMessages((current) => [...current, { id: `bot-${Date.now()}`, role: "bot", content: response.data.reply }]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reach the assistant.");
      setMessages((current) => [
        ...current,
        {
          id: `bot-error-${Date.now()}`,
          role: "bot",
          content: "I couldn't reach the assistant right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-xl shadow-primary/30 transition hover:bg-accent active:scale-95"
        aria-label={open ? "Close donation assistant" : "Open donation assistant"}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[min(70vh,560px) w-[min(92vw,390px)] flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-2xl">
          <div className="flex items-center gap-3 bg-gradient-to-r from-primary to-accent px-4 py-3.5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold">PulseLink Assistant</p>
              <p className="flex items-center gap-1.5 text-xs text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Typically replies in seconds
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded-lg p-1.5 transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#FAFAFB] px-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === "user"
                      ? "bg-primary text-white"
                      : "border border-border bg-white text-foreground shadow-sm"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl border border-border bg-white px-4 py-3 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border bg-white px-3 py-2.5">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {quickQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void send(question)}
                  disabled={sending}
                  className="rounded-full border border-border bg-[#FAFAFB] px-2.5 py-1.5 text-[11px] font-medium text-foreground/80 transition hover:border-primary/40 hover:text-primary disabled:opacity-60"
                >
                  {question}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about blood donation..."
                className="min-w-0 flex-1 rounded-xl border border-border bg-[#FAFAFB] px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                aria-label="Message for the donation assistant"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              General education only. Consult a healthcare professional for personal medical advice.
            </p>
          </div>
        </div>
      )}
    </>
  );
}