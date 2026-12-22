"use client";

import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/use-current-user";
import { listUsers, updateUserStatus, updateUserRole } from "@/services/user.service";
import type { UserProfile } from "@/types/user";
import { toast } from "sonner";
import Link from "next/link";

export default function AllUsersPage() {
  const { user } = useCurrentUser();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<string>>(new Set());

  useEffect(() => {
    let mounted = true;
    listUsers()
      .then((res) => {
        if (mounted) setUsers(res.data.users);
      })
      .catch(() => toast.error("Failed to load users."))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isAdmin = user?.role === "admin";

  const toggleStatus = async (u: UserProfile) => {
    if (u.id === user?.id) {
      toast.error("You cannot block your own account.");
      return;
    }
    setSaving((prev) => new Set([...prev, u.id]));
    try {
      await updateUserStatus(u.id, u.status === "active" ? "blocked" : "active");
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, status: x.status === "active" ? "blocked" : "active" } : x)));
      toast.success(`Account ${u.status === "active" ? "blocked" : "reactivated"}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update account status.");
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(u.id);
        return next;
      });
    }
  };

  const changeRole = async (u: UserProfile, role: "donor" | "volunteer" | "admin") => {
    if (!isAdmin) return;
    setSaving((prev) => new Set([...prev, u.id]));
    try {
      await updateUserRole(u.id, role as "volunteer" | "admin");
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
      toast.success(`Role updated to ${role}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update role.");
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
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading users...</div>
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
          <div className="rounded-3xl border border-border bg-white shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
                        <span className="font-medium text-foreground">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{u.email}</td>
                    <td className="px-6 py-4">
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value as any)}
                        className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm outline-none ring-primary transition focus:ring-2"
                      >
                        {["donor", "volunteer", "admin"].map((r) => (
                          <option key={r} value={r}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleStatus(u)}
                        disabled={u.id === user?.id || saving.has(u.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${u.status === "active" ? "bg-rose-50 text-rose-600 hover:bg-rose-100" : "bg-green-50 text-green-600 hover:bg-green-100"}`}
                      >
                        {u.status === "active" ? "Block" : "Activate"}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/dashboard/profile`} className="text-xs text-primary underline underline-offset-4 hover:text-accent">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
