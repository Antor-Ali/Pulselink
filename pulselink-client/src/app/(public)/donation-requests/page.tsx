"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { getPublicDonationRequests } from "@/services/donation-request.service";
import type { DonationRequest } from "@/types/donation-request";
import { toast } from "sonner";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
};

export default function PublicRequestsPage() {
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    getPublicDonationRequests()
      .then((res) => {
        if (mounted) setItems(res.data.items);
      })
      .catch(() => toast.error("Failed to load requests."))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading requests...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Blood requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Donation requests</h1>
          </div>
          <Link href="/" className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition">
            Back home
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((r) => (
            <div key={r.id} className="rounded-3xl border border-border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{r.bloodGroup}</p>
                  <p className="mt-1 font-semibold text-foreground">{r.recipientName}</p>
                </div>
                <Link href={`/donation-requests/${r.id}`} className="rounded-xl border border-border px-3 py-1 text-xs text-primary hover:bg-secondary transition">
                  View details
                </Link>
              </div>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p><span className="font-medium text-foreground">Hospital:</span> {r.hospitalName}</p>
                <p><span className="font-medium text-foreground">Location:</span> {r.recipientUpazila}, {r.recipientDistrict}</p>
                <p><span className="font-medium text-foreground">Date:</span> {r.donationDate}</p>
              </div>
              <span
                className={`inline-flex mt-3 items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold border-amber-100 bg-amber-50 text-amber-700`}
              >
                {STATUS_LABEL[r.donationStatus] ?? r.donationStatus}
              </span>
            </div>
          ))}
          {items.length === 0 && (
            <div className="col-span-full rounded-3xl border border-border bg-white p-16 text-center shadow-sm">
              <p className="text-muted-foreground">No recent donation requests.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
