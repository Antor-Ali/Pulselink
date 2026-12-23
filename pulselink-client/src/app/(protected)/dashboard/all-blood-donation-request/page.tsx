"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { StatusBadge } from "@/components/donation-request/StatusBadge";
import { useCurrentUser } from "@/lib/use-current-user";
import {
  deleteDonationRequest,
  getAllDonationRequests,
  updateDonationRequestStatus,
} from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";

const STATUS_FILTERS: { label: string; value: "all" | DonationStatus }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In progress", value: "inprogress" },
  { label: "Done", value: "done" },
  { label: "Canceled", value: "canceled" },
];

export default function AllRequestsPage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<DonationRequest | null>(null);

  const isAdmin = user?.role === "admin";
  const isVolunteer = user?.role === "volunteer";
  const canManage = isAdmin || isVolunteer;

  const load = useCallback(async (p: number, s: "all" | DonationStatus) => {
    setLoading(true);
    try {
      const res = await getAllDonationRequests({ page: p, limit: 10, status: s === "all" ? undefined : s });
      setItems(res.data.items);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      if (code === 403) {
        toast.error("Only volunteers and administrators can manage all requests.");
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to load donation requests.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userLoading || !canManage) return;
    let active = true;
    (async () => {
      try {
        const res = await getAllDonationRequests({
          page,
          limit: 10,
          status: statusFilter === "all" ? undefined : statusFilter,
        });
        if (!active) return;
        setItems(res.data.items);
        setTotalPages(res.data.pagination.totalPages);
        setTotal(res.data.pagination.total);
      } catch (err) {
        if (!active) return;
        const code = (err as Error & { status?: number }).status;
        if (code === 403) {
          toast.error("Only volunteers and administrators can manage all requests.");
        } else {
          toast.error(err instanceof Error ? err.message : "Failed to load donation requests.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userLoading, canManage, page, statusFilter]);

  const setBusy = (id: string, busy: boolean) => {
    setSaving((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const setStatus = async (item: DonationRequest, status: DonationStatus) => {
    setBusy(item.id, true);
    try {
      const res = await updateDonationRequestStatus(item.id, status);
      setItems((list) => list.map((row) => (row.id === item.id ? res.data.request : row)));
      toast.success(
        status === "inprogress"
          ? `${item.recipientName}'s request is now in progress.`
          : `${item.recipientName}'s request marked as ${status === "done" ? "done" : "canceled"}.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setBusy(item.id, false);
    }
  };

  const remove = async () => {
    const target = confirmDelete;
    if (!target) return;
    setConfirmDelete(null);
    setBusy(target.id, true);
    try {
      await deleteDonationRequest(target.id);
      toast.success("Donation request deleted.");
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await load(page, statusFilter);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete request.");
    } finally {
      setBusy(target.id, false);
    }
  };

  if (userLoading || (canManage && loading && items.length === 0)) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          Loading requests...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donation requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">All blood donation requests</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isAdmin
                ? "View, update, edit, or delete any donation request on PulseLink."
                : "View and filter requests across PulseLink, and update their status as they progress."}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>

        {!canManage ? (
          <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-sm">
            <p className="font-heading text-xl font-bold text-foreground">Volunteer or admin access required</p>
            <p className="mt-2 text-sm text-muted-foreground">
              This page is available to volunteers and administrators only.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-foreground" htmlFor="statusFilter">
                  Status
                </label>
                <select
                  id="statusFilter"
                  value={statusFilter}
                  onChange={(event) => {
                    setLoading(true);
                    setPage(1);
                    setStatusFilter(event.target.value as "all" | DonationStatus);
                  }}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none ring-primary focus:ring-2"
                >
                  {STATUS_FILTERS.map((filter) => (
                    <option key={filter.value} value={filter.value}>
                      {filter.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-sm text-muted-foreground">{total} total requests</p>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-border bg-white shadow-sm">
              <table className="w-full min-w-[1080px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-4">Recipient name</th>
                    <th className="px-5 py-4">Requester</th>
                    <th className="px-5 py-4">Blood group</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Date &amp; time</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const isBusy = saving.has(item.id);
                    const isSelf = item.requesterId === user?.id;
                    return (
                      <tr key={item.id} className="transition hover:bg-muted/30">
                        <td className="px-5 py-4">
                          <p className="font-medium text-foreground">{item.recipientName}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{item.hospitalName}</p>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          <p>{item.requesterName}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                            {item.bloodGroup}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {item.recipientUpazila}, {item.recipientDistrict}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                          <p>{item.donationDate}</p>
                          <p className="text-xs">{item.donationTime}</p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={item.donationStatus} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Link
                              href={`/donation-requests/${item.id}`}
                              title="View request"
                              aria-label={`View request for ${item.recipientName}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-secondary"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </Link>

                            {item.donationStatus === "pending" && (
                              <button
                                type="button"
                                onClick={() => void setStatus(item, "inprogress")}
                                disabled={isBusy || (!isAdmin && isSelf)}
                                title={
                                  !isAdmin && isSelf
                                    ? "You cannot accept your own donation request."
                                    : "Mark as in progress"
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <HeartHandshake className="h-3.5 w-3.5" /> In progress
                              </button>
                            )}

                            {item.donationStatus === "inprogress" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void setStatus(item, "done")}
                                  disabled={isBusy}
                                  title="Mark as done"
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Done
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void setStatus(item, "canceled")}
                                  disabled={isBusy}
                                  title="Cancel request"
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Cancel
                                </button>
                              </>
                            )}

                            {isAdmin && (
                              <>
                                <Link
                                  href={`/dashboard/donation-requests/${item.id}/edit`}
                                  title="Edit request"
                                  aria-label={`Edit request for ${item.recipientName}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Edit
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDelete(item)}
                                  disabled={isBusy}
                                  title="Delete request"
                                  aria-label={`Delete request for ${item.recipientName}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                        No donation requests found for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-white p-4 shadow-sm">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Previous
              </button>
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
                className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </>
        )}

        <ConfirmModal
          open={Boolean(confirmDelete)}
          onClose={() => setConfirmDelete(null)}
          title="Confirm delete"
          description={
            confirmDelete
              ? `Delete the donation request for ${confirmDelete.recipientName}? This cannot be undone.`
              : ""
          }
          confirmLabel="Yes, delete"
          variant="danger"
          busy={confirmDelete ? saving.has(confirmDelete.id) : false}
          onConfirm={() => void remove()}
        />
      </div>
    </main>
  );
}
