"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Ban, CheckCircle2, ShieldCheck, UserCog } from "lucide-react";

import { Avatar } from "@/components/ui/Avatar";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useCurrentUser } from "@/lib/use-current-user";
import { listUsers, updateUserRole, updateUserStatus } from "@/services/user.service";
import type { AccountStatus, Role, UserProfile } from "@/types/user";

const STATUS_FILTERS: { label: string; value: "all" | AccountStatus }[] = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Blocked", value: "blocked" },
];

const ROLE_LABEL: Record<Role, string> = {
  donor: "Donor",
  volunteer: "Volunteer",
  admin: "Admin",
};

const ROLE_BADGE: Record<Role, string> = {
  donor: "border-emerald-200 bg-emerald-50 text-emerald-700",
  volunteer: "border-blue-200 bg-blue-50 text-blue-700",
  admin: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_BADGE: Record<AccountStatus, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  blocked: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function AllUsersPage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmUser, setConfirmUser] = useState<UserProfile | null>(null);

  const isAdmin = user?.role === "admin";

  const load = useCallback(async (p: number, s: "all" | AccountStatus) => {
    try {
      const res = await listUsers({ page: p, limit: 10, status: s === "all" ? undefined : s });
      setUsers(res.data.users);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      if (code === 403) {
        toast.error("Only administrators can view users.");
      } else {
        toast.error(err instanceof Error ? err.message : "Failed to load users.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userLoading || !isAdmin) return;
    let active = true;
    (async () => {
      try {
        const res = await listUsers({
          page,
          limit: 10,
          status: statusFilter === "all" ? undefined : statusFilter,
        });
        if (!active) return;
        setUsers(res.data.users);
        setTotalPages(res.data.pagination.totalPages);
        setTotal(res.data.pagination.total);
      } catch (err) {
        if (!active) return;
        const code = (err as Error & { status?: number }).status;
        if (code === 403) {
          toast.error("Only administrators can view users.");
        } else {
          toast.error(err instanceof Error ? err.message : "Failed to load users.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userLoading, isAdmin, page, statusFilter]);

  const setBusy = (id: string, busy: boolean) => {
    setSaving((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const applyStatusChange = async () => {
    const target = confirmUser;
    if (!target) return;
    const nextStatus: AccountStatus = target.status === "active" ? "blocked" : "active";
    setConfirmOpen(false);
    setBusy(target.id, true);
    try {
      const res = await updateUserStatus(target.id, nextStatus);
      setUsers((list) => list.map((item) => (item.id === target.id ? res.data.user : item)));
      toast.success(
        nextStatus === "blocked"
          ? `${target.name || target.email} has been blocked.`
          : `${target.name || target.email} has been unblocked.`,
      );
      await load(page, statusFilter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update account status.");
    } finally {
      setBusy(target.id, false);
      setConfirmUser(null);
    }
  };

  const changeRole = async (target: UserProfile, role: "volunteer" | "admin") => {
    setBusy(target.id, true);
    try {
      const res = await updateUserRole(target.id, role);
      setUsers((list) => list.map((item) => (item.id === target.id ? res.data.user : item)));
      toast.success(`${target.name || target.email} is now ${ROLE_LABEL[role].toLowerCase()}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role.");
    } finally {
      setBusy(target.id, false);
    }
  };

  if (userLoading || (isAdmin && loading && users.length === 0)) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          Loading users...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">User management</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">All users</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Review accounts, block or unblock users, and manage volunteer or admin roles.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>

        {!isAdmin ? (
          <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-sm">
            <p className="font-heading text-xl font-bold text-foreground">Admin access required</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Only administrators can manage user accounts.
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
                    setStatusFilter(event.target.value as "all" | AccountStatus);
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
              <p className="text-sm text-muted-foreground">{total} total users</p>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-border bg-white shadow-sm">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-4">Avatar</th>
                    <th className="px-5 py-4">Name</th>
                    <th className="px-5 py-4">Email</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((item) => {
                    const isSelf = item.id === user?.id;
                    const isBusy = saving.has(item.id);
                    return (
                      <tr key={item.id} className="transition hover:bg-muted/30">
                        <td className="px-5 py-4">
                          <Avatar src={item.image} name={item.name || item.email} size="sm" />
                        </td>
                        <td className="px-5 py-4 font-medium text-foreground">
                          <span>{item.name || "—"}</span>
                          {isSelf && (
                            <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                              You
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">{item.email}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${ROLE_BADGE[item.role]}`}
                          >
                            {ROLE_LABEL[item.role]}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_BADGE[item.status]}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isSelf) {
                                  toast.error("You cannot change your own account status.");
                                  return;
                                }
                                setConfirmUser(item);
                                setConfirmOpen(true);
                              }}
                              disabled={isBusy || isSelf}
                              title={
                                isSelf
                                  ? "You cannot change your own account status"
                                  : item.status === "active"
                                    ? "Block user"
                                    : "Unblock user"
                              }
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                item.status === "active"
                                  ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                            >
                              {item.status === "active" ? (
                                <>
                                  <Ban className="h-3.5 w-3.5" /> Block
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Unblock
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void changeRole(item, "volunteer")}
                              disabled={isBusy || isSelf || item.role === "volunteer"}
                              title={
                                isSelf
                                  ? "You cannot change your own role"
                                  : "Make Volunteer"
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> Make Volunteer
                            </button>
                            <button
                              type="button"
                              onClick={() => void changeRole(item, "admin")}
                              disabled={isBusy || isSelf || item.role === "admin"}
                              title={
                                isSelf
                                  ? "You cannot change your own role"
                                  : "Make Admin"
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-violet-200 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <UserCog className="h-3.5 w-3.5" /> Make Admin
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                        No users found for this filter.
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
          open={confirmOpen}
          onClose={() => {
            setConfirmOpen(false);
            setConfirmUser(null);
          }}
          title={confirmUser?.status === "active" ? "Confirm block" : "Confirm unblock"}
          description={
            confirmUser?.status === "active"
              ? `Are you sure you want to block ${confirmUser?.name || confirmUser?.email}? They will not be able to log in or use PulseLink.`
              : `Are you sure you want to unblock ${confirmUser?.name || confirmUser?.email}? They will regain access to PulseLink.`
          }
          confirmLabel={confirmUser?.status === "active" ? "Yes, block" : "Yes, unblock"}
          variant={confirmUser?.status === "active" ? "danger" : "primary"}
          busy={confirmUser ? saving.has(confirmUser.id) : false}
          onConfirm={() => void applyStatusChange()}
        />
      </div>
    </main>
  );
}
