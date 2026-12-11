"use client";

import { ChevronRight, ExternalLink, HelpCircle, X } from "lucide-react";
import { Drawer as DrawerPrimitive } from "vaul";

import type { ActivityItem } from "@/hooks/use-activity";
import {
  Drawer,
  DrawerClose,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
} from "@/components/ui/drawer";

function fmtAmount(amount: string): string {
  return Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function truncate(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}

function pretty(s: string): string {
  return s
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

// separator uses the device-frame color
function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-device-frame py-3.5 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

/** Transaction detail sheet, opened from an activity row. */
export function TransactionDrawer({
  open,
  onOpenChange,
  container,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  container: HTMLElement | null;
  item: ActivityItem | null;
}) {
  const incoming = item?.type === "wallets.transfer.in";
  const failed = item?.status === "failed";
  const symbol = (item?.token.symbol ?? "USDC").toUpperCase();
  const title = !item
    ? "Transaction"
    : failed
      ? "Transfer failed"
      : incoming
        ? "Deposit"
        : "Sent";
  const txId = item?.transferId ?? item?.onChain?.txId;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerPortal container={container}>
        <DrawerOverlay className="absolute" />
        <DrawerPrimitive.Content className="absolute inset-x-0 bottom-0 z-50 flex h-[92%] flex-col overflow-hidden rounded-t-[2rem] bg-device-frame text-popover-foreground outline-none">
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
            <div className="rounded-[2rem] bg-popover px-6 pt-5 pb-4">
              <div className="relative flex items-center justify-center">
                <DrawerClose className="absolute left-0 flex size-9 items-center justify-center rounded-full bg-muted">
                  <X className="size-4.5" />
                  <span className="sr-only">Close</span>
                </DrawerClose>
                <DrawerTitle className="text-base font-semibold">
                  {title}
                </DrawerTitle>
              </div>

              {item && (
                <>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight">
                      {incoming ? "+" : "-"}
                      {fmtAmount(item.token.amount)}
                    </span>
                    <span className="text-lg font-semibold text-muted-foreground">
                      {symbol}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDateTime(item.completedAt)}
                  </p>

                  <div className="mt-3">
                    <Row label="From">
                      {incoming ? truncate(item.sender.address) : "Your wallet"}
                    </Row>
                    <Row label="To">
                      {incoming
                        ? "Your wallet"
                        : truncate(item.recipient.address)}
                    </Row>
                  </div>
                </>
              )}
            </div>

            {item && (
              <>
                <div className="rounded-[2rem] bg-popover px-6 py-4">
                  <h3 className="pb-1 text-base font-semibold">
                    Payment details
                  </h3>
                  <Row label="Amount">
                    {fmtAmount(item.token.amount)} {symbol}
                  </Row>
                  <Row label="Network">{pretty(item.token.chain)}</Row>
                  {txId && <Row label="Transaction ID">{truncate(txId)}</Row>}
                </div>

                {/* flex-1 runs the white background to the bottom */}
                <div className="flex-1 rounded-t-[2rem] bg-popover px-6 py-4">
                  <h3 className="pb-2 text-base font-semibold">Help</h3>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 border-b border-device-frame py-3.5 text-left last:border-0"
                  >
                    <HelpCircle className="size-5 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-sm font-medium">
                      Need help with this transaction?
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </button>
                  {item.onChain?.explorerLink && (
                    <a
                      href={item.onChain.explorerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 border-b border-device-frame py-3.5 last:border-0"
                    >
                      <ExternalLink className="size-5 shrink-0 text-muted-foreground" />
                      <span className="flex-1 text-sm font-medium">
                        View on block explorer
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </DrawerPrimitive.Content>
      </DrawerPortal>
    </Drawer>
  );
}
