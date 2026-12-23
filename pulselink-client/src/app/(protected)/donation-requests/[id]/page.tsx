"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Droplet,
  HeartHandshake,
  Home,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  User,
  XCircle,
} from "lucide-react";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { StatusBadge } from "@/components/donation-request/StatusBadge";
import { useCurrentUser } from "@/lib/use-current-user";
import {
  deleteDonationRequest,
  getDonationRequestById,
  updateDonationRequestStatus,
} from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";

type ModalType = "donate" | "done" | "cancel" | "delete" | null;

export default function DonationRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);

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
        const message = err instanceof Error ? err.message : "Failed to load request.";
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

  const isAdmin = user?.role === "admin";
  const isVolunteer = user?.role === "volunteer";
  const isOwner = Boolean(user && request && user.id === request.requesterId);

  const canDonate = Boolean(
    user &&
      request &&
      request.donationStatus === "pending" &&
      !request.donorEmail &&
      (isAdmin || !isOwner),
  );
  const canManageProgress = Boolean(
    request &&
      request.donationStatus === "inprogress" &&
      (isAdmin || isVolunteer || isOwner),
  );
  const canEdit = Boolean(
    request && (isAdmin || (isOwner && request.donationStatus === "pending")),
  );
  const canDelete = Boolean(request && (isAdmin || isOwner));

  const updateStatus = async (status: DonationStatus) => {
    if (!request) return;
    setModal(null);
    setBusy(true);
    try {
      const res = await updateDonationRequestStatus(request.id, status);
      setRequest(res.data.request);
      toast.success(
        status === "inprogress"
          ? "Thank you! You are now listed as the donor for this request."
          : `Request marked as ${status === "done" ? "done" : "canceled"}.`,
      );
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      if (code === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!request) return;
    setModal(null);
    setBusy(true);
    try {
      await deleteDonationRequest(request.id);
      toast.success("Donation request deleted.");
      router.push(isAdmin ? "/dashboard/all-blood-donation-request" : "/dashboard/my-donation-requests");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete request.");
    } finally {
      setBusy(false);
    }
  };

  if (loading || userLoading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          Loading request...
        </div>
      </main>
    );
  }

  if (!request) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 shadow-sm">
          <p className="text-sm text-rose-600">{loadError || "Donation request not found."}</p>
          <Link
            href="/donation-requests"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent"
          >
            <ArrowLeft className="h-4 w-4" /> Browse requests
          </Link>
        </div>
      </main>
    );
  }

  const backHref =
    isAdmin || isVolunteer ? "/dashboard/all-blood-donation-request" : "/dashboard/my-donation-requests";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Request details</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">{request.recipientName}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <StatusBadge status={request.donationStatus} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm ring-1 ring-border">
                <Droplet className="h-3.5 w-3.5" /> {request.bloodGroup}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent"
            >
              <Home className="h-4 w-4" /> Home
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <dl className="grid gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Blood group needed</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-primary">{request.bloodGroup}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Donation date &amp; time</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" /> {request.donationDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" /> {request.donationTime}
                </span>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requested by</dt>
              <dd className="mt-1 text-sm text-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <User className="h-4 w-4 text-primary" /> {request.requesterName}
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" /> {request.requesterEmail}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recipient location</dt>
              <dd className="mt-1 flex items-start gap-1.5 text-sm text-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {request.recipientUpazila}, {request.recipientDistrict}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hospital</dt>
              <dd className="mt-1 flex items-start gap-1.5 text-sm text-foreground">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {request.hospitalName}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Full address</dt>
              <dd className="mt-1 text-sm text-foreground">{request.fullAddress}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Message</dt>
              <dd className="mt-1 whitespace-pre-wrap rounded-2xl border border-border bg-background p-4 text-sm leading-relaxed text-foreground">
                {request.requestMessage}
              </dd>
            </div>

            {(request.donorName || request.donorEmail) && (
              <div className="sm:col-span-2 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
                  <HeartHandshake className="h-4 w-4" /> Volunteer donor
                </dt>
                <dd className="mt-2 grid gap-2 text-sm text-foreground sm:grid-cols-2">
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4 text-blue-700" /> {request.donorName || "—"}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-700" /> {request.donorEmail || "—"}
                  </span>
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6">
            {canDonate && (
              <button
                type="button"
                onClick={() => setModal("donate")}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent disabled:opacity-60"
              >
                <HeartHandshake className="h-4 w-4" /> Donate
              </button>
            )}

            {request.donationStatus === "pending" && user && isOwner && (
              <p className="text-sm text-muted-foreground">
                This is your request. Other donors can accept it from the public request page.
              </p>
            )}

            {canManageProgress && (
              <>
                <button
                  type="button"
                  onClick={() => setModal("done")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark done
                </button>
                <button
                  type="button"
                  onClick={() => setModal("cancel")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" /> Cancel request
                </button>
              </>
            )}

            {canEdit && (
              <Link
                href={`/dashboard/donation-requests/${request.id}/edit`}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary"
              >
                <Pencil className="h-4 w-4" /> Edit
              </Link>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => setModal("delete")}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={modal === "donate"}
        onClose={() => !busy && setModal(null)}
        title="Confirm your donation offer"
        description="By confirming, this request will move to In Progress and your name and email will be shown as the donor. Only confirm if you can donate."
        confirmLabel="Confirm donation"
        busy={busy}
        onConfirm={() => void updateStatus("inprogress")}
      >
        <div className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="donor-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Donor name
            </label>
            <input
              id="donor-name"
              value={user?.name ?? ""}
              readOnly
              disabled
              className="w-full rounded-xl border border-border bg-muted px-4 py-2.5 text-sm text-foreground disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label
              htmlFor="donor-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Donor email
            </label>
            <input
              id="donor-email"
              value={user?.email ?? ""}
              readOnly
              disabled
              className="w-full rounded-xl border border-border bg-muted px-4 py-2.5 text-sm text-foreground disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={modal === "done"}
        onClose={() => !busy && setModal(null)}
        title="Mark request as done?"
        description="Confirm that the blood donation has been completed for this request."
        confirmLabel="Yes, mark done"
        busy={busy}
        onConfirm={() => void updateStatus("done")}
      />

      <ConfirmModal
        open={modal === "cancel"}
        onClose={() => !busy && setModal(null)}
        title="Cancel this request?"
        description="The request will be marked as canceled and will no longer appear as pending or in progress."
        confirmLabel="Yes, cancel request"
        variant="danger"
        busy={busy}
        onConfirm={() => void updateStatus("canceled")}
      />

      <ConfirmModal
        open={modal === "delete"}
        onClose={() => !busy && setModal(null)}
        title="Delete donation request?"
        description="This will permanently remove the request and its history. This action cannot be undone."
        confirmLabel="Yes, delete"
        variant="danger"
        busy={busy}
        onConfirm={() => void handleDelete()}
      />
    </main>
  );
}
