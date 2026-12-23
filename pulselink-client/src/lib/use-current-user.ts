"use client";

import { useCallback, useEffect, useState } from "react";
import { getProfile } from "@/services/user.service";
import type { UserProfile } from "@/types/user";

export function useCurrentUser(enabled = true) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await getProfile();
      setUser(response.data.user);
      setBlocked(false);
      setError(null);
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 403) {
        setUser(null);
        setBlocked(true);
        setError("Your account is blocked.");
      } else if (status === 401) {
        setUser(null);
        setBlocked(false);
        setError("Your session has expired. Please log in again.");
      } else {
        setError(err instanceof Error ? err.message : "Could not load your profile.");
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    (async () => {
      try {
        const response = await getProfile();
        if (!active) return;
        setUser(response.data.user);
        setBlocked(false);
        setError(null);
      } catch (err) {
        if (!active) return;
        const status = (err as Error & { status?: number }).status;
        if (status === 403) {
          setUser(null);
          setBlocked(true);
          setError("Your account is blocked.");
        } else if (status === 401) {
          setUser(null);
          setBlocked(false);
          setError("Your session has expired. Please log in again.");
        } else {
          setError(err instanceof Error ? err.message : "Could not load your profile.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled]);

  // While the first request is in flight the user and error are both empty.
  const loading = enabled && !user && !error;

  return { user, loading, error, blocked, refresh: load };
}
