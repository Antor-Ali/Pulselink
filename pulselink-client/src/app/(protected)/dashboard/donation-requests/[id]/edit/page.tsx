"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DonationRequestForm } from "@/components/donation-request/DonationRequestForm";
import { apiFetch } from "@/lib/api-client";
import { updateDonationRequest, getDonationRequestById } from "@/services/donation-request.service";
import type { DonationRequestFormValues } from "@/validations/donation-request.validation";

type Me = { id: string; name: string; email: string; status: "active" | "blocked"; role: "donor" | "volunteer" | "admin" };

export default function EditDonationRequestPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [request, setRequest] = useState<any>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      getDonationRequestById(params.id).then((res) => {
        if (mounted) setRequest(res.data.request);
      }),
      apiFetch<{ data: { user: Me } }>("/api/users/me", { method: "GET" }).then((res) => {
        if (mounted) setMe(res.data.user);
      }),
    ]).catch((err) => {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Please log in to edit this request.");
        router.replace("/login");
        return;
      }
      toast.error("Failed to load request.");
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [params.id, router]);

  const canEdit = request?.donationStatus === "pending" && me?.id === request?.requesterId;

  const onSubmit = async (values: DonationRequestFormValues) => {
    if (!canEdit) return;
    setSubmitting(true);
    try {
      await updateDonationRequest(params.id, values);
      toast.success("Donation request updated.");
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
        toast.error(err instanceof Error ? err.message : "You are not allowed to edit this request.");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not update donation request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading request...</div>
      </main>
    );
  }

  if (!request || !me) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Request not found.</div>
      </main>
    );
  }

  if (me.status === "blocked") {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-red-50 p-8 text-sm text-red-700">
          Your account is blocked. You cannot edit donation requests.
        </div>
      </main>
    );
  }

  if (!canEdit) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          You can only edit your own pending donation requests.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donor dashboard</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Edit donation request</h1>
            <p className="mt-2 text-sm text-muted-foreground">Update the details of your blood request.</p>
          </div>
          <Link href="/dashboard/my-donation-requests" className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary">My requests</Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-4 rounded-2xl border border-border bg-secondary/40 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requester name (read-only)</p>
              <p className="mt-1 text-sm font-medium text-foreground">{me.name}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requester email (read-only)</p>
              <p className="mt-1 text-sm font-medium text-foreground">{me.email}</p>
            </div>
          </div>

          <DonationRequestForm
            defaultValues={{
              recipientName: request.recipientName,
              recipientDistrict: request.recipientDistrict,
              recipientUpazila: request.recipientUpazila,
              hospitalName: request.hospitalName,
              fullAddress: request.fullAddress,
              bloodGroup: request.bloodGroup,
              donationDate: request.donationDate,
              donationTime: request.donationTime,
              requestMessage: request.requestMessage,
            }}
            onSubmit={onSubmit}
            submitLabel="Update donation request"
            submitting={submitting}
            requesterName={me.name}
            requesterEmail={me.email}
          />
        </div>
      </div>
    </main>
  );
}
