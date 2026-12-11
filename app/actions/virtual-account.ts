"use server";

import { DESTINATION_TOKEN, get } from "@/lib/crossmint";
import {
  crossmintFetch,
  identityFromJwt,
  logStep,
  type Identity,
} from "@/lib/server/crossmint";
import { readEvents } from "@/lib/server/webhook-store";
import { toVirtualAccount, type VirtualAccount } from "@/lib/virtual-account";
import type { ActionResult } from "./onboarding";

const VIRTUAL_ACCOUNTS_API = "/2026-09-16/virtual-accounts";

async function identityOrError(
  jwt: string,
): Promise<{ ok: true; identity: Identity } | { ok: false; message: string }> {
  try {
    return { ok: true, identity: await identityFromJwt(jwt) };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Not signed in.",
    };
  }
}

/**
 * The user's EVM wallet address, read on the server. The client could send
 * its address, but the server checks who owns the wallet instead of trusting
 * it. Crossmint Auth created the wallet at login, owned by the same user.
 */
async function walletAddressOf(identity: Identity): Promise<string | null> {
  const locator = encodeURIComponent(`${identity.userLocator}:evm`);
  const result = await crossmintFetch(`/2025-06-09/wallets/${locator}`, {
    method: "GET",
  });
  logStep("virtual-account", "wallet lookup", result);
  if (!result.ok) return null;
  const address = get(result.body, "address");
  return typeof address === "string" ? address : null;
}

/**
 * Opens the user's EUR virtual account. SEPA transfers to its IBAN arrive in
 * the user's wallet as USDC. The call is idempotent: if the account already
 * exists, Crossmint returns it (200) instead of opening a second one (201).
 */
export async function openVirtualAccount(
  jwt: string,
): Promise<ActionResult<VirtualAccount>> {
  const auth = await identityOrError(jwt);
  if (!auth.ok) return auth;
  const { identity } = auth;

  const walletAddress = await walletAddressOf(identity);
  if (!walletAddress) {
    return {
      ok: false,
      message: "Your wallet is not ready yet. Try again in a few seconds.",
    };
  }

  const result = await crossmintFetch(VIRTUAL_ACCOUNTS_API, {
    method: "POST",
    body: {
      userLocator: identity.userLocator,
      label: "EUR account",
      source: { currency: "eur" },
      destination: { walletAddress, tokenLocator: DESTINATION_TOKEN },
    },
  });
  logStep("virtual-account", "open", result);
  if (!result.ok) return result;

  const account = toVirtualAccount(result.body);
  if (!account) {
    return { ok: false, message: "Unexpected response from Crossmint." };
  }
  return { ok: true, data: account };
}

/** Reads a virtual account, if it belongs to the signed-in user. */
export async function getVirtualAccount(
  jwt: string,
  virtualAccountId: string,
): Promise<ActionResult<VirtualAccount>> {
  const auth = await identityOrError(jwt);
  if (!auth.ok) return auth;

  const result = await crossmintFetch(
    `${VIRTUAL_ACCOUNTS_API}/${encodeURIComponent(virtualAccountId)}`,
    { method: "GET" },
  );
  if (!result.ok) return result;

  // the API returns the userLocator as it was sent at creation
  const account = toVirtualAccount(result.body);
  if (
    !account ||
    get(result.body, "userLocator") !== auth.identity.userLocator
  ) {
    return {
      ok: false,
      message: "Virtual account not found.",
      code: "payments:virtual-account.not-found",
    };
  }
  return { ok: true, data: account };
}

// When a user has more than one account, show the most useful one.
const STATUS_RANK = ["active", "pending", "suspended", "failed", "closed"];

/**
 * Finds the signed-in user's virtual account, or null if they have none yet.
 * `GET /2026-09-16/virtual-accounts` lists the project's accounts; the server
 * keeps only the ones whose userLocator is this user's.
 */
export async function findVirtualAccount(
  jwt: string,
): Promise<ActionResult<VirtualAccount | null>> {
  const auth = await identityOrError(jwt);
  if (!auth.ok) return auth;
  const { userLocator } = auth.identity;

  const result = await crossmintFetch(
    `${VIRTUAL_ACCOUNTS_API}?userLocator=${encodeURIComponent(userLocator)}`,
    { method: "GET" },
  );
  logStep("virtual-account", "find", result);
  if (!result.ok) return result;

  const items = get(result.body, "data");
  const accounts = (Array.isArray(items) ? items : [])
    // the API returns the userLocator as it was sent at creation
    .filter((item) => get(item, "userLocator") === userLocator)
    .map(toVirtualAccount)
    .filter((account) => account !== null)
    .sort(
      (a, b) => STATUS_RANK.indexOf(a.status) - STATUS_RANK.indexOf(b.status),
    );
  return { ok: true, data: accounts[0] ?? null };
}

export type BankDeposit = {
  orderId: string;
  /** quote, payment, delivery or completed */
  phase: string;
  amount: string | null;
  currency: string | null;
  updatedAt: string;
};

/**
 * SEPA deposits into the account, from the orders.* webhooks the app received.
 * Each deposit becomes an onramp order; `payment.payer.virtualAccountId` names
 * the account that received it.
 */
export async function getBankDeposits(
  jwt: string,
  virtualAccountId: string,
): Promise<ActionResult<BankDeposit[]>> {
  // also checks that the account belongs to the user
  const account = await getVirtualAccount(jwt, virtualAccountId);
  if (!account.ok) return account;

  const byOrder = new Map<string, BankDeposit>();
  // newest first, so the first event per order is its latest state
  for (const event of await readEvents()) {
    const { order } = event;
    if (!order || event.virtualAccountId !== virtualAccountId) continue;
    if (byOrder.has(order.orderId)) continue;
    byOrder.set(order.orderId, {
      ...order,
      phase: order.phase ?? "payment",
      updatedAt: event.receivedAt,
    });
  }
  return { ok: true, data: [...byOrder.values()] };
}
