"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/use-current-user";
import { getDashboardStats } from "@/services/stats.service";
import { getMyDonationRequests } from "@/services/donation-request.service";
import { deleteDonationRequest, updateDonationRequestStatus } from "@/services/donation-request.service";
import type { DashboardStats } from "@/services/stats.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { StatusBadge } from "@/components/donation-request/StatusBadge";
import { statusLabel } from "@/lib/donation-status";
import { toast } from "sonner";
import { ChevronRight, LogOut, Eye, Edit2, Trash2, Users, Wallet, Droplet } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const STATUS_VARIANT: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  inprogress: "bg-blue-100 text-blue-800 border-blue-200",
  done: "bg-emerald-100 text-emerald-800 border-emerald-200",
  canceled: "bg-rose-100 text-rose-800 border-rose-200",
};

const STAT_CARDS: Array<{
  title: string;
  value: number | string;
  delta?: string;
  icon: React.ElementType;
}> = [];

function StatCard({ title, value, delta, icon: Icon }: { title: string; value: number | string; delta?: string; icon: React.ElementType }) {
  return (
    <div className="rounded-3xl border border-border bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="mt-1 font-heading text-2xl font-bold text-foreground">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {delta && <p className="mt-3 text-xs text-muted-foreground">{delta}</p>}
    </div>
  );
}

export default function DashboardHomePage() {
  const { user } = useCurrentUser();
  const role = user?.role ?? "donor";
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (role === "donor") {
      getMyDonationRequests({ page: 1, limit: 3 })
        .then((res) => {
          if (mounted) setRequests(res.data.items);
        })
        .catch(() => {
          if (mounted) setRequests([]);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    } else {
      getDashboardStats()
        .then((res) => {
          if (mounted) setStats(res.data);
        })
        .catch(() => {
          if (mounted) setStats(null);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, [role]);

  const handleDelete = async (id: string) => {
    setConfirmOpen(false);
    setDeletingId(id);
    try {
      await deleteDonationRequest(id);
      toast.success("Donation request deleted.");
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete request.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (id: string, status: DonationStatus) => {
    setDeletingId(id);
    try {
      await updateDonationRequestStatus(id, status);
      toast.success(`Marked as ${statusLabel(status)}.`);
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, donationStatus: status } : r)));
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading dashboard...</div>
      </main>
    );
  }

  const firstName = user?.name ? user.name.split(" ")[0] : "there";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Dashboard</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">
              Welcome back, {firstName}
            </h1>
          </div>
          {role === "donor" && (
            <Link href="/dashboard/funding" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-accent">
              Fund PulseLink <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {role === "donor" ? (
          <>
            {requests.length > 0 && (
              <div className="mb-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-primary">Recent donation requests</p>
                    <h2 className="font-heading text-xl font-bold text-foreground">Your recent requests</h2>
                  </div>
                  <Link
                    href="/dashboard/my-donation-requests"
                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition"
                  >
                    View all my requests
                  </Link>
                </div>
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
                      {requests.map((r) => (
                        <tr key={r.id} className="hover:bg-muted/30 transition">
                          <td className="px-6 py-4 font-medium text-foreground">{r.recipientName}</td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {r.recipientUpazila}, {r.recipientDistrict}
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">{r.donationDate}</td>
                          <td className="px-6 py-4 text-muted-foreground">{r.donationTime}</td>
                          <td className="px-6 py-4">
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                              {r.bloodGroup}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_VARIANT[r.donationStatus]}`}
                            >
                              {statusLabel(r.donationStatus)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center gap-1">
                              <Link
                                href={`/donation-requests/${r.id}`}
                                className="rounded-lg p-1.5 text-primary hover:bg-secondary transition"
                                title="View details"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>
                              {r.donationStatus === "pending" && (
                                <Link
                                  href={`/dashboard/donation-requests/${r.id}/edit`}
                                  className="rounded-lg p-1.5 text-primary hover:bg-secondary transition"
                                  title="Edit request"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Link>
                              )}
                              {r.donationStatus === "inprogress" && (
                                <>
                                  <button
                                    onClick={() => handleStatusChange(r.id, "done")}
                                    disabled={deletingId === r.id}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition"
                                    title="Mark done"
                                  >
                                    Mark done
                                  </button>
                                  <button
                                    onClick={() => handleStatusChange(r.id, "canceled")}
                                    disabled={deletingId === r.id}
                                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition"
                                    title="Cancel request"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => { setConfirmId(r.id); setConfirmOpen(true); }}
                                disabled={deletingId === r.id}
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
                {requests.some((r) => r.donationStatus === "inprogress" && r.donorName) && (
                  <div className="mt-4 rounded-xl border border-border bg-blue-50 p-3 text-sm text-blue-800">
                    <p className="font-medium">Donor information</p>
                    {requests
                      .filter((r) => r.donationStatus === "inprogress" && r.donorName)
                      .map((r) => (
                        <p key={r.id} className="mt-1 text-xs">
                          {r.donorName} ({r.donorEmail})
                        </p>
                      ))}
                  </div>
                )}
              </div>
            )}
            {!requests.length && (
              <div className="mb-8 rounded-3xl border border-border bg-white p-8 text-center shadow-sm">
                <p className="text-muted-foreground">You haven't made any donation requests yet.</p>
                <Link href="/dashboard/create-donation-request" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">
                  Create your first request
                </Link>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
              <StatCard title="Total users" value={stats?.totalUsers ?? 0} delta={`${stats?.totalDonors ?? 0} donors`} icon={Users} />
              <StatCard title="Total funding raised" value={`৳${stats?.totalFunding ?? 0}`} delta={`${stats?.fundingCount ?? 0} contributions`} icon={Wallet} />
              <StatCard title="Total donation requests" value={stats?.totalRequests ?? 0} delta={`${stats?.pendingRequests ?? 0} pending`} icon={Droplet} />
            </div>
          </>
        )}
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
    </main>
  );
}
