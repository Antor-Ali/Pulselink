"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/use-current-user";
import { getDashboardStats } from "@/services/stats.service";
import {
  deleteDonationRequest,
  getMyDonationRequests,
  updateDonationRequestStatus,
} from "@/services/donation-request.service";
import type { DashboardStats } from "@/services/stats.service";
import type { DonationRequest, DonationStatus } from "@/types/donation-request";
import { statusLabel } from "@/lib/donation-status";
import { toast } from "sonner";
import { ChevronRight, Eye, Edit2, Trash2, Users, Wallet, Droplet, Plus } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const STATUS_VARIANT: Record<DonationStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  inprogress: "bg-blue-100 text-blue-800 border-blue-200",
  done: "bg-emerald-100 text-emerald-800 border-emerald-200",
  canceled: "bg-rose-100 text-rose-800 border-rose-200",
};

type ChartRange = "daily" | "weekly" | "monthly";

function StatCard({
  title,
  value,
  delta,
  icon: Icon,
}: {
  title: string;
  value: number | string;
  delta?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-border bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="mt-2 font-heading text-3xl font-bold text-foreground">{value}</p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {delta && <p className="mt-auto pt-4 text-xs text-muted-foreground">{delta}</p>}
    </div>
  );
}

function RequestsChart({ stats }: { stats: DashboardStats | null }) {
  const [range, setRange] = useState<ChartRange>("daily");

  const points = useMemo(() => {
    if (!stats) return [];
    return stats.charts[range] ?? [];
  }, [stats, range]);

  const maxValue = Math.max(1, ...points.map((point) => point.value));

  return (
    <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Request trend</p>
          <h2 className="font-heading text-xl font-bold text-foreground">Blood donation requests over time</h2>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-background p-1" role="tablist" aria-label="Chart range">
          {(["daily", "weekly", "monthly"] as ChartRange[]).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={range === item}
              onClick={() => setRange(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                range === item ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 overflow-x-auto">
        <div className="flex min-w-[560px] items-end gap-2" style={{ height: 240 }}>
          {points.map((point, index) => {
            const height = point.value === 0 ? 3 : Math.max(8, Math.round((point.value / maxValue) * 190));
            return (
              <div key={`${range}-${point.label}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <span className="text-[10px] font-semibold text-muted-foreground">{point.value}</span>
                <div
                  className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-primary to-accent transition-all hover:opacity-80"
                  style={{ height }}
                  title={`${point.label}: ${point.value} request${point.value === 1 ? "" : "s"}`}
                />
                <span className="max-w-full truncate text-[10px] text-muted-foreground" title={point.label}>
                  {range === "daily" ? point.label.slice(5) : point.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {points.length === 0 && <p className="text-sm text-muted-foreground">No chart data yet.</p>}
    </div>
  );
}

export default function DashboardHomePage() {
  const { user, loading: userLoading } = useCurrentUser();
  const role = user?.role;
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (!role) return;
    let mounted = true;

    if (role === "donor") {
      getMyDonationRequests({ page: 1, limit: 3 })
        .then((res) => {
          if (mounted) setRequests(res.data.items);
        })
        .catch((err) => {
          if (!mounted) return;
          setRequests([]);
          toast.error(err instanceof Error ? err.message : "Could not load your donation requests.");
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    } else {
      getDashboardStats()
        .then((res) => {
          if (mounted) setStats(res.data);
        })
        .catch((err) => {
          if (!mounted) return;
          setStats(null);
          toast.error(err instanceof Error ? err.message : "Could not load dashboard statistics.");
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
    setBusyId(id);
    try {
      await deleteDonationRequest(id);
      toast.success("Donation request deleted.");
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete request.");
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (id: string, status: DonationStatus) => {
    setBusyId(id);
    try {
      await updateDonationRequestStatus(id, status);
      toast.success(`Marked as ${statusLabel(status)}.`);
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, donationStatus: status } : r)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setBusyId(null);
    }
  };

  if (userLoading || loading || !role) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          Loading dashboard...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1500px]">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Dashboard</p>
            <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">
              Welcome back, {user?.name || "there"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {role === "donor"
                ? "Here is a quick view of your latest blood donation requests."
                : "A live snapshot of donors, funding, and blood donation requests across PulseLink."}
            </p>
          </div>
          {role === "donor" && (
            <div className="flex flex-wrap gap-3">
              <Link
                href="/dashboard/create-donation-request"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent"
              >
                <Plus className="h-4 w-4" /> Create request
              </Link>
            </div>
          )}
        </div>

        {role === "donor" ? (
          <>
            {requests.length > 0 && (
              <section className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-8">
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-primary">Recent donation requests</p>
                    <h2 className="font-heading text-xl font-bold text-foreground">Your latest 3 requests</h2>
                  </div>
                  <Link
                    href="/dashboard/my-donation-requests"
                    className="inline-flex items-center gap-1 self-start rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary sm:self-auto"
                  >
                    View all my requests <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-4">Recipient name</th>
                        <th className="px-4 py-4">Recipient location</th>
                        <th className="px-4 py-4">Date</th>
                        <th className="px-4 py-4">Time</th>
                        <th className="px-4 py-4">Blood group</th>
                        <th className="px-4 py-4">Status</th>
                        <th className="px-4 py-4">Donor info</th>
                        <th className="px-4 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {requests.slice(0, 3).map((r) => (
                        <tr key={r.id} className="transition hover:bg-muted/30">
                          <td className="px-4 py-4 font-medium text-foreground">{r.recipientName}</td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {r.recipientDistrict}, {r.recipientUpazila}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{r.donationDate}</td>
                          <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{r.donationTime}</td>
                          <td className="px-4 py-4">
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                              {r.bloodGroup}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_VARIANT[r.donationStatus]}`}
                            >
                              {statusLabel(r.donationStatus)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-xs text-muted-foreground">
                            {r.donationStatus === "inprogress" && (r.donorName || r.donorEmail) ? (
                              <div>
                                <p className="font-semibold text-foreground">{r.donorName}</p>
                                <p>{r.donorEmail}</p>
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <Link
                                href={`/donation-requests/${r.id}`}
                                className="rounded-lg p-1.5 text-primary transition hover:bg-secondary"
                                title="View details"
                                aria-label="View request"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>
                              {r.donationStatus === "pending" && (
                                <Link
                                  href={`/dashboard/donation-requests/${r.id}/edit`}
                                  className="rounded-lg p-1.5 text-primary transition hover:bg-secondary"
                                  title="Edit request"
                                  aria-label="Edit request"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Link>
                              )}
                              {r.donationStatus === "inprogress" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(r.id, "done")}
                                    disabled={busyId === r.id}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                                  >
                                    Done
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(r.id, "canceled")}
                                    disabled={busyId === r.id}
                                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmId(r.id);
                                  setConfirmOpen(true);
                                }}
                                disabled={busyId === r.id}
                                className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                                title="Delete request"
                                aria-label="Delete request"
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
              </section>
            )}

            {requests.length === 0 && (
              <div className="rounded-3xl border border-dashed border-border bg-white p-10 text-center shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <Droplet className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-heading text-xl font-bold text-foreground">No donation requests yet</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Create a request when you or someone you know needs blood.
                </p>
                <Link
                  href="/dashboard/create-donation-request"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent"
                >
                  <Plus className="h-4 w-4" /> Create your first request
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-8">
            <div className="grid items-stretch gap-6 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Total donors / users"
                value={stats?.totalUsers ?? 0}
                delta={`${stats?.totalDonors ?? 0} registered donors`}
                icon={Users}
              />
              <StatCard
                title="Total funding"
                value={`৳${Number(stats?.totalFunding ?? 0).toLocaleString()}`}
                delta={`${stats?.fundingCount ?? 0} successful contributions`}
                icon={Wallet}
              />
              <StatCard
                title="Total blood donation requests"
                value={stats?.totalRequests ?? 0}
                delta={`${stats?.pendingRequests ?? 0} pending requests`}
                icon={Droplet}
              />
            </div>

            <RequestsChart stats={stats} />
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm delete"
        description="Are you sure you want to delete this donation request? This cannot be undone."
        confirmLabel="Yes, delete"
        variant="danger"
        busy={busyId === confirmId}
        onConfirm={() => confirmId && handleDelete(confirmId)}
      />
    </main>
  );
}
