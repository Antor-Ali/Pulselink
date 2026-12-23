"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

import { DonationRequestForm } from "@/components/donation-request/DonationRequestForm";
import { useCurrentUser } from "@/lib/use-current-user";
import {
  getDonationRequestById,
  updateDonationRequest,
} from "@/services/donation-request.service";
import type { DonationRequestFormValues } from "@/validations/donation-request.validation";
import type { DonationRequest } from "@/types/donation-request";

export default function EditDonationRequestPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    getDonationRequestById(id)
      .then((res) => {
        if (mounted) {
          setRequest(res.data.request);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        const status = (err as Error & { status?: number }).status;
        if (status === 401) {
          router.replace("/login");
          return;
        }
        const message = err instanceof Error ? err.message : "Could not load donation request.";
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, router]);

  const defaultValues = useMemo<Partial<DonationRequestFormValues> | undefined>(() => {
    if (!request) return undefined;
    return {
      recipientName: request.recipientName,
      recipientDistrict: request.recipientDistrict,
      recipientUpazila: request.recipientUpazila,
      hospitalName: request.hospitalName,
      fullAddress: request.fullAddress,
      bloodGroup: request.bloodGroup,
      donationDate: request.donationDate,
      donationTime: request.donationTime,
      requestMessage: request.requestMessage,
    };
  }, [request]);

  const isAdmin = user?.role === "admin";
  const isOwner = Boolean(user && request && user.id === request.requesterId);
  const canEdit = Boolean(user && request && (isAdmin || (isOwner && request.donationStatus === "pending")));

  const onSubmit = async (values: DonationRequestFormValues) => {
    if (!request) return;
    setSubmitting(true);
    try {
      await updateDonationRequest(request.id, values);
      toast.success("Donation request updated successfully.");
      router.push(`/donation-requests/${request.id}`);
      router.refresh();
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not update donation request.");
    } finally {
      setSubmitting(false);
    }
  };

  const backHref = isAdmin ? "/dashboard/all-blood-donation-request" : "/dashboard/my-donation-requests";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donation request</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Edit donation request</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Update the recipient and hospital details. Requester identity and status are managed by PulseLink.
            </p>
          </div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary sm:self-auto"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          {loading || userLoading ? (
            <p className="text-sm text-muted-foreground">Loading donation request...</p>
          ) : loadError || !request ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {loadError || "Donation request was not found."}
            </div>
          ) : !canEdit ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {isOwner
                ? "Only pending requests can be edited. This request has already been updated or completed."
                : "You do not have permission to edit this donation request."}
            </div>
          ) : (
            <DonationRequestForm
              defaultValues={defaultValues}
              onSubmit={onSubmit}
              submitLabel="Save changes"
              submitting={submitting}
              requesterName={request.requesterName}
              requesterEmail={request.requesterEmail}
            />
          )}
        </div>
      </div>
    </main>
  );
}
