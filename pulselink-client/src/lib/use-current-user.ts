"use client";

import { useCallback, useEffect, useState } from "react";
import { getProfile } from "@/services/user.service";
import type { UserProfile } from "@/types/user";

export function useCurrentUser(enabled = true) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void load();
    else setLoading(false);
  }, [enabled, load]);

  return { user, loading, error, blocked, refresh: load };
}