"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Calendar, Clock, Droplet, Eye, MapPin } from "lucide-react";

import { getPublicDonationRequests } from "@/services/donation-request.service";
import type { PublicDonationRequest } from "@/types/donation-request";

const formatDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
};

export default function PublicRequestsPage() {
  const [items, setItems] = useState<PublicDonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    getPublicDonationRequests()
      .then((res) => {
        if (!mounted) return;
        setItems(res.data.items);
        setError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        const message = err instanceof Error ? err.message : "Failed to load donation requests.";
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Blood requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Donation Requests</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Browse blood donation requests that are currently pending. Log in to view full details and offer to donate.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary sm:self-auto"
          >
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-64 animate-pulse rounded-3xl border border-border bg-white/70" />
            ))}
          </div>
        ) : error && items.length === 0 ? (
          <div className="rounded-3xl border border-border bg-white p-12 text-center shadow-sm">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-border bg-white p-12 text-center shadow-sm sm:p-16">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Droplet className="h-6 w-6" />
            </span>
            <p className="mt-4 font-heading text-xl font-bold text-foreground">No pending donation requests</p>
            <p className="mt-1 text-sm text-muted-foreground">
              There are no pending requests right now. Please check back later.
            </p>
          </div>
        ) : (
          <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((request) => (
              <article
                key={request.id}
                className="flex h-full flex-col rounded-3xl border border-border bg-white p-6 shadow-sm transition hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Recipient
                    </p>
                    <h2 className="mt-1 truncate font-heading text-xl font-bold text-foreground">
                      {request.recipientName}
                    </h2>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-sm font-bold text-primary">
                    <Droplet className="h-4 w-4" /> {request.bloodGroup}
                  </span>
                </div>

                <dl className="mt-5 flex-1 space-y-3 text-sm text-muted-foreground">
                  <div className="flex items-start gap-2">
                    <dt className="sr-only">Recipient location</dt>
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <dd>
                      {request.recipientUpazila}, {request.recipientDistrict}
                    </dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <dt className="sr-only">Date</dt>
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <dd>{formatDate(request.donationDate)}</dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <dt className="sr-only">Time</dt>
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <dd>{request.donationTime}</dd>
                  </div>
                </dl>

                <Link
                  href={`/donation-requests/${request.id}`}
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent"
                >
                  <Eye className="h-4 w-4" /> View
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
