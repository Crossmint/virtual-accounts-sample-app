// Client-safe module. Never read the server API key here.

export const CROSSMINT_CLIENT_API_KEY =
  process.env.NEXT_PUBLIC_CROSSMINT_CLIENT_API_KEY ?? "";

// The wallet the virtual account delivers to. Staging uses Base Sepolia.
export const WALLET_CHAIN = "base-sepolia" as const;

// What a EUR deposit turns into: `<chain>:<token symbol>`, an onramp token of
// the environment. Mainnet would be "base:usdc" or "base:eurc".
export const DESTINATION_TOKEN = "base-sepolia:usdc";
export const DESTINATION_SYMBOL = "USDC";

// Reads a field from an untyped API body.
export function get(obj: unknown, key: string): unknown {
  return obj && typeof obj === "object"
    ? (obj as Record<string, unknown>)[key]
    : undefined;
}
