"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, LogOut, Menu, HeartPulse, ChevronDown, X } from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { useCurrentUser } from "@/lib/use-current-user";
import { Avatar } from "@/components/ui/Avatar";
import type { UserProfile } from "@/types/user";
import { toast } from "sonner";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/donation-requests", label: "Donation Requests" },
  { href: "/search", label: "Find Donors" },
];

export function SiteNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { user } = useCurrentUser(Boolean(session?.user));
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const sessionUser = session?.user as UserProfile | undefined;
  const currentUser = user ?? sessionUser;
  const loggedIn = Boolean(session?.user);
  const role = currentUser?.role;

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await signOut();
      toast.success("You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  };

  const dashboardHref = "/dashboard";
  const showMyRequests = role === "donor";
  const showAllRequests = role === "admin" || role === "volunteer";

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="PulseLink home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-lg shadow-primary/20">
            <HeartPulse className="h-6 w-6" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Pulse<span className="text-primary">Link</span>
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Blood donation
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {publicLinks.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  "rounded-xl px-4 py-2 text-sm font-semibold transition " +
                  (active ? "bg-secondary text-primary" : "text-foreground/80 hover:bg-secondary/70 hover:text-primary")
                }
              >
                {link.label}
              </Link>
            );
          })}
          {loggedIn && (
            <Link
              href="/dashboard/funding"
              className={
                "rounded-xl px-4 py-2 text-sm font-semibold transition " +
                (pathname.startsWith("/dashboard/funding")
                  ? "bg-secondary text-primary"
                  : "text-foreground/80 hover:bg-secondary/70 hover:text-primary")
              }
          >
            Funding
          </Link>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {!loggedIn ? (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary hover:text-primary"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent"
              >
                Join as a donor
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-white py-1.5 pl-1.5 pr-3 transition hover:border-primary/30 hover:shadow-sm"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <Avatar src={currentUser?.image} name={currentUser?.name ?? "User"} size="sm" />
                <span className="flex flex-col items-start leading-tight">
                  <span className="max-w-[10rem] truncate text-sm font-semibold text-foreground">
                    {currentUser?.name ?? "PulseLink user"}
                  </span>
                  <span className="text-[11px] capitalize text-muted-foreground">{role ?? "Member"}</span>
                </span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition ${profileOpen ? "rotate-180" : ""}`} />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-foreground">{currentUser?.name ?? "User"}</p>
                    <p className="truncate text-xs text-muted-foreground">{currentUser?.email ?? "No email"}</p>
                  </div>
                  <Link href={dashboardHref} role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                    Dashboard
                  </Link>
                  {showMyRequests && (
                    <Link href="/dashboard/my-donation-requests" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                      My donation requests
                    </Link>
                  )}
                  {showAllRequests && (
                    <Link href="/dashboard/all-blood-donation-request" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                      All requests
                    </Link>
                  )}
                  {role === "admin" && (
                    <Link href="/dashboard/all-users" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                      Manage users
                    </Link>
                  )}
                  <Link href="/dashboard/funding" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                    Funding
                  </Link>
                  <Link href="/dashboard/profile" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary">
                    Profile
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl border border-border bg-white p-2.5 text-foreground lg:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
            {loggedIn && (
              <>
                <Link href="/dashboard" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                  Dashboard
                </Link>
                {showMyRequests && (
                  <Link href="/dashboard/my-donation-requests" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                    My donation requests
                  </Link>
                )}
                {showAllRequests && (
                  <Link href="/dashboard/all-blood-donation-request" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                    All requests
                  </Link>
                )}
                {role === "admin" && (
                  <Link href="/dashboard/all-users" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                    Manage users
                  </Link>
                )}
                <Link href="/dashboard/funding" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                  Funding
                </Link>
                <Link href="/dashboard/profile" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary">
                  Profile
                </Link>
              </>
            )}
</nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
            {loggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            ) : (
              <>
                <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary">
                  Log in
                </Link>
                <Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white">
                  Join as a donor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {isPending && <span className="sr-only">Loading session</span>}
    </header>
  );
}