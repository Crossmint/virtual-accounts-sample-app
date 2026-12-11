import { LogOut } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/common/copy-button";
import type { VirtualAccount } from "@/lib/virtual-account";
import { StatusBadge } from "./status-badge";

function truncate(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}

export function AccountScreen({
  email,
  walletAddress,
  virtualAccount,
  onLogout,
}: {
  email?: string;
  walletAddress?: string;
  virtualAccount: VirtualAccount | null;
  onLogout: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-6">
      <div className="flex flex-col items-center gap-3 pt-10">
        <Avatar className="size-16 after:border-0">
          <AvatarFallback className="text-2xl font-semibold text-primary">
            {email ? email[0].toUpperCase() : "?"}
          </AvatarFallback>
        </Avatar>
        <p className="text-sm font-medium">{email ?? "—"}</p>
      </div>

      <div className="mt-8 rounded-2xl border border-border px-4">
        <div className="flex items-center justify-between border-b border-border py-3.5">
          <span className="text-sm text-muted-foreground">Wallet</span>
          <span className="flex items-center gap-1 text-sm font-medium">
            {walletAddress ? truncate(walletAddress) : "Creating…"}
            {walletAddress && (
              <CopyButton value={walletAddress} label="Copy wallet address" />
            )}
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-border py-3.5">
          <span className="text-sm text-muted-foreground">Network</span>
          <span className="text-sm font-medium">Base Sepolia</span>
        </div>
        <div className="flex items-center justify-between py-3.5">
          <span className="text-sm text-muted-foreground">EUR account</span>
          {virtualAccount ? (
            <StatusBadge status={virtualAccount.status} />
          ) : (
            <span className="text-sm font-medium">Not opened</span>
          )}
        </div>
      </div>

      <Button
        variant="secondary"
        size="lg"
        className="mt-6 h-14 w-full rounded-2xl text-base font-semibold"
        onClick={onLogout}
      >
        <LogOut data-icon="inline-start" />
        Log out
      </Button>
    </div>
  );
}
