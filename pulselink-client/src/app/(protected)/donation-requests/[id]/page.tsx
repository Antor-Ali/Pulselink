"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCurrentUser } from "@/lib/use-current-user";
import { getDonationRequestById, updateDonationRequestStatus, deleteDonationRequest } from "@/services/donation-request.service";
import { createFunding } from "@/services/funding.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { toast } from "sonner";
import { ChevronRight, LogOut } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const STATUS_LABEL: Record<DonationStatus, string> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
};

export default function DonationRequestDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState<DonationStatus>("done");

  const canManage = user?.role === "admin" || user?.role === "volunteer";
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    let mounted = true;
    getDonationRequestById(params.id)
      .then((res) => {
        if (mounted) setRequest(res.data.request);
      })
      .catch((err: any) => {
        if (err?.status === 401) {
          router.replace("/login");
          return;
        }
        toast.error("Failed to load request.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [params.id, router]);

  const setStatus = async (status: DonationStatus) => {
    setConfirmOpen(false);
    setSaving((prev) => new Set([...prev, params.id]));
    try {
      await updateDonationRequestStatus(params.id, status);
      setRequest((r) => (r ? { ...r, donationStatus: status } : r));
      toast.success(`Marked as ${STATUS_LABEL[status]}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(params.id);
        return next;
      });
    }
  };

  const handleDelete = async () => {
    setConfirmOpen(false);
    setSaving((prev) => new Set([...prev, params.id]));
    try {
      await deleteDonationRequest(params.id);
      toast.success("Request deleted.");
      router.push("/dashboard/my-donation-requests");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete request.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(params.id);
        return next;
      });
    }
  };

  const donate = async () => {
    try {
      await createFunding(100);
      toast.success("Thank you for donating!");
    } catch (err: any) {
      toast.error(err?.message || "Donation failed.");
    }
  };

  if (loading || !request) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading request...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Request details</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">{request.recipientName}</h1>
          </div>
          <Link href="/dashboard/my-donation-requests" className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition">
            Back
          </Link>
          <Link href="/dashboard" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-accent transition">
            Home
          </Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Blood group</p>
              <p className="mt-1 font-semibold text-primary">{request.bloodGroup}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requested by</p>
              <p className="mt-1 text-sm text-foreground">{request.requesterName}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{request.requesterEmail}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hospital</p>
              <p className="mt-1 text-sm text-foreground">{request.hospitalName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Location</p>
              <p className="mt-1 text-sm text-foreground">{request.recipientUpazila}, {request.recipientDistrict}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Address</p>
              <p className="mt-1 text-sm text-foreground">{request.fullAddress}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Donation date</p>
              <p className="mt-1 text-sm text-foreground">{request.donationDate} {request.donationTime}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Message</p>
              <p className="mt-1 text-sm text-foreground">{request.requestMessage}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold border-amber-100 bg-amber-50 text-amber-700`}>
              {STATUS_LABEL[request.donationStatus]}
            </span>
            {canManage && (
              <>
                <button
                  onClick={() => { setConfirmStatus("done"); setConfirmOpen(true); }}
                  disabled={saving.has(params.id)}
                  className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-70 transition"
                >
                  Mark done
                </button>
                <button
                  onClick={() => { setConfirmStatus("canceled"); setConfirmOpen(true); }}
                  disabled={saving.has(params.id)}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-70 transition"
                >
                  Mark canceled
                </button>
                {isAdmin && (
                  <button
                    onClick={handleDelete}
                    disabled={saving.has(params.id)}
                    className="ml-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-70 transition"
                  >
                    <LogOut className="h-4 w-4" /> Delete
                  </button>
                )}
              </>
            )}
            {!canManage && (
              <button onClick={donate} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent transition">
                Donate <ChevronRight className="h-4 w-4 ml-2" />
              </button>
            )}
          </div>
        </div>

        <ConfirmModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Confirm status change"
          description={`Mark this request as ${STATUS_LABEL[confirmStatus]}?`}
          confirmLabel={confirmStatus === "canceled" ? "Yes, cancel" : "Yes, mark done"}
          onConfirm={() => setStatus(confirmStatus)}
        />
      </div>
    </main>
  );
}
