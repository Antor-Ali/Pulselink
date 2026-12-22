"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/use-current-user";
import { getAllDonationRequests, updateDonationRequestStatus, deleteDonationRequest } from "@/services/donation-request.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { toast } from "sonner";

const STATUS_LABEL: Record<DonationStatus, string> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
};

const STATUS_VARIANT: Record<DonationStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-100",
  inprogress: "bg-blue-50 text-blue-700 border-blue-100",
  done: "bg-green-50 text-green-700 border-green-100",
  canceled: "bg-rose-50 text-rose-700 border-rose-100",
};

export default function AllRequestsPage() {
  const { user } = useCurrentUser();
  const [items, setItems] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());

  const canManage = user?.role === "admin" || user?.role === "volunteer";
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    let mounted = true;
    getAllDonationRequests()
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

  const setStatus = async (id: string, status: DonationStatus) => {
    setSaving((prev) => new Set([...prev, id]));
    try {
      await updateDonationRequestStatus(id, status);
      setItems((list) => list.map((r) => (r.id === id ? { ...r, donationStatus: status } : r)));
      toast.success(`Marked as ${STATUS_LABEL[status]}.`);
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
    if (!window.confirm("Delete this request?")) return;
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
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading requests...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Donation requests</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">All requests</h1>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-white shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-6 py-4">Recipient</th>
                <th className="px-6 py-4">Blood group</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-muted/30 transition">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-foreground">{r.recipientName}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{r.requesterName} · {r.bloodGroup}</div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {r.recipientUpazila}, {r.recipientDistrict}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_VARIANT[r.donationStatus as DonationStatus]}`}
                    >
                      {STATUS_LABEL[r.donationStatus as DonationStatus]}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {canManage && (
                      <select
                        value={r.donationStatus}
                        onChange={(e) => setStatus(r.id, e.target.value as DonationStatus)}
                        disabled={saving.has(r.id)}
                        className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs outline-none ring-primary transition focus:ring-2"
                      >
                        {["pending", "inprogress", "done", "canceled"].map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s as DonationStatus]}
                          </option>
                        ))}
                      </select>
                    )}
                    {isAdmin && canManage && (
                      <button
                        onClick={() => remove(r.id)}
                        disabled={saving.has(r.id)}
                        className="ml-2 rounded-xl border border-border bg-red-50 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-100 transition"
                        title="Delete"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    No donation requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
