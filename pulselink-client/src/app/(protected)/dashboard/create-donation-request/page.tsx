"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DonationRequestForm } from "@/components/donation-request/DonationRequestForm";
import { apiFetch } from "@/lib/api-client";
import { createDonationRequest } from "@/services/donation-request.service";
import type { DonationRequestFormValues } from "@/validations/donation-request.validation";

type Me = { name: string; email: string; status: "active" | "blocked"; role: "donor" | "volunteer" | "admin" };

export default function CreateDonationRequestPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch<{ data: { user: Me } }>("/api/users/me", { method: "GET" });
        setMe(res.data.user);
      } catch (err) {
        const status = (err as Error & { status?: number }).status;
        if (status === 401) {
          toast.error("Please log in to create a donation request.");
          router.replace("/login");
          return;
        }
        toast.error(err instanceof Error ? err.message : "Could not load your profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const onSubmit = async (values: DonationRequestFormValues) => {
    setSubmitting(true);
    try {
      await createDonationRequest(values);
      toast.success("Donation request created.");
      router.push("/dashboard/my-donation-requests");
      router.refresh();
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      if (status === 403) {
        toast.error(err instanceof Error ? err.message : "You are not allowed to create a request.");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not create donation request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Create donation request</p>
          <h1 className="font-heading text-3xl font-bold text-foreground">Create donation request</h1>
            <p className="mt-2 text-sm text-muted-foreground">Post a blood need so donors can respond.</p>
          </div>
          <Link href="/dashboard/my-donation-requests" className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary">My requests</Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          {loading || !me ? (
            <p className="text-sm text-muted-foreground">Loading your profile...</p>
          ) : me.status === "blocked" ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Your account is blocked. You cannot create donation requests.</div>
          ) : !["donor", "volunteer", "admin"].includes(me.role) ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">You are not allowed to create donation requests.</div>
          ) : (
            <DonationRequestForm
              onSubmit={onSubmit}
              submitLabel="Create request"
              submitting={submitting}
              requesterName={me.name}
              requesterEmail={me.email}
            />
          )}
        </div>
      </div>
    </main>
  );
}
