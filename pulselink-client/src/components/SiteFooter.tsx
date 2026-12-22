import Link from "next/link";
import { HeartPulse, Mail, MapPin, Phone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white">
                <HeartPulse className="h-5 w-5" />
              </span>
              <span className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Pulse<span className="text-primary">Link</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              A community-powered platform connecting donors with patients who need blood, fast and safely.
            </p>
            <div className="mt-5 flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-primary">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Community active
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { href: "/", label: "Home" },
                { href: "/donation-requests", label: "Donation Requests" },
                { href: "/search", label: "Find Donors" },
                { href: "/dashboard", label: "Dashboard" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-muted-foreground transition hover:text-primary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { href: "/dashboard/funding", label: "Give funding" },
                { href: "/dashboard/profile", label: "Your profile" },
                { href: "/login", label: "Log in" },
                { href: "/register", label: "Register" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-muted-foreground transition hover:text-primary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  +880 2 5555 0123
                  <br />
                  <span className="text-xs">Mon-Sun, 8am - 10pm</span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <a href="mailto:support@pulselink.dev" className="transition hover:text-primary">
                  support@pulselink.dev
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Dhaka Medical College Area
                  <br />
                  Dhaka, Bangladesh
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © PulseLink. A demo project built for community blood donation.
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/search" className="transition hover:text-primary">
              Donors
            </Link>
            <Link href="/donation-requests" className="transition hover:text-primary">
              Requests
            </Link>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="PulseLink on X"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:border-primary hover:text-primary"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M18.9 2H22l-7.1 8.1L23.2 22h-6.6l-5.2-6.8L5.4 22H2.2l7.6-8.7L2 2h6.7l4.7 6.2L18.9 2Zm-1.1 18h1.8L7.1 3.9H5.2L17.8 20Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}