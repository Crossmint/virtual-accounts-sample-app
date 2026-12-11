"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  Circle,
  Info,
  Landmark,
  Loader2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CopyButton } from "@/components/common/copy-button";
import { timeAgo } from "@/components/common/activity-list";
import { cn } from "@/lib/utils";
import { DESTINATION_SYMBOL } from "@/lib/crossmint";
import {
  STATUS_REASON_TEXT,
  formatIban,
  type VirtualAccount,
} from "@/lib/virtual-account";
import type { BankDeposit } from "@/app/actions/virtual-account";
import type {
  SetupStep,
  VirtualAccountState,
} from "@/hooks/use-virtual-account";
import { StatusBadge } from "./status-badge";

const TERMS_URL = "https://www.crossmint.com/legal/terms-of-service";
const PRIVACY_URL = "https://www.crossmint.com/legal/privacy-policy";

const STEPS: { key: SetupStep; label: string }[] = [
  { key: "terms", label: "Accept terms" },
  { key: "identity", label: "Verify identity" },
  { key: "opening", label: "Open EUR account" },
];

/** "Add money" sheet: opens the EUR virtual account, then shows its IBAN. */
export function BankTransferScreen({
  state,
  deposits,
  walletReady,
  onStart,
  onClose,
}: {
  state: VirtualAccountState;
  deposits: BankDeposit[];
  /** the account delivers to the wallet, so setup waits for it */
  walletReady: boolean;
  onStart: () => void;
  onClose: () => void;
}) {
  const busy = state.phase === "setting-up";

  return (
    <div className="flex min-h-0 flex-1 scrollbar-none flex-col overflow-y-auto">
      <div className="px-6 pt-6">
        <button
          onClick={onClose}
          aria-label="Close"
          disabled={busy}
          className="flex size-9 items-center justify-center rounded-full bg-muted disabled:opacity-50"
        >
          <X className="size-4.5" />
        </button>
        <h1 className="mt-4 text-[28px] leading-[1.2] font-medium tracking-[-0.02em]">
          Add money
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          By bank transfer, in euros
        </p>
      </div>

      <div className="flex flex-1 flex-col px-6 pt-6 pb-8">
        {state.phase === "loading" ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : state.phase === "ready" ? (
          <AccountDetails account={state.account} deposits={deposits} />
        ) : (
          <Setup state={state} walletReady={walletReady} onStart={onStart} />
        )}
      </div>
    </div>
  );
}

function Setup({
  state,
  walletReady,
  onStart,
}: {
  state: Exclude<
    VirtualAccountState,
    { phase: "loading" } | { phase: "ready" }
  >;
  walletReady: boolean;
  onStart: () => void;
}) {
  const [accepted, setAccepted] = useState(false);
  const busy = state.phase === "setting-up";
  const currentStep =
    state.phase === "setting-up"
      ? state.step
      : state.phase === "error"
        ? state.step
        : null;
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col items-center gap-3 rounded-[2rem] bg-device-frame px-6 py-8 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-background">
          <Landmark className="size-7 text-primary" />
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          Get your own IBAN
        </h2>
        <p className="text-sm text-muted-foreground">
          Send euros to it by SEPA transfer from any bank. They arrive in your
          wallet as {DESTINATION_SYMBOL}.
        </p>
      </div>

      {state.phase !== "none" && (
        <ol className="mt-6 flex flex-col gap-4">
          {STEPS.map((step, i) => {
            const done = currentIndex > i;
            const active = currentIndex === i;
            const failed = active && state.phase === "error";
            return (
              <li key={step.key} className="flex items-center gap-3">
                {done ? (
                  <Check className="size-5 text-success" />
                ) : failed ? (
                  <AlertCircle className="size-5 text-destructive" />
                ) : active ? (
                  <Loader2 className="size-5 animate-spin text-primary" />
                ) : (
                  <Circle className="size-5 text-muted-foreground/40" />
                )}
                <span
                  className={cn(
                    "text-sm font-medium",
                    !done && !active && "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {state.phase === "error" && (
        <p className="mt-4 rounded-2xl bg-muted px-4 py-3 text-sm text-destructive">
          {state.message}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-4 pt-8">
        {state.phase === "none" && (
          <>
            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                checked={accepted}
                onCheckedChange={(checked) => setAccepted(checked === true)}
                className="mt-0.5 rounded-[3px]"
              />
              <span className="text-sm text-muted-foreground">
                I accept the Crossmint{" "}
                <a
                  href={TERMS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary"
                >
                  Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href={PRIVACY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            <p className="flex gap-2 text-xs text-muted-foreground">
              <Info className="mt-px size-3.5 shrink-0" />
              Demo only: identity verification uses a test identity (Ana García,
              Madrid) and placeholder ID images. Use real, verified KYC data in
              production.
            </p>
          </>
        )}
        <Button
          size="lg"
          className="h-14 w-full rounded-2xl text-base font-semibold"
          disabled={
            busy || !walletReady || (state.phase === "none" && !accepted)
          }
          onClick={onStart}
        >
          {busy
            ? "Setting up…"
            : !walletReady
              ? "Preparing your wallet…"
              : state.phase === "error"
                ? "Try again"
                : "Get your IBAN"}
        </Button>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  copyValue,
}: {
  label: string;
  value: string;
  copyValue?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-device-frame py-3 last:border-0">
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-sm font-medium break-words">{value}</span>
      </div>
      {copyValue && <CopyButton value={copyValue} label={`Copy ${label}`} />}
    </div>
  );
}

function railLabel(rail: string): string {
  return rail
    .split("-")
    .map((w) =>
      w === "sepa" ? "SEPA" : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

function AccountDetails({
  account,
  deposits,
}: {
  account: VirtualAccount;
  deposits: BankDeposit[];
}) {
  const bank = account.bankAccount;
  const closed =
    account.status === "suspended" ||
    account.status === "failed" ||
    account.status === "closed";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          Your EUR account
        </h2>
        <StatusBadge status={account.status} />
      </div>

      {account.status === "pending" && (
        <p className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 shrink-0 animate-spin" />
          The bank is opening your account. This can take a few minutes.
        </p>
      )}

      {closed && (
        <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-destructive">
          {(account.statusReason && STATUS_REASON_TEXT[account.statusReason]) ??
            "This account cannot receive deposits."}
        </p>
      )}

      {bank && !closed && (
        <>
          <div className="rounded-[1.5rem] border border-border px-4 py-1">
            <DetailRow
              label="Account holder"
              value={bank.accountHolderName}
              copyValue={bank.accountHolderName}
            />
            <DetailRow
              label="IBAN"
              value={formatIban(bank.iban)}
              copyValue={bank.iban}
            />
            {bank.bic && (
              <DetailRow label="BIC" value={bank.bic} copyValue={bank.bic} />
            )}
            <DetailRow label="Bank" value={bank.institutionName} />
            {bank.institutionAddress && (
              <DetailRow label="Bank address" value={bank.institutionAddress} />
            )}
            {bank.rails.length > 0 && (
              <DetailRow
                label="Transfer types"
                value={bank.rails.map(railLabel).join(", ")}
              />
            )}
          </div>
          <p className="flex gap-2 text-xs text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" />
            Send euros from a bank account in your own name. Each deposit
            arrives in your wallet as {DESTINATION_SYMBOL}.
          </p>
        </>
      )}

      {account.status === "active" && (
        <div className="mt-2">
          <h3 className="text-base font-semibold tracking-tight">
            Bank deposits
          </h3>
          {deposits.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No deposits yet. They show here when the app receives Crossmint
              order webhooks.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-4">
              {deposits.map((d) => (
                <li key={d.orderId} className="flex items-center gap-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Landmark className="size-5 text-primary" />
                  </div>
                  <div className="flex flex-1 flex-col text-sm leading-normal tracking-tight">
                    <span className="font-medium">SEPA deposit</span>
                    <span className="text-muted-foreground">
                      {d.phase === "completed"
                        ? "Delivered"
                        : d.phase === "delivery"
                          ? "Sending to your wallet"
                          : "Received"}{" "}
                      · {timeAgo(d.updatedAt)}
                    </span>
                  </div>
                  {d.amount && (
                    <span className="text-sm font-medium">
                      +{d.amount} {d.currency?.toUpperCase()}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
