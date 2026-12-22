"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { StatusBadge } from "@/components/donation-request/StatusBadge";
import { deleteDonationRequest, getMyDonationRequests, updateDonationRequestStatus } from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";

const STATUS_FILTERS: { label: string; value: "all" | DonationStatus }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In progress", value: "inprogress" },
  { label: "Done", value: "done" },
  { label: "Canceled", value: "canceled" },
];

export default function MyDonationRequestsPage() {
  const router = useRouter();
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<"all" | DonationStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const limit = 10;

  const load = async (p = page, s = status) => {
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

  useEffect(() => { load(page, status); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [page, status]);

  const onDelete = async (id: string) => {
    if (!confirm("Delete this donation request? This cannot be undone.")) return;
    setBusyId(id);
    try {
      await deleteDonationRequest(id);
      toast.success("Donation request deleted.");
      await load(page, status);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete request.");
    } finally {
      setBusyId(null);
    }
  };

  const onStatusChange = async (id: string, next: DonationStatus) => {
    setBusyId(id);
    try {
      await updateDonationRequestStatus(id, next);
      toast.success("Request status updated.");
      await load(page, status);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donor dashboard</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">My donation requests</h1>
            <p className="mt-2 text-sm text-muted-foreground">Track and manage requests you created.</p>
          </div>
          <Link href="/dashboard/donation-requests/create" className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent">Create request</Link>
        </div>

        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value as "all" | DonationStatus); }} className="rounded-xl border border-border bg-background px-3 py-2 text-sm">
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <p className="text-sm text-muted-foreground">{total} total</p>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-border bg-white p-6 text-sm text-muted-foreground shadow-sm">Loading requests...</div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
              <p className="text-base font-medium text-foreground">No donation requests found.</p>
              <p className="mt-1 text-sm text-muted-foreground">Create a request when you or someone you know needs blood.</p>
            </div>
          ) : items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{item.recipientName}</h2>
                    <StatusBadge status={item.donationStatus} />
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">{item.bloodGroup}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{item.hospitalName} • {item.recipientUpazila}, {item.recipientDistrict}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Needed: {item.donationDate} at {item.donationTime}</p>
                  <p className="mt-2 text-sm text-foreground">{item.requestMessage}</p>
                  {item.donorName && (
                    <p className="mt-2 text-xs text-muted-foreground">Donor: {item.donorName} ({item.donorEmail})</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {item.donationStatus === "pending" && (
                    <Link href={`/dashboard/my-donation-requests/${item.id}/edit`} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary">Edit</Link>
                  )}
                  {item.donationStatus === "inprogress" && (
                    <>
                      <button disabled={busyId === item.id} onClick={() => onStatusChange(item.id, "done")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">Mark done</button>
                      <button disabled={busyId === item.id} onClick={() => onStatusChange(item.id, "canceled")} className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60">Cancel</button>
                    </>
                  )}
                  <button disabled={busyId === item.id} onClick={() => onDelete(item.id)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-white p-4 shadow-sm">
          <button disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Previous</button>
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <button disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Next</button>
        </div>
      </div>
    </main>
  );
}
