"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/use-current-user";
import { listUsers, updateUserStatus, updateUserRole } from "@/services/user.service";
import type { UserProfile } from "@/types/user";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, User, ShieldCheck, Users as UsersIcon, LogOut, Eye } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const STATUS_FILTERS: { label: string; value: "all" | "active" | "blocked" }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Blocked", value: "blocked" },
];

export default function AllUsersPage() {
  const { user } = useCurrentUser();
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<"block" | "unblock" | "delete">("block");
  const limit = 10;

  const isAdmin = user?.role === "admin";

  const load = async (p = page, s = statusFilter) => {
    setLoading(true);
    try {
      const res = await listUsers({ page: p, limit: 10, status: s === "all" ? undefined : s });
      setUsers(res.data.users);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch {
      toast.error("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page, statusFilter); }, [page, statusFilter]);

  const toggleStatus = async (u: UserProfile) => {
    if (u.id === user?.id) {
      toast.error("You cannot block your own account.");
      return;
    }
    setMenuOpen(null);
    setConfirmId(u.id);
    setConfirmAction(u.status === "active" ? "block" : "unblock");
    setConfirmOpen(true);
  };

  const confirmStatusChange = async () => {
    if (!confirmId) return;
    const u = users.find((x) => x.id === confirmId);
    if (!u) return;
    setSaving((prev) => new Set([...prev, confirmId]));
    try {
      const next = u.status === "active" ? "blocked" : "active";
      await updateUserStatus(confirmId, next);
      setUsers((list) => list.map((x) => (x.id === confirmId ? { ...x, status: next } : x)));
      toast.success(`Account ${next}.`);
    } catch {
      toast.error("Failed to update account status.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(confirmId);
        return next;
      });
      setConfirmOpen(false);
      setConfirmId(null);
    }
  };

  const changeRole = async (u: UserProfile, role: "donor" | "volunteer" | "admin") => {
    if (!isAdmin) return;
    setMenuOpen(null);
    setSaving((prev) => new Set([...prev, u.id]));
    try {
      await updateUserRole(u.id, role as "volunteer" | "admin");
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
      toast.success(`Role updated to ${role}.`);
    } catch {
      toast.error("Failed to update role.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(u.id);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading users...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">User management</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">All users</h1>
          </div>
          {!isAdmin && (
            <p className="text-sm text-muted-foreground">Admin access required.</p>
          )}
        </div>

        {!isAdmin ? (
          <div className="rounded-3xl border border-border bg-white p-8 text-center shadow-sm">
            <p className="text-muted-foreground">Only administrators can manage user accounts.</p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-foreground" htmlFor="statusFilter">Status</label>
                <select id="statusFilter" value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value as "all" | "active" | "blocked"); }} className="rounded-xl border border-border bg-background px-3 py-2 text-sm">
                  {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <p className="text-sm text-muted-foreground">{total} total</p>
            </div>

            <div className="rounded-3xl border border-border bg-white shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-6 py-4">Avatar</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {u.image && (
                            <img src={u.image} className="h-8 w-8 rounded-full object-cover" alt="" />
                          )}
                          {!u.image && (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
                              {(u.name || "U").charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="font-medium text-foreground">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{u.email}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            u.role === "admin"
                              ? "bg-rose-50 text-rose-700 border-rose-100"
                              : u.role === "volunteer"
                                ? "bg-blue-50 text-blue-700 border-blue-100"
                                : "bg-emerald-50 text-emerald-700 border-emerald-100"
                          }`}
                        >
                          {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                              : "bg-rose-50 text-rose-700 border-rose-100"
                          }`}
                        >
                          {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="relative inline-block">
                          <button
                            onClick={() => setMenuOpen(menuOpen === u.id ? null : u.id)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary transition"
                            title="More actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                          {menuOpen === u.id && (
                            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-white p-1 shadow-lg z-20">
                              <div className="flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-secondary hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); toggleStatus(u); }}>
                                <span className="flex items-center gap-2">
                                  {u.status === "active" ? (
                                    <div className="h-4 w-4 rounded-full bg-rose-500" />
                                  ) : (
                                    <div className="h-4 w-4 rounded-full bg-emerald-500" />
                                  )}
                                  {u.status === "active" ? "Block" : "Unblock"}
                                </span>
                              </div>
                              {u.role !== "admin" && (
                                <div className="flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-secondary hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); changeRole(u, "volunteer"); }}>
                                  <ShieldCheck className="h-4 w-4" /> Make volunteer
                                </div>
                              )}
                              {u.role !== "admin" && (
                                <div className="flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-secondary hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); changeRole(u, "admin"); }}>
                                  <UsersIcon className="h-4 w-4" /> Make admin
                                </div>
                              )}
                              <div className="flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-secondary hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); router.push("/dashboard/profile"); }}>
                                <Eye className="h-4 w-4" /> View profile
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-white p-4 shadow-sm">
              <button disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Previous</button>
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <button disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50">Next</button>
            </div>
          </>
        )}

        <ConfirmModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title={confirmAction === "block" ? "Confirm block" : "Confirm unblock"}
          description={confirmAction === "block" ? "Are you sure you want to block this user?" : "Are you sure you want to unblock this user?"}
          confirmLabel={confirmAction === "block" ? "Yes, block" : "Yes, unblock"}
          variant="danger"
          busy={saving.has(confirmId || "")}
          onConfirm={confirmStatusChange}
        />
      </div>
    </main>
  );
}
