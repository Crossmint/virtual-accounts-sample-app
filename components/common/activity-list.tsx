import Image from "next/image";
import { ArrowUpRight, Ban } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/hooks/use-activity";

function fmtAmount(amount: string): string {
  return Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const secs = Math.round((Date.now() - then) / 1000);
  if (secs < 60) return "Just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ActivityList({
  activity,
  activityLoading,
  onSelectActivity,
  limit,
}: {
  activity: ActivityItem[];
  // skeleton, not empty, until the first fetch lands
  activityLoading?: boolean;
  onSelectActivity: (item: ActivityItem) => void;
  // omit for the full list
  limit?: number;
}) {
  if (activity.length === 0) {
    if (activityLoading) {
      return (
        <ul className="mt-6 flex flex-col gap-7">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-4">
              <div className="size-10 shrink-0 animate-pulse rounded-full bg-muted" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                <div className="h-3 w-16 animate-pulse rounded bg-muted" />
              </div>
              <div className="h-3.5 w-14 animate-pulse rounded bg-muted" />
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p className="mt-6 text-sm text-muted-foreground">No activity yet</p>
    );
  }

  const shown = limit !== undefined ? activity.slice(0, limit) : activity;

  return (
    <ul className="mt-6 flex flex-col gap-6">
      {shown.map((item, i) => {
        const incoming = item.type === "wallets.transfer.in";
        const failed = item.status === "failed";
        const Icon = failed ? Ban : ArrowUpRight;
        const symbol = (item.token.symbol ?? "USDC").toUpperCase();
        const title = failed
          ? "Transfer failed"
          : incoming
            ? `Deposit to ${symbol} account`
            : "Sent";
        return (
          <li key={item.transferId ?? item.onChain?.txId ?? i}>
            <button
              type="button"
              onClick={() => onSelectActivity(item)}
              className="flex w-full items-center gap-4 text-left"
            >
              {incoming && !failed ? (
                <Image
                  src={`/icons/tokens/${symbol.toLowerCase()}.svg`}
                  alt=""
                  width={40}
                  height={40}
                  className="size-10 shrink-0 rounded-full"
                />
              ) : (
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full bg-muted",
                    failed && "text-destructive",
                  )}
                >
                  <Icon className="size-6" />
                </div>
              )}
              <div className="flex flex-1 flex-col text-sm leading-normal tracking-tight">
                <span className="font-medium">{title}</span>
                <span className="text-muted-foreground">
                  {timeAgo(item.completedAt)}
                </span>
              </div>
              <div className="flex flex-col items-end text-sm leading-normal tracking-tight">
                <span
                  className={cn(
                    "font-medium",
                    failed && "text-destructive line-through",
                  )}
                >
                  {incoming ? "+" : "-"}
                  {fmtAmount(item.token.amount)}
                </span>
                <span className="text-muted-foreground">{symbol}</span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
