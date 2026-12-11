import "server-only";

import { CrossmintAuth, createCrossmint } from "@crossmint/server-sdk";

import { get } from "@/lib/crossmint";

// Server-key Crossmint calls shared by the server actions. The server key
// never leaves the server.

const BASE_URL =
  process.env.CROSSMINT_BASE_URL ?? "https://staging.crossmint.com";

export function serverApiKey(): string | null {
  const key = process.env.CROSSMINT_SERVER_API_KEY;
  // rejects a ck_ client key used by mistake
  if (!key || !key.startsWith("sk_")) return null;
  return key;
}

let crossmintAuth: CrossmintAuth | null = null;
function getCrossmintAuth(): CrossmintAuth {
  const apiKey = serverApiKey();
  if (!apiKey) {
    throw new Error(
      "CROSSMINT_SERVER_API_KEY is missing or not an sk_ key. See .env.template.",
    );
  }
  crossmintAuth ??= CrossmintAuth.from(createCrossmint({ apiKey }));
  return crossmintAuth;
}

/** The signed-in user, as the server sees it. */
export type Identity = {
  email: string;
  /** `email:<email>`, the user locator for the Users and Virtual Accounts APIs. */
  userLocator: string;
};

/**
 * Turns the Crossmint Auth JWT from the browser into a verified identity.
 * Never trust an email or locator sent by the client: verify the JWT and read
 * the email from Crossmint. Needs the `users.read` scope on the server key.
 *
 * The locator is `email:<email>`, the same user that Crossmint Auth signs in
 * and that owns the wallet. A `userId:` locator would name a different,
 * project-scoped user.
 */
export async function identityFromJwt(
  jwt: string | undefined,
): Promise<Identity> {
  if (!jwt) throw new Error("Not signed in.");
  const auth = getCrossmintAuth();
  // checks the signature, expiry and that the token is for this project
  const { sub } = await auth.verifyCrossmintJwt(jwt);
  if (!sub) throw new Error("The session token has no user.");
  let email = emailBySub.get(sub);
  if (!email) {
    const user = await auth.getUser(sub);
    if (!user.email) throw new Error("This demo needs an email login.");
    email = user.email.toLowerCase();
    emailBySub.set(sub, email);
  }
  return { email, userLocator: `email:${email}` };
}

// The status polls verify the JWT every time, but look up the email only once
// per user and server instance.
const emailBySub = new Map<string, string>();

export type FetchResult =
  | { ok: true; status: number; body: unknown }
  | { ok: false; status: number | null; message: string; code?: string };

/** Calls the Crossmint API with the server key. Never throws on an HTTP error. */
export async function crossmintFetch(
  path: string,
  init: { method: string; body?: unknown },
): Promise<FetchResult> {
  const key = serverApiKey();
  if (!key) {
    return {
      ok: false,
      status: null,
      message:
        "CROSSMINT_SERVER_API_KEY is missing or not an sk_ key. See .env.template.",
    };
  }
  try {
    const res = await fetch(`${BASE_URL}/api${path}`, {
      method: init.method,
      headers: {
        "X-API-KEY": key,
        ...(init.body !== undefined && { "Content-Type": "application/json" }),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const message = get(body, "message");
      const code = get(body, "code");
      return {
        ok: false,
        status: res.status,
        message: typeof message === "string" ? message : res.statusText,
        code: typeof code === "string" ? code : undefined,
      };
    }
    return { ok: true, status: res.status, body };
  } catch (error) {
    return {
      ok: false,
      status: null,
      message: error instanceof Error ? error.message : "network error",
    };
  }
}

/** Puts a user locator into a URL path. */
export function locatorPath(userLocator: string): string {
  return encodeURIComponent(userLocator);
}

// Outcome only: the HTTP status and, on failure, the API error code. Never
// log keys, KYC data, bank details or error messages (they can name the user).
export function logStep(scope: string, step: string, result: FetchResult) {
  const code = !result.ok && result.code ? ` ${result.code}` : "";
  console.log(`[${scope}] ${step}: ${result.status ?? "network error"}${code}`);
}
