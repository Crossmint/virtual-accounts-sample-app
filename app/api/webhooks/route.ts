import { NextResponse } from "next/server";
import { Webhook } from "svix";

import { get } from "@/lib/crossmint";
import {
  addEvent,
  orderSummaryOf,
  virtualAccountIdOf,
} from "@/lib/server/webhook-store";

// Receives Crossmint webhooks. Subscribe this URL to:
// - virtual_accounts.status.updated: the account opened, or was suspended,
//   failed or closed
// - orders.*: a SEPA deposit into the account became an onramp order
//
// Crossmint signs webhooks with Svix. Set CROSSMINT_WEBHOOK_SECRET to the
// endpoint's signing secret (whsec_...) from the Crossmint console.
export async function POST(request: Request) {
  const secret = process.env.CROSSMINT_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("[webhooks] CROSSMINT_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { message: "Webhook secret not configured." },
      { status: 500 },
    );
  }

  const payload = await request.text();
  const svixId = request.headers.get("svix-id") ?? "";
  let event: unknown;
  try {
    // checks the signature and rejects old timestamps (replays)
    event = new Webhook(secret).verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
      "svix-signature": request.headers.get("svix-signature") ?? "",
    });
  } catch {
    console.warn("[webhooks] signature check failed");
    return NextResponse.json(
      { message: "Invalid signature." },
      { status: 401 },
    );
  }

  const type = get(event, "type");
  const data = get(event, "data");
  const eventType = typeof type === "string" ? type : "unknown";
  const added = await addEvent({
    id: svixId,
    type: eventType,
    receivedAt: new Date().toISOString(),
    virtualAccountId: virtualAccountIdOf(data),
    order: orderSummaryOf(eventType, data),
  });
  // outcome only: the event data can hold bank and personal details
  console.log(`[webhooks] ${eventType}: ${added ? "stored" : "duplicate"}`);

  // answer 2xx quickly, or Svix retries the delivery
  return NextResponse.json({ received: true });
}
