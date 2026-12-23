"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteDonationRequest, getMyDonationRequests, updateDonationRequestStatus } from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { statusLabel } from "@/lib/donation-status";
import { Eye, Edit2, Trash2 } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const STATUS_FILTERS: { label: string; value: "all" | DonationStatus }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In progress", value: "inprogress" },
  { label: "Done", value: "done" },
  { label: "Canceled", value: "canceled" },
];

const STATUS_VARIANT: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  inprogress: "bg-blue-100 text-blue-800 border-blue-200",
  done: "bg-emerald-100 text-emerald-800 border-emerald-200",
  canceled: "bg-rose-100 text-rose-800 border-rose-200",
};

export default function MyDonationRequestsPage() {
  const router = useRouter();
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const limit = 10;

  const load = async (p = page, s = statusFilter) => {
    setLoading(true);
    try {
      const res = await getMyDonationRequests({ page: p, limit, status: s });
      setItems(res.data.items);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      if (code === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not load donation requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getMyDonationRequests({ page, limit, status: statusFilter });
        if (!active) return;
        setItems(res.data.items);
        setTotalPages(res.data.pagination.totalPages);
        setTotal(res.data.pagination.total);
      } catch (err) {
        if (!active) return;
        const code = (err as Error & { status?: number }).status;
        if (code === 401) {
          toast.error("Your session expired. Please log in again.");
          router.replace("/login");
          return;
        }
        toast.error(err instanceof Error ? err.message : "Could not load donation requests.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, statusFilter, limit, router]);

  const handleDelete = async (id: string) => {
    setConfirmOpen(false);
    setDeletingId(id);
    try {
      await deleteDonationRequest(id);
      toast.success("Donation request deleted.");
      await load(page, statusFilter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete request.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (id: string, next: DonationStatus) => {
    setDeletingId(id);
    try {
      await updateDonationRequestStatus(id, next);
      toast.success("Request status updated.");
      await load(page, statusFilter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading requests...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">My donation requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">My donation requests</h1>
            <p className="mt-2 text-sm text-muted-foreground">Track and manage requests you created.</p>
          </div>
          <Link href="/dashboard/create-donation-request" className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent">Create request</Link>
        </div>

        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={statusFilter} onChange={(e) => { setLoading(true); setPage(1); setStatusFilter(e.target.value as "all" | DonationStatus); }} className="rounded-xl border border-border bg-background px-3 py-2 text-sm">
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <p className="text-sm text-muted-foreground">{total} total</p>
        </div>

        <div className="space-y-4">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
              <p className="text-base font-medium text-foreground">No donation requests found.</p>
              <p className="mt-1 text-sm text-muted-foreground">Create a request when you or someone you know needs blood.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-6 py-4">Recipient name</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Time</th>
                    <th className="px-6 py-4">Blood group</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition">
                      <td className="px-6 py-4 font-medium text-foreground">{item.recipientName}</td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {item.recipientUpazila}, {item.recipientDistrict}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{item.donationDate}</td>
                      <td className="px-6 py-4 text-muted-foreground">{item.donationTime}</td>
                      <td className="px-6 py-4">
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                          {item.bloodGroup}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_VARIANT[item.donationStatus]}`}
                        >
                          {statusLabel(item.donationStatus)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/donation-requests/${item.id}`}
                            className="rounded-lg p-1.5 text-primary hover:bg-secondary transition"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {item.donationStatus === "pending" && (
                            <Link
                              href={`/dashboard/donation-requests/${item.id}/edit`}
                              className="rounded-lg p-1.5 text-primary hover:bg-secondary transition"
                              title="Edit request"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Link>
                          )}
                          {item.donationStatus === "inprogress" && (
                            <>
                              <button
                                onClick={() => handleStatusChange(item.id, "done")}
                                disabled={deletingId === item.id}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
                                title="Mark done"
                              >
                                Mark done
                              </button>
                              <button
                                onClick={() => handleStatusChange(item.id, "canceled")}
                                disabled={deletingId === item.id}
                                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition"
                                title="Cancel request"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => { setConfirmId(item.id); setConfirmOpen(true); }}
                            disabled={deletingId === item.id}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-60 transition"
                            title="Delete request"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-white p-4 shadow-sm">
          <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((p) => Math.max(1, p - 1)); }} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Previous</button>
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <button disabled={page >= totalPages || loading} onClick={() => { setLoading(true); setPage((p) => Math.min(totalPages, p + 1)); }} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Next</button>
        </div>

        <ConfirmModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Confirm delete"
          description="Are you sure you want to delete this donation request? This cannot be undone."
          confirmLabel="Yes, delete"
          variant="danger"
          busy={deletingId === confirmId}
          onConfirm={() => confirmId && handleDelete(confirmId)}
        />
      </div>
    </main>
  );
}
