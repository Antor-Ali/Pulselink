"use client";

import { useState } from "react";
import Link from "next/link";
import { Home, Menu, HeartPulse } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile-only dashboard header (desktop uses the sidebar, no top navbar). */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white px-4 md:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-white">
            <HeartPulse className="h-4 w-4" />
          </span>
          <span className="font-heading text-lg font-bold text-foreground">
            Pulse<span className="text-primary">Link</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary hover:text-primary"
            aria-label="Back to home"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-border bg-white p-2.5 text-foreground transition hover:bg-secondary"
            aria-label="Open dashboard navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className={`min-h-screen transition-all duration-300 ${collapsed ? "md:pl-20" : "md:pl-64"}`}>
        <main>{children}</main>
      </div>
    </div>
  );
}
