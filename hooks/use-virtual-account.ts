"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  acceptTerms,
  getIdentityStatus,
  submitIdentity,
} from "@/app/actions/onboarding";
import {
  findVirtualAccount,
  getBankDeposits,
  getVirtualAccount,
  openVirtualAccount,
  type BankDeposit,
} from "@/app/actions/virtual-account";
import type { VirtualAccount } from "@/lib/virtual-account";

export type SetupStep = "terms" | "identity" | "opening";

export type VirtualAccountState =
  /** looking up the user's account */
  | { phase: "loading" }
  /** no account yet: show the "Get your IBAN" screen */
  | { phase: "none" }
  | { phase: "setting-up"; step: SetupStep }
  | { phase: "error"; step: SetupStep | null; message: string }
  | { phase: "ready"; account: VirtualAccount };

const KYC_POLL_MS = 3_000;
const KYC_MAX_POLLS = 20;
const ACCOUNT_POLL_MS = 5_000;
const DEPOSITS_POLL_MS = 10_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class StepError extends Error {
  constructor(
    readonly step: SetupStep,
    message: string,
  ) {
    super(message);
  }
}

const KYC_FAILED: Record<string, string> = {
  rejected: "Identity verification was rejected.",
  "requires-data": "Crossmint needs more identity data",
  "pending-privacy-policy": "The Privacy Policy was not accepted.",
};

/**
 * The user's EUR virtual account and the setup that opens it.
 * `jwt` is the Crossmint Auth session token: every server action verifies it.
 */
export function useVirtualAccount(
  jwt: string | undefined,
  email: string | undefined,
) {
  const [state, setState] = useState<VirtualAccountState>({ phase: "loading" });
  const [deposits, setDeposits] = useState<BankDeposit[]>([]);
  // the SDK refreshes the JWT; long polls read the latest one
  const jwtRef = useRef(jwt);
  useEffect(() => {
    jwtRef.current = jwt;
  }, [jwt]);
  const running = useRef(false);

  const account = state.phase === "ready" ? state.account : null;
  const accountId = account?.virtualAccountId;
  const accountStatus = account?.status;

  // look up the user's account once per login
  const signedIn = Boolean(jwt && email);
  useEffect(() => {
    if (!signedIn || !email) return;
    let cancelled = false;
    (async () => {
      setDeposits([]);
      const result = await findVirtualAccount(jwtRef.current ?? "");
      if (cancelled) return;
      if (result.ok && result.data) {
        setState({ phase: "ready", account: result.data });
      } else if (result.ok) {
        setState({ phase: "none" });
      } else {
        setState({ phase: "error", step: null, message: result.message });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn, email]);

  /** Runs the setup: terms, identity, then the account. Safe to run again. */
  const start = useCallback(async () => {
    if (!email || running.current) return;
    running.current = true;
    const token = () => jwtRef.current ?? "";
    try {
      setState({ phase: "setting-up", step: "terms" });
      const terms = await acceptTerms(token());
      if (!terms.ok) throw new StepError("terms", terms.message);

      // Always share the KYC data, even for a user who is already verified:
      // the account needs an EU/EEA resident, and a user verified elsewhere
      // may not be one. Crossmint refuses a change to a stored country, so a
      // reused staging email with a non-EU identity fails here, with a clear
      // message. A real app sends the data its own KYC provider verified.
      setState({ phase: "setting-up", step: "identity" });
      const submitted = await submitIdentity(token());
      if (!submitted.ok) throw new StepError("identity", submitted.message);
      let kyc = await getIdentityStatus(token());
      for (let i = 0; kyc.ok && kyc.data.onramp !== "verified"; i++) {
        const { onramp, missingData } = kyc.data;
        if (onramp in KYC_FAILED) {
          const missing = missingData.length
            ? `: ${missingData.join(", ")}.`
            : ".";
          throw new StepError(
            "identity",
            onramp === "requires-data"
              ? `${KYC_FAILED[onramp]}${missing}`
              : KYC_FAILED[onramp],
          );
        }
        if (i >= KYC_MAX_POLLS) {
          throw new StepError(
            "identity",
            `Verification is still "${onramp}". Check that KYC data imports are on for the project.`,
          );
        }
        await sleep(KYC_POLL_MS);
        kyc = await getIdentityStatus(token());
      }
      if (!kyc.ok) throw new StepError("identity", kyc.message);

      setState({ phase: "setting-up", step: "opening" });
      const opened = await openVirtualAccount(token());
      if (!opened.ok) {
        throw new StepError("opening", describeOpenError(opened));
      }
      setState({ phase: "ready", account: opened.data });
    } catch (error) {
      setState({
        phase: "error",
        step: error instanceof StepError ? error.step : null,
        message:
          error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      running.current = false;
    }
  }, [email]);

  // a new account is pending until the bank opens it. The status webhook
  // reports the change too, but polling works without a public webhook URL.
  useEffect(() => {
    if (!accountId || accountStatus !== "pending") return;
    const id = setInterval(async () => {
      const result = await getVirtualAccount(jwtRef.current ?? "", accountId);
      if (result.ok && result.data.status !== "pending") {
        setState({ phase: "ready", account: result.data });
      }
    }, ACCOUNT_POLL_MS);
    return () => clearInterval(id);
  }, [accountId, accountStatus]);

  // deposits come from the orders.* webhooks the server stored
  useEffect(() => {
    if (!accountId || accountStatus !== "active") return;
    let cancelled = false;
    const load = async () => {
      const result = await getBankDeposits(jwtRef.current ?? "", accountId);
      if (!cancelled && result.ok) setDeposits(result.data);
    };
    void load();
    const id = setInterval(load, DEPOSITS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [accountId, accountStatus]);

  return { state, deposits, start };
}

// API error codes look like `payments:virtual-account.invalid-request`. The
// messages are readable, so most errors show as they are.
function describeOpenError(error: { message: string; code?: string }): string {
  const code = error.code ?? "";
  if (/addon/i.test(code)) {
    return "Virtual accounts are not turned on for this Crossmint project (the virtualAccounts add-on).";
  }
  if (code.endsWith(".not-eligible")) {
    return `Not eligible: ${error.message}`;
  }
  return error.message;
}
