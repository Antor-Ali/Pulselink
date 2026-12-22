"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOut, useSession } from "@/lib/auth-client";

export default function Home() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error(error.message || "Could not log out. Please try again.");
      return;
    }
    toast.success("You have been logged out.");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-6 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
        <div className="w-full max-w-2xl rounded-3xl border border-border bg-white p-10 text-center shadow-sm">
          <p className="mb-4 inline-flex rounded-full bg-secondary px-4 py-1 text-sm font-semibold tracking-wide text-primary">
            PulseLink Platform
          </p>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            PulseLink
          </h1>
          <p className="mt-4 text-lg text-muted-foreground sm:text-xl">
            Blood Donation &amp; Community Platform
          </p>
          <div className="mx-auto mt-8 h-1 w-24 rounded-full bg-accent" />

          <div className="mt-10 rounded-2xl border border-border bg-background p-6 text-left">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Authentication status
            </p>
            {isPending ? (
              <p className="mt-3 text-sm text-muted-foreground">Checking your session...</p>
            ) : session?.user ? (
              <div className="mt-3 space-y-4">
                <div>
                  <p className="text-lg font-semibold text-foreground">
                    Signed in as {session.user.name || "PulseLink user"}
                  </p>
                  <p className="text-sm text-muted-foreground">{session.user.email}</p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link href="/profile" className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent">
                    My profile
                  </Link>
                  <button onClick={handleLogout} className="inline-flex items-center justify-center rounded-xl border border-primary px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-secondary">
                    Log out
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-4">
                <p className="text-sm text-muted-foreground">
                  You are not signed in yet. Create an account or log in to continue.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link href="/register" className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent">
                    Create account
                  </Link>
                  <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-primary px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-secondary">
                    Log in
                  </Link>
                </div>
              </div>
            )}
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            Authentication and donor profile foundation are active. Dashboards and donation requests will be added in later phases.
          </p>
        </div>
      </div>
    </main>
  );
}
