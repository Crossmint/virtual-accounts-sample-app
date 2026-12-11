"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet, type Transfers } from "@crossmint/client-sdk-react-ui";

export type ActivityItem = Transfers["data"][number];

const POLL_MS = 15_000;

/** USDC transfers from the client wallet SDK, newest first. */
export function useActivity(enabled: boolean) {
  const { wallet, status } = useWallet();
  const [items, setItems] = useState<ActivityItem[]>([]);
  // true until the first fetch lands
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (): Promise<ActivityItem[]> => {
    if (!wallet) return [];
    try {
      // the API rejects status "failed" today
      const { data } = await wallet.transfers({
        status: "successful",
        tokens: "usdc",
      });
      return [...data].sort(
        (a, b) =>
          new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
      );
    } catch {
      return [];
    }
  }, [wallet]);

  const refresh = useCallback(async () => {
    setItems(await load());
  }, [load]);

  // state is set after the await, see react-hooks/set-state-in-effect.
  // Polls, because a SEPA deposit can arrive at any time.
  useEffect(() => {
    if (!enabled || status !== "loaded" || !wallet) return;
    let cancelled = false;
    const poll = async () => {
      const next = await load();
      if (cancelled) return;
      setItems(next);
      setLoading(false);
    };
    void poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [enabled, status, wallet, load]);

  return { items, loading, refresh };
}
