import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { get } from "@/lib/crossmint";

// Webhook events the app received, kept so the UI can show bank deposits.
// Only the fields the UI shows are kept: a full payload can hold bank and
// personal details.
//
// A JSON file is enough for a sample app. In production, use a database: on
// Vercel only /tmp can be written, and each server instance has its own /tmp,
// so events can be missing from some requests.

/** The order fields the deposit list shows, from an orders.* event. */
export type OrderSummary = {
  orderId: string;
  /** quote, payment, delivery or completed */
  phase: string | null;
  amount: string | null;
  currency: string | null;
};

export type StoredEvent = {
  /** the Svix message id, so a redelivered event is stored once */
  id: string;
  type: string;
  receivedAt: string;
  /** the virtual account the event is about, if it names one */
  virtualAccountId: string | null;
  order: OrderSummary | null;
};

const DIR = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "webhook-events.json");
const MAX_EVENTS = 500;

export async function readEvents(): Promise<StoredEvent[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as StoredEvent[];
  } catch {
    return [];
  }
}

/** Adds an event. Returns false if the event was already stored. */
export async function addEvent(event: StoredEvent): Promise<boolean> {
  const events = await readEvents();
  // webhooks are delivered at least once
  if (events.some((e) => e.id === event.id)) return false;
  await mkdir(DIR, { recursive: true });
  await writeFile(
    FILE,
    JSON.stringify([event, ...events].slice(0, MAX_EVENTS), null, 2),
  );
  return true;
}

/**
 * The virtual account an event is about.
 * - `virtual_accounts.status.updated`: `data.virtualAccount.virtualAccountId`
 * - `orders.*` paid by a bank deposit: `data.payment.payer.virtualAccountId`,
 *   once the deposit is recorded
 */
export function virtualAccountIdOf(data: unknown): string | null {
  const fromStatus = get(get(data, "virtualAccount"), "virtualAccountId");
  if (typeof fromStatus === "string") return fromStatus;
  const fromOrder = get(get(get(data, "payment"), "payer"), "virtualAccountId");
  if (typeof fromOrder === "string") return fromOrder;
  return null;
}

/** The order an `orders.*` event is about. `data` is the order. */
export function orderSummaryOf(
  type: string,
  data: unknown,
): OrderSummary | null {
  if (!type.startsWith("orders.")) return null;
  const orderId = get(data, "orderId");
  if (typeof orderId !== "string") return null;
  const payment = get(data, "payment");
  const received = get(payment, "received");
  const str = (value: unknown) => (typeof value === "string" ? value : null);
  return {
    orderId,
    phase: str(get(data, "phase")),
    amount: str(get(received, "amount")),
    currency: str(get(received, "currency")) ?? str(get(payment, "currency")),
  };
}
