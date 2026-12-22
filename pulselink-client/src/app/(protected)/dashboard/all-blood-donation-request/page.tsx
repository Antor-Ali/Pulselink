"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/use-current-user";
import { getAllDonationRequests, updateDonationRequestStatus, deleteDonationRequest } from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { toast } from "sonner";
import { statusLabel } from "@/lib/donation-status";
import { Trash2 } from "lucide-react";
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

export default function AllRequestsPage() {
  const { user } = useCurrentUser();
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const canManage = user?.role === "admin" || user?.role === "volunteer";
  const isAdmin = user?.role === "admin";
  const limit = 10;

  const load = async (p = page, s = statusFilter) => {
    setLoading(true);
    try {
      const res = await getAllDonationRequests({ page: p, limit, status: s === "all" ? undefined : s });
      setItems(res.data.items);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      toast.error("Failed to load requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page, statusFilter); }, [page, statusFilter]);

  const setStatus = async (id: string, status: DonationStatus) => {
    setSaving((prev) => new Set([...prev, id]));
    try {
      await updateDonationRequestStatus(id, status);
      setItems((list) => list.map((r) => (r.id === id ? { ...r, donationStatus: status } : r)));
      toast.success(`Marked as ${statusLabel(status)}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const remove = async (id: string) => {
    setConfirmOpen(false);
    setSaving((prev) => new Set([...prev, id]));
    try {
      await deleteDonationRequest(id);
      setItems((list) => list.filter((r) => r.id !== id));
      toast.success("Request deleted.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete request.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading requests...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donation requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">All blood donation requests</h1>
          </div>
        </div>

        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value as "all" | DonationStatus); }} className="rounded-xl border border-border bg-background px-3 py-2 text-sm">
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <p className="text-sm text-muted-foreground">{total} total</p>
        </div>

        <div className="space-y-4">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
              <p className="text-base font-medium text-foreground">No donation requests found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-6 py-4">Recipient name</th>
                    <th className="px-6 py-4">Requester</th>
                    <th className="px-6 py-4">Blood group</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((r) => (
                    <tr key={r.id} className="hover:bg-muted/30 transition">
                      <td className="px-6 py-4 font-medium text-foreground">{r.recipientName}</td>
                      <td className="px-6 py-4 text-muted-foreground">{r.requesterName}</td>
                      <td className="px-6 py-4">
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                          {r.bloodGroup}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {r.recipientUpazila}, {r.recipientDistrict}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{r.donationDate}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_VARIANT[r.donationStatus]}`}
                        >
                          {statusLabel(r.donationStatus)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center gap-1">
                          {canManage && (
                            <select
                              value={r.donationStatus}
                              onChange={(e) => setStatus(r.id, e.target.value as DonationStatus)}
                              disabled={saving.has(r.id)}
                              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none ring-primary transition focus:ring-2"
                            >
                              {["pending", "inprogress", "done", "canceled"].map((s) => (
                                <option key={s} value={s}>
                                  {statusLabel(s as DonationStatus)}
                                </option>
                              ))}
                            </select>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => { setConfirmId(r.id); setConfirmOpen(true); }}
                              disabled={saving.has(r.id)}
                              className="ml-2 rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-60 transition"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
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
          <button disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Previous</button>
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <button disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Next</button>
        </div>

        <ConfirmModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Confirm delete"
          description="Are you sure you want to delete this donation request? This cannot be undone."
          confirmLabel="Yes, delete"
          variant="danger"
          busy={saving.has(confirmId || "")}
          onConfirm={() => confirmId && remove(confirmId)}
        />
      </div>
    </main>
  );
}
