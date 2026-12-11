"use client";

import {
  CrossmintAuthProvider,
  CrossmintProvider,
  CrossmintWalletProvider,
} from "@crossmint/client-sdk-react-ui";

import { TooltipProvider } from "@/components/ui/tooltip";
import { CROSSMINT_CLIENT_API_KEY, WALLET_CHAIN } from "@/lib/crossmint";

export function Providers({ children }: { children: React.ReactNode }) {
  if (!CROSSMINT_CLIENT_API_KEY) {
    throw new Error(
      "NEXT_PUBLIC_CROSSMINT_CLIENT_API_KEY is not set. See .env.template.",
    );
  }
  // Crossmint Auth signs the user in with an email code. At login the wallet
  // provider creates the user's wallet, or loads it if it exists.
  return (
    <CrossmintProvider apiKey={CROSSMINT_CLIENT_API_KEY}>
      <CrossmintAuthProvider
        loginMethods={["email"]}
        authModalTitle="Log in with your email"
      >
        <CrossmintWalletProvider
          createOnLogin={{
            chain: WALLET_CHAIN,
            recoveryMethods: [{ type: "email" }],
          }}
          showPasskeyHelpers={false}
        >
          <TooltipProvider>{children}</TooltipProvider>
        </CrossmintWalletProvider>
      </CrossmintAuthProvider>
    </CrossmintProvider>
  );
}
