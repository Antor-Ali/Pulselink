import Link from "next/link";
import { HeartPulse } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)]">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between py-2">
          <Link href="/" className="flex items-center gap-2.5" aria-label="PulseLink home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Pulse<span className="text-primary">Link</span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground transition hover:text-primary"
          >
            Back to home
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center py-10">{children}</main>
      </div>
    </div>
  );
}
