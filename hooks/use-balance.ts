"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@crossmint/client-sdk-react-ui";

const POLL_MS = 15_000;

/**
 * The wallet's USDC balance, from the client wallet SDK. It polls, because
 * a SEPA deposit can arrive at any time. undefined until the first read.
 */
export function useBalance(): number | undefined {
  const { wallet, status } = useWallet();
  const [usdc, setUsdc] = useState<number>();

  useEffect(() => {
    if (status !== "loaded" || !wallet) return;
    let cancelled = false;
    const load = async () => {
      try {
        const balances = await wallet.balances();
        if (!cancelled) setUsdc(Number(balances.usdc.amount) || 0);
      } catch {
        // keep the last value; the next poll tries again
      }
    };
    void load();
    const id = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [wallet, status]);

  return usdc;
}
