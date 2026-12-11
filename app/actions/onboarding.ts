"use server";

import {
  crossmintFetch,
  identityFromJwt,
  locatorPath,
  logStep,
  type Identity,
} from "@/lib/server/crossmint";
import { get } from "@/lib/crossmint";
import { kycDocuments, kycUserBody } from "@/lib/server/kyc-fixture";

// The user's side of the setup, before a virtual account can open:
// 1. accept the Crossmint Terms of Service (EU region) and Privacy Policy
// 2. share the user's KYC data, then start identity verification
// 3. wait until full onramp KYC is verified
// Every action takes the Crossmint Auth JWT and verifies it on the server.

const USERS_API = "/2025-06-09/users";

export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; message: string; code?: string };

async function withIdentity<T>(
  jwt: string,
  run: (identity: Identity) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  let identity: Identity;
  try {
    identity = await identityFromJwt(jwt);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Not signed in.",
    };
  }
  return run(identity);
}

/** Step 1: records that the user accepted the Terms of Service and Privacy Policy. */
export async function acceptTerms(jwt: string): Promise<ActionResult> {
  return withIdentity(jwt, async ({ userLocator }) => {
    const acceptedAt = new Date().toISOString();
    const path = `${USERS_API}/${locatorPath(userLocator)}/legal-documents`;

    // EUR virtual accounts need the EU version of the Terms of Service
    const terms = await crossmintFetch(path, {
      method: "PUT",
      body: { type: "crossmint-terms-of-service", region: "eu", acceptedAt },
    });
    logStep("onboarding", "terms of service", terms);
    if (!terms.ok) return terms;

    const privacy = await crossmintFetch(path, {
      method: "PUT",
      body: { type: "crossmint-privacy-policy", acceptedAt },
    });
    logStep("onboarding", "privacy policy", privacy);
    if (!privacy.ok) return privacy;

    return { ok: true, data: undefined };
  });
}

/**
 * Step 2: shares the (dummy) KYC data and documents, then starts identity
 * verification.
 */
export async function submitIdentity(jwt: string): Promise<ActionResult> {
  return withIdentity(jwt, async ({ email, userLocator }) => {
    const path = `${USERS_API}/${locatorPath(userLocator)}`;

    const user = await crossmintFetch(path, {
      method: "PUT",
      body: kycUserBody(email),
    });
    logStep("onboarding", "kyc data", user);
    if (!user.ok) return user;

    // full onramp KYC asks for an ID and a selfie
    for (const { documentType, data } of kycDocuments()) {
      const upload = await crossmintFetch("/2025-06-09/documents", {
        method: "POST",
        body: { reference: { userLocator }, documentType, data },
      });
      logStep("onboarding", `document ${documentType}`, upload);
      if (!upload.ok) return upload;
    }

    const verification = await crossmintFetch(`${path}/identity-verification`, {
      method: "PUT",
    });
    logStep("onboarding", "start verification", verification);
    if (!verification.ok) return verification;

    return { ok: true, data: undefined };
  });
}

export type IdentityStatus = {
  /** Full onramp KYC, which a virtual account needs: not-started,
   *  requires-data, pending-review, pending-manual-review, verified,
   *  rejected or pending-privacy-policy. */
  onramp: string;
  /** What Crossmint still needs, when the status is requires-data. */
  missingData: string[];
};

/** Step 3: reads the verification result. The client polls this. */
export async function getIdentityStatus(
  jwt: string,
): Promise<ActionResult<IdentityStatus>> {
  return withIdentity(jwt, async ({ userLocator }) => {
    const result = await crossmintFetch(
      `${USERS_API}/${locatorPath(userLocator)}/identity-verification`,
      { method: "GET" },
    );
    if (!result.ok) return result;
    return { ok: true, data: eligibilityFor(result.body, "onramp") };
  });
}

function eligibilityFor(body: unknown, type: string): IdentityStatus {
  const eligibility = get(body, "eligibility");
  const entry = Array.isArray(eligibility)
    ? eligibility.find((e) => get(e, "type") === type)
    : undefined;
  const status = get(entry, "status");
  const missing = get(entry, "missingData");
  return {
    onramp: typeof status === "string" ? status : "not-started",
    missingData: Array.isArray(missing)
      ? missing.filter((m) => typeof m === "string")
      : [],
  };
}
