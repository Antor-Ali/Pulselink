"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/use-current-user";
import { getDashboardStats } from "@/services/stats.service";
import type { ChartPoint, DashboardStats } from "@/services/stats.service";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Dot } from "recharts";
import { HeartPulse, Users, Droplet, Wallet, Clock, ChevronRight } from "lucide-react";

const statIcons: Record<string, any> = {
  donors: Users,
  requests: Droplet,
  funding: Wallet,
};

function StatCard({ title, value, delta, icon: Icon }: { title: string; value: React.ReactNode; delta?: React.ReactNode; icon: any }) {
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

export default function DashboardPage() {
  const { user } = useCurrentUser();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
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
    return () => {
      mounted = false;
    };
  }, []);

  const series = (points: ChartPoint[]) => points.map((p) => p.value);
  const labels = (points: ChartPoint[]) => points.map((p) => p.label);

  if (loading || !stats) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading dashboard...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Dashboard</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">
              Welcome back, {user?.name ? user.name.split(" ")[0] : "there"}
            </h1>
          </div>
          <Link href="/dashboard/funding" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-accent">
            Fund PulseLink <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatCard title="Total users" value={stats.totalUsers} delta={`${stats.totalDonors} donors`} icon={statIcons.donors} />
          <StatCard title="Active requests" value={stats.totalRequests} delta={`${stats.pendingRequests} pending`} icon={statIcons.requests} />
          <StatCard title="Funding raised" value={`৳${stats.totalFunding.toLocaleString()}`} delta={`${stats.fundingCount} contributions`} icon={statIcons.funding} />
          <StatCard title="Your role" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Member"} icon={HeartPulse} />
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Requests over time</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.charts.monthly}>
                  <CartesianGrid strokeDasharray="3 3" className="text-border/40" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} hide />
                  <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "8px 12px" }} />
                  <Dot fill="#9F1239" />
                  <Line type="monotone" dataKey="value" stroke="#9F1239" strokeWidth={2} dot fill="#9F1239" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-3xl border border-border bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Recent activity</p>
            <div className="space-y-3">
              {[
                { label: "Join as donor", time: "2m ago" },
                { label: "Funding contribution", time: "15m ago" },
                { label: "Request approved", time: "1h ago" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
                      <HeartPulse className="h-4 w-4" />
                    </div>
                    <span className="text-foreground">{item.label}</span>
                  </div>
                  <span className="text-muted-foreground">{item.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-border bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Quick actions</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href="/dashboard/my-donation-requests" className="rounded-xl border border-border p-4 text-sm text-foreground hover:bg-secondary hover:text-primary transition">
              My donation requests
            </Link>
            <Link href="/dashboard/profile" className="rounded-xl border border-border p-4 text-sm text-foreground hover:bg-secondary hover:text-primary transition">
              Profile settings
            </Link>
            <Link href="/search" className="rounded-xl border border-border p-4 text-sm text-foreground hover:bg-secondary hover:text-primary transition">
              Find donors
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
