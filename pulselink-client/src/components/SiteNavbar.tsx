"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, HeartPulse, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";

import { signOut, useSession } from "@/lib/auth-client";
import { useCurrentUser } from "@/lib/use-current-user";
import { Avatar } from "@/components/ui/Avatar";
import type { UserProfile } from "@/types/user";

const links = [
  { href: "/donation-requests", label: "Donation Requests" },
  { href: "/dashboard/funding", label: "Funding" },
];

export function SiteNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { user } = useCurrentUser(Boolean(session?.user));
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const loggedIn = Boolean(session?.user);
  const currentUser = user ?? (session?.user as UserProfile | undefined);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  const handleLogout = async () => {
    setProfileOpen(false);
    setMenuOpen(false);
    try {
      await signOut();
      toast.success("You have been logged out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  };

  const visibleLinks = loggedIn ? links : links.slice(0, 1);

  const navLinkClass = (href: string) =>
    "rounded-xl px-4 py-2 text-sm font-semibold transition " +
    (pathname === href || pathname.startsWith(`${href}/`)
      ? "bg-secondary text-primary"
      : "text-foreground/80 hover:bg-secondary/70 hover:text-primary");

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
          {visibleLinks.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(link.href)}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isPending ? (
            <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" aria-hidden="true" />
          ) : !loggedIn ? (
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent"
            >
              Login
            </Link>
          ) : (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-white py-1.5 pl-1.5 pr-3 transition hover:border-primary/30 hover:shadow-sm"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
              >
                <Avatar src={currentUser?.image} name={currentUser?.name ?? "User"} size="sm" />
                <span className="max-w-[10rem] truncate text-sm font-semibold text-foreground">
                  {currentUser?.name ?? "Account"}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-muted-foreground transition ${profileOpen ? "rotate-180" : ""}`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {currentUser?.name ?? "User"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{currentUser?.email ?? ""}</p>
                  </div>
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition hover:bg-secondary hover:text-primary"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Logout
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
            {visibleLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
            {loggedIn && (
              <Link
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-secondary hover:text-primary"
              >
                Dashboard
              </Link>
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
            {!loggedIn ? (
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
              >
                Login
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-rose-600"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
