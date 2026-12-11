import { get } from "@/lib/crossmint";

// The fields of a virtual account that the app shows. Shared by the server
// actions and the client, so no server-only imports here.
// API reference: POST and GET /2026-09-16/virtual-accounts

export type VirtualAccountStatus =
  "pending" | "active" | "suspended" | "failed" | "closed";

export type BankAccount = {
  iban: string;
  bic: string | null;
  accountHolderName: string;
  institutionName: string;
  institutionAddress: string | null;
  currency: string;
  country: string;
  rails: string[];
};

export type VirtualAccount = {
  virtualAccountId: string;
  status: VirtualAccountStatus;
  statusReason: string | null;
  walletAddress: string;
  tokenLocator: string;
  /** null while the provider has no bank details for the account */
  bankAccount: BankAccount | null;
  createdAt: string;
};

const STATUSES: readonly VirtualAccountStatus[] = [
  "pending",
  "active",
  "suspended",
  "failed",
  "closed",
];

function str(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toBankAccount(value: unknown): BankAccount | null {
  const iban = str(get(value, "iban"));
  if (!iban) return null;
  const rails = get(get(value, "rails"), "supported");
  return {
    iban,
    bic: str(get(value, "bic")),
    accountHolderName: str(get(get(value, "accountHolder"), "name")) ?? "",
    institutionName: str(get(value, "institutionName")) ?? "",
    institutionAddress: str(get(value, "institutionAddress")),
    currency: str(get(value, "currency")) ?? "",
    country: str(get(value, "country")) ?? "",
    rails: Array.isArray(rails)
      ? rails.filter((r) => typeof r === "string")
      : [],
  };
}

/** Reads an API response body into a VirtualAccount, or null if it is not one. */
export function toVirtualAccount(body: unknown): VirtualAccount | null {
  const virtualAccountId = str(get(body, "virtualAccountId"));
  const status = str(get(body, "status"));
  if (!virtualAccountId || !status) return null;
  return {
    virtualAccountId,
    status: STATUSES.includes(status as VirtualAccountStatus)
      ? (status as VirtualAccountStatus)
      : "pending",
    statusReason: str(get(body, "statusReason")),
    walletAddress: str(get(get(body, "destination"), "walletAddress")) ?? "",
    tokenLocator: str(get(get(body, "destination"), "tokenLocator")) ?? "",
    bankAccount: toBankAccount(
      get(get(body, "depositInstructions"), "bankAccount"),
    ),
    createdAt: str(get(body, "createdAt")) ?? "",
  };
}

/** "ES9121000418450200051332" -> "ES91 2100 0418 4502 0005 1332" */
export function formatIban(iban: string): string {
  return iban.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ");
}

export const STATUS_REASON_TEXT: Record<string, string> = {
  "compliance-suspended": "Suspended after a compliance review.",
  "wallet-not-allowed": "The destination wallet is not allowed.",
  "provider-suspended": "The bank suspended the account.",
  "provider-rejected": "The bank rejected the account.",
  "provider-timeout": "The bank did not open the account in time.",
  "client-closed": "The account was closed.",
  "provider-closed": "The bank closed the account.",
};
