"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/use-current-user";
import { createFunding, listFundings } from "@/services/funding.service";
import { toast } from "sonner";
import Link from "next/link";
import { Wallet, ChevronRight } from "lucide-react";

export default function FundingPage() {
  const { user } = useCurrentUser();
  const [amount, setAmount] = useState("");
  const [creating, setCreating] = useState(false);
  const [fundings, setFundings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    listFundings()
      .then((res) => {
        if (mounted) setFundings(res.data.fundings);
      })
      .catch(() => toast.error("Failed to load fundings."))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    setCreating(true);
    try {
      const res = await createFunding(value);
      const data = res.data;
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
      } else {
        toast.success("Funding created (demo mode).");
        setAmount("");
        setFundings((prev) => [data.funding, ...prev]);
      }
    } catch (err: any) {
      toast.error(err?.message || "Funding failed.");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading funding...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Support PulseLink</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Funding</h1>
          </div>
          <Link href="/dashboard" className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition">
            Back to dashboard
          </Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={create} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Donation amount (BDT)</label>
              <input
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 500"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                disabled={creating}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              In demo mode the checkout completes immediately. In production this opens the SSLcommerz payment page.
            </p>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-accent disabled:opacity-70 transition"
            >
              {creating ? "Creating..." : "Donate now"} <ChevronRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="mt-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your contributions</p>
            <span className="text-xs text-muted-foreground">{fundings.length} total</span>
          </div>
          <div className="space-y-3">
            {fundings.map((f) => (
              <div key={f.id} className="flex items-center justify-between rounded-xl border border-border p-3 bg-background">
                <div>
                  <p className="text-sm font-medium text-foreground">#{f.id.slice(0, 6)}</p>
                  <p className="text-xs text-muted-foreground">{new Date(f.createdAt).toLocaleDateString()} · {f.provider}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">৳{f.amount}</p>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      f.status === "success" ? "bg-green-50 text-green-700 border-green-100" : f.status === "failed" ? "bg-rose-50 text-rose-700 border-rose-100" : "bg-amber-50 text-amber-700 border-amber-100"
                    }`}
                  >
                    {f.status}
                  </span>
                </div>
              </div>
            ))}
            {fundings.length === 0 && <p className="text-sm text-muted-foreground">No contributions yet.</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
