"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Droplet,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/donation-request/StatusBadge";
import { getPublicDonationRequests } from "@/services/donation-request.service";
import { submitContact } from "@/services/contact.service";
import { useSession } from "@/lib/auth-client";
import type { DonationRequest } from "@/types/donation-request";

const fade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

const features = [
  {
    icon: ShieldCheck,
    title: "Verified donors",
    text: "Profiles are validated with blood group, district, and upazila so the right people can be found quickly.",
  },
  {
    icon: Search,
    title: "Local matching",
    text: "Search by blood group and district to find donors near the patient, reducing delays during critical moments.",
  },
  {
    icon: Wallet,
    title: "Transparent funding",
    text: "Support hospitals and community programs with trackable contributions that stay visible to the community.",
  },
  {
    icon: Users,
    title: "Volunteer network",
    text: "Volunteers can coordinate requests and help communities respond with care and coordination.",
  },
];

const steps = [
  {
    number: "01",
    title: "Share the need",
    text: "A requester posts a donation request with the blood group, location, hospital, and timing.",
  },
  {
    number: "02",
    title: "Find and respond",
    text: "Donors search by location or browse open requests and confirm their availability.",
  },
  {
    number: "03",
    title: "Donate and update",
    text: "The donation moves to in progress, then the requester marks it done or canceled when complete.",
  },
];

const stats = [
  { value: "64", label: "Districts covered" },
  { value: "8", label: "Blood groups" },
  { value: "350ml", label: "Standard donation" },
  { value: "10+", label: "Minutes to match" },
];

const formatDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
};

export default function HomePage() {
  const reduced = useReducedMotion();
  const { data: session } = useSession();
  const loggedIn = Boolean(session?.user);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoadingRequests(true);
    getPublicDonationRequests()
      .then((response) => {
        if (mounted) setRequests(response.data.items.slice(0, 3));
      })
      .catch(() => {
        if (mounted) setRequests([]);
      })
      .finally(() => {
        if (mounted) setLoadingRequests(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const updateField = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleContact = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.name.trim().length < 2 || !form.email.includes("@") || form.subject.trim().length < 3 || form.message.trim().length < 10) {
      toast.error("Please fill in all fields correctly.");
      return;
    }
    setSubmitting(true);
    try {
      await submitContact(form);
      toast.success("Thank you! Your message has been sent.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your message.");
    } finally {
      setSubmitting(false);
    }
  };

  const reveal = {
    initial: reduced ? false : fade.hidden,
    whileInView: fade.show,
    viewport: { once: true, margin: "-80px" },
    transition: { duration: reduced ? 0 : 0.6, ease: "easeOut" as const },
  };

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute -left-32 top-24 h-96 w-96 rounded-full bg-rose-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-orange-100/50 blur-3xl" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
            <motion.div {...reveal}>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-4 py-1.5 text-xs font-semibold text-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                A faster way to connect donors and patients
              </span>
              <h1 className="mt-6 font-heading text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Give blood.
                <br />
                <span className="text-primary">Share strength.</span>
                <br />
                Save lives.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                PulseLink connects donors with patients who need blood. Post a request, find matched donors, and keep everyone informed from first call to final update.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-accent"
                >
                  <Droplet className="h-4 w-4" />
                  Join as a donor
                </Link>
                <Link
                  href="/search"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-white px-6 py-3.5 text-sm font-semibold text-primary transition hover:bg-secondary"
                >
                  <Search className="h-4 w-4" />
                  Search donors
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> Free and simple
                </span>
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> Verified local listings
                </span>
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> No hidden fees
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: reduced ? 0 : 0.7, ease: "easeOut" }}
              className="relative"
            >
              <div className="relative rounded-[2rem] border border-border bg-white p-6 shadow-2xl shadow-primary/10 sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live request</p>
                    <p className="mt-1 font-heading text-2xl font-bold text-foreground">Urgent need</p>
                  </div>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <Droplet className="h-6 w-6" />
                  </span>
                </div>

                <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary to-accent p-5 text-white">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-sm text-white/80">Blood group needed</p>
                      <p className="font-heading text-5xl font-bold leading-none">O+</p>
                    </div>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">Pending</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-white/70">Recipient</p>
                      <p className="font-semibold">Rafiq Hossain</p>
                    </div>
                    <div>
                      <p className="text-white/70">Location</p>
                      <p className="font-semibold">Dhanmondi, Dhaka</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-[#FAFAFB] p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Calendar className="h-4 w-4 text-primary" /> Date
                    </p>
                    <p className="mt-2 text-sm font-semibold text-foreground">Tomorrow</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-[#FAFAFB] p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Clock className="h-4 w-4 text-primary" /> Time
                    </p>
                    <p className="mt-2 text-sm font-semibold text-foreground">10:30 AM</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border bg-white p-3">
                  <Avatar name="Ayesha Karim" size="md" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">Ayesha Karim</p>
                    <p className="text-xs text-muted-foreground">Donor nearby in Dhaka</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Available
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 text-xs font-semibold text-primary">
                  <HeartPulse className="h-4 w-4" />
                  Response time: about 10 minutes
                </div>
              </div>

              <div className="absolute -right-4 -top-5 hidden rounded-2xl border border-border bg-white px-4 py-3 shadow-xl sm:block">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Average response</p>
                <p className="font-heading text-xl font-bold text-primary">Under 15 min</p>
              </div>
              <div className="absolute -bottom-5 -left-3 hidden rounded-2xl border border-border bg-white px-4 py-3 shadow-xl sm:block">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Donation</p>
                <p className="text-sm font-semibold text-foreground">350 ml whole blood</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border bg-white">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-heading text-3xl font-bold text-primary">{stat.value}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest requests */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Fresh requests</p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Needed in your community
              </h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                Browse pending requests from patients and families. If you can help, open the details to confirm your availability.
              </p>
            </div>
            <Link
              href="/donation-requests"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
            >
              View all requests
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loadingRequests
              ? [0, 1, 2].map((item) => (
                  <div key={item} className="h-72 animate-pulse rounded-3xl border border-border bg-white/70" />
                ))
              : requests.map((request) => (
                  <motion.article
                    key={request.id}
                    {...reveal}
                    className="flex flex-col rounded-3xl border border-border bg-white p-6 shadow-sm transition hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-lg font-bold text-primary">
                        {request.bloodGroup}
                      </span>
                      <StatusBadge status={request.donationStatus} />
                    </div>
                    <h3 className="mt-4 font-heading text-xl font-bold text-foreground">{request.recipientName}</h3>
                    <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {request.recipientUpazila}, {request.recipientDistrict}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 shrink-0 text-primary" />
                      {formatDate(request.donationDate)} at {request.donationTime}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{request.hospitalName}</p>
                    <Link
                      href={`/donation-requests/${request.id}`}
                      className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent"
                    >
                      View request
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </motion.article>
                ))}
          </div>

          {!loadingRequests && requests.length === 0 && (
            <div className="mt-10 rounded-3xl border border-dashed border-border bg-white p-10 text-center">
              <p className="font-heading text-xl font-bold text-foreground">No pending requests right now</p>
              <p className="mt-2 text-sm text-muted-foreground">Check back soon, or create a request if you know someone who needs blood.</p>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="bg-gradient-to-b from-white to-[#FFF1F4] py-16 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Why PulseLink</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Built for speed, safety, and compassion
            </h2>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                {...reveal}
                transition={{ duration: reduced ? 0 : 0.5, delay: index * 0.05 }}
                className="flex h-full flex-col rounded-3xl border border-border bg-white p-6 shadow-sm"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <feature.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-heading text-lg font-bold text-foreground">{feature.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">How it works</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              From request to recovery
            </h2>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <motion.div key={step.number} {...reveal} transition={{ duration: reduced ? 0 : 0.5, delay: index * 0.08 }} className="relative">
                <div className="rounded-3xl border border-border bg-white p-7 shadow-sm">
                  <span className="font-heading text-5xl font-bold text-secondary/70">{step.number}</span>
                  <h3 className="mt-4 font-heading text-xl font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
                {index < steps.length - 1 && (
                  <ArrowRight className="absolute -right-6 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-primary/40 md:block" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Funding CTA */}
      <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="mx-auto w-full max-w-7xl">
          <motion.div
            {...reveal}
            className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-primary via-primary to-accent px-6 py-12 text-white sm:px-12 lg:py-16"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                  <Wallet className="h-3.5 w-3.5" /> Community funding
                </p>
                <h2 className="mt-4 font-heading text-3xl font-bold sm:text-4xl">
                  Strengthen the mission, one contribution at a time.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                  Funding supports community programs and lifesaving efforts. Give securely and see every contribution reflected in the community.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                {loggedIn ? (
                  <Link
                    href="/dashboard/funding"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-primary transition hover:bg-secondary"
                  >
                    Give funding
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-primary transition hover:bg-secondary"
                  >
                    Log in to give
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Create an account
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contact */}
      <section className="border-t border-border bg-white py-16 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Contact us</p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Let&apos;s talk about your next donation
              </h2>
              <p className="mt-4 max-w-md text-muted-foreground">
                Have a question about donating, a request, or the platform? Send us a message and our community team will get back to you.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  { icon: Phone, label: "Call us", value: "+880 2 5555 0123" },
                  { icon: Mail, label: "Email us", value: "support@pulselink.dev" },
                  { icon: MapPin, label: "Visit us", value: "Dhaka Medical College Area, Dhaka, Bangladesh" },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{item.label}</p>
                      <p className="mt-1 text-sm font-medium text-foreground">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <HeartPulse className="h-5 w-5 shrink-0" />
                <p>
                  For a medical emergency, call your local emergency number immediately. Do not wait for a reply on this form.
                </p>
              </div>
            </div>

            <motion.form
              {...reveal}
              onSubmit={handleContact}
              noValidate
              className="rounded-3xl border border-border bg-[#FAFAFB] p-6 shadow-sm sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium text-foreground">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    value={form.name}
                    onChange={updateField("name")}
                    required
                    className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium text-foreground">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={updateField("email")}
                    required
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    placeholder="you@example.com"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-medium text-foreground">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    value={form.subject}
                    onChange={updateField("subject")}
                    required
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    placeholder="How can we help?"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-foreground">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    value={form.message}
                    onChange={updateField("message")}
                    required
                    rows={5}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    placeholder="Write your message here..."
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Sending..." : "Send message"}
                {!submitting && <Send className="h-4 w-4" />}
              </button>
            </motion.form>
          </div>
        </div>
      </section>
    </div>
  );
}