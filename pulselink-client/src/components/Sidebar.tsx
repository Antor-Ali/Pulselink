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
  ChevronRight,
  LogOut,
  ShieldCheck,
  Activity,
  Clock,
} from "lucide-react";

type SidebarItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: ("donor" | "volunteer" | "admin")[];
};

const DONOR_ITEMS: SidebarItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["donor", "volunteer", "admin"] },
  { label: "My Donation Requests", href: "/dashboard/my-donation-requests", icon: Activity, roles: ["donor"] },
  { label: "All Blood Donation Requests", href: "/dashboard/all-blood-donation-request", icon: Droplet, roles: ["volunteer", "admin"] },
  { label: "Create Request", href: "/dashboard/create-donation-request", icon: ShieldCheck, roles: ["donor", "volunteer", "admin"] },
  { label: "All Users", href: "/dashboard/all-users", icon: Users, roles: ["admin"] },
  { label: "Profile", href: "/dashboard/profile", icon: User, roles: ["donor", "volunteer", "admin"] },
  { label: "Funding", href: "/dashboard/funding", icon: Wallet, roles: ["donor", "volunteer", "admin"] },
];

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const role = user?.role ?? "donor";

  const items = DONOR_ITEMS.filter((i) => i.roles.includes(role as any));

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-white transition-all duration-300 ${
        collapsed ? "-translate-x-full" : "translate-x-0"
      }`}
    >
      <div className="flex h-16 items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary">
            <span className="text-white font-bold text-xs tracking-wider">PL</span>
          </div>
          <span className={collapsed ? "hidden" : "font-heading font-bold text-xl text-primary tracking-tight"}>
            PulseLink
          </span>
        </div>
        {!collapsed && (
          <button
            onClick={() => {}}
            className="rounded-lg p-2 text-muted-foreground hover:bg-secondary transition"
            aria-label="Collapse sidebar"
          >
            <div className="w-0 h-0 border-l-4 border-r-4 border-transparent border-t-6 border-foreground" />
          </button>
        )}
      </div>

      <nav className="px-4 py-4 space-y-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
              pathname === item.href
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-secondary hover:text-primary"
            }`}
          >
            <item.icon className="h-5 w-5" />
            <span className={collapsed ? "hidden" : "block"}>{item.label}</span>
            {!collapsed && <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />}
          </Link>
        ))}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-border">
        <div className="flex items-center gap-3 rounded-xl px-4 py-3 bg-secondary/30">
          <div className="h-10 w-10 overflow-hidden rounded-full border border-border bg-background">
            {user?.image ? (
              <img src={user.image} className="h-full w-full object-cover" alt="Avatar" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-foreground">
                {(user?.name || "U").charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className={collapsed ? "hidden" : "flex flex-col"}>
            <p className="text-sm font-semibold text-foreground">{user?.name || "User"}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role || "donor"}</p>
          </div>
          <button
            onClick={handleLogout}
            className={`rounded-lg p-2 ${
              collapsed ? "text-primary" : "text-muted-foreground hover:bg-secondary hover:text-primary"
            } transition`}
            aria-label="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function SidebarToggler({ onToggle, collapsed }: { onToggle: () => void; collapsed: boolean }) {
  return (
    <button
      onClick={onToggle}
      className="fixed left-4 top-16 z-40 rounded-lg p-2 bg-primary text-white hidden md:flex transition"
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
    >
      {collapsed ? (
        <span className="w-0 h-0 border-l-4 border-r-4 border-transparent border-t-6 border-white" />
      ) : (
        <span className="w-0 h-0 border-r-4 border-l-4 border-transparent border-b-6 border-white" />
      )}
    </button>
  );
}
