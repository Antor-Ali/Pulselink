"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { useCurrentUser } from "@/lib/use-current-user";
import Link from "next/link";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { user, loading, blocked } = useCurrentUser(Boolean(session));

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  if (isPending || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="rounded-2xl border border-border bg-white px-6 py-4 text-sm text-muted-foreground shadow-sm">
          Checking your session...
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  if (blocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div className="rounded-3xl border border-border bg-white p-10 shadow-sm">
          <p className="text-lg font-semibold text-foreground">Your account is blocked</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Please contact support to regain access to PulseLink.
          </p>
          <Link href="/" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
