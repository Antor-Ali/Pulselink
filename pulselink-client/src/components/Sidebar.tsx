"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/lib/use-current-user";
import { signOut } from "@/lib/auth-client";
import {
  LayoutDashboard,
  User,
  Users,
  Droplet,
  Wallet,
  LogOut,
  ShieldCheck,
  Activity,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  HeartPulse,
  Home,
} from "lucide-react";

type SidebarItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: ("donor" | "volunteer" | "admin")[];
};

const NAV_ITEMS: SidebarItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["donor", "volunteer", "admin"] },
  { label: "My Donation Requests", href: "/dashboard/my-donation-requests", icon: Activity, roles: ["donor"] },
  { label: "All Blood Donation Requests", href: "/dashboard/all-blood-donation-request", icon: Droplet, roles: ["volunteer", "admin"] },
  { label: "Create Request", href: "/dashboard/create-donation-request", icon: ShieldCheck, roles: ["donor", "volunteer", "admin"] },
  { label: "All Users", href: "/dashboard/all-users", icon: Users, roles: ["admin"] },
  { label: "Profile", href: "/dashboard/profile", icon: User, roles: ["donor", "volunteer", "admin"] },
  { label: "Funding", href: "/dashboard/funding", icon: Wallet, roles: ["donor", "volunteer", "admin"] },
];

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
};

export function Sidebar({ collapsed, mobileOpen, onCloseMobile, onToggleCollapse }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const role = user?.role ?? "donor";

  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside
      aria-label="Dashboard navigation"
      className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-white transition-all duration-300 ${
        collapsed ? "md:w-20" : "md:w-64"
      } ${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
    >
      <div className={`flex h-16 shrink-0 items-center border-b border-border px-4 ${collapsed ? "md:justify-center" : "justify-between"}`}>
        <Link href="/dashboard" className={`flex items-center gap-2.5 ${collapsed ? "md:hidden" : ""}`} onClick={onCloseMobile}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span className="font-heading text-xl font-bold tracking-tight text-foreground">
            Pulse<span className="text-primary">Link</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-primary md:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-primary md:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              title={item.label}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                active
                  ? "bg-primary text-white shadow-sm shadow-primary/20"
                  : "text-muted-foreground hover:bg-secondary hover:text-primary"
              } ${collapsed ? "md:justify-center" : ""}`}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
            </Link>
          );
        })}

        <Link
          href="/"
          onClick={onCloseMobile}
          title="Back to home"
          className={`mt-3 flex items-center gap-3 rounded-xl border border-border px-3 py-3 text-sm font-semibold text-foreground transition hover:border-primary/30 hover:bg-secondary hover:text-primary ${
            collapsed ? "md:justify-center" : ""
          }`}
        >
          <Home className="h-5 w-5 shrink-0" />
          <span className={collapsed ? "md:hidden" : ""}>Back to home</span>
        </Link>
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <div className={`flex items-center gap-3 rounded-xl bg-secondary/40 p-2.5 ${collapsed ? "md:flex-col md:gap-2" : ""}`}>
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border bg-white">
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote avatar URL from ImageBB
              <img src={user.image} className="h-full w-full object-cover" alt="" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-primary">
                {(user?.name || "U").charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className={`min-w-0 flex-1 ${collapsed ? "md:hidden" : ""}`}>
            <p className="truncate text-sm font-semibold text-foreground">{user?.name || "User"}</p>
            <p className="truncate text-xs capitalize text-muted-foreground">{user?.role || "donor"}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-white hover:text-primary"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
