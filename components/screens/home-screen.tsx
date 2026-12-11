import Image from "next/image";
import { ArrowUpRight, ChevronRight, Landmark, Plus } from "lucide-react";

import { ActivityList } from "@/components/common/activity-list";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/use-count-up";
import type { ActivityItem } from "@/hooks/use-activity";
import type { VirtualAccount } from "@/lib/virtual-account";
import { StatusBadge } from "./status-badge";

const ACTIVITY_PREVIEW_LIMIT = 7;

export function HomeScreen({
  balance,
  onAddMoney,
  virtualAccount,
  activity,
  activityLoading,
  onSelectActivity,
  onViewAllActivity,
}: {
  /** USDC, undefined shows a skeleton */
  balance: number | undefined;
  onAddMoney: () => void;
  virtualAccount: VirtualAccount | null;
  activity: ActivityItem[];
  // skeleton until the first activity fetch lands
  activityLoading?: boolean;
  onSelectActivity: (item: ActivityItem) => void;
  onViewAllActivity?: () => void;
}) {
  const counted = useCountUp(balance ?? 0);
  const [whole, cents] = counted.toFixed(2).split(".");
  const wholeFormatted = Number(whole).toLocaleString("en-US");
  const iban = virtualAccount?.bankAccount?.iban;

  return (
    // white scroller so the overscroll bounce never shows grey above the cards
    <div className="flex min-h-0 flex-1 scrollbar-none flex-col overflow-y-auto bg-background">
      {/* grouped cards on a grey ground, like the transaction detail sheet */}
      <div className="flex flex-1 flex-col bg-device-frame">
        <div className="rounded-b-[2rem] bg-background pb-8">
          <div className="flex items-center gap-4 px-5 pt-6 md:pt-2">
            <h1 className="flex-1 text-[28px] leading-[1.2] font-medium tracking-[-0.02em]">
              Home
            </h1>
            <div className="flex items-center gap-1 rounded-full bg-muted py-[4.5px] pr-2.5 pl-1.5">
              <Image
                src="/icons/tokens/usdc.svg"
                alt=""
                width={28}
                height={28}
                className="rounded-full"
              />
              <span className="text-[14.68px] font-semibold tracking-[-0.15px] text-foreground/80">
                USDC
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-6 px-5">
            <div className="flex flex-col gap-1.5 pt-2">
              <p className="text-base leading-normal tracking-tight text-muted-foreground">
                Current Balance
              </p>
              {balance === undefined ? (
                <div className="flex animate-pulse items-baseline gap-0.5 font-display text-muted-foreground/30 tabular-nums select-none">
                  <span className="text-[34px] leading-none tracking-tight">
                    $
                  </span>
                  <span className="text-[54px] leading-none font-medium tracking-tight">
                    0.
                  </span>
                  <span className="text-[34px] leading-none font-medium tracking-tight">
                    00
                  </span>
                </div>
              ) : (
                <div
                  data-testid="current-balance"
                  className="flex items-baseline gap-0.5 font-display tabular-nums"
                >
                  <span className="text-[34px] leading-none tracking-tight opacity-50">
                    $
                  </span>
                  <span className="text-[54px] leading-none font-medium tracking-tight">
                    {wholeFormatted}.
                  </span>
                  <span className="text-[34px] leading-none font-medium tracking-tight">
                    {cents}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={onAddMoney}
                className={ACTION_CLASS}
              >
                <ActionContent icon={Plus} label="Add money" primary />
              </button>
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  aria-disabled
                  className={cn(ACTION_CLASS, "cursor-not-allowed")}
                >
                  <ActionContent icon={ArrowUpRight} label="Send" />
                </TooltipTrigger>
                <TooltipContent>Not in this demo</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {virtualAccount && (
          <button
            type="button"
            onClick={onAddMoney}
            className="mt-3 flex items-center gap-4 rounded-[2rem] bg-background px-5 py-5 text-left"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
              <Landmark className="size-5 text-primary" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col text-sm leading-normal tracking-tight">
              <span className="font-medium">EUR account</span>
              <span className="truncate text-muted-foreground">
                {iban
                  ? `IBAN •••• ${iban.slice(-4)}`
                  : "Bank details on the way"}
              </span>
            </div>
            <StatusBadge status={virtualAccount.status} />
            <ChevronRight className="size-4 text-muted-foreground" />
          </button>
        )}

        <div className="mt-3 flex-1 rounded-t-[2rem] bg-background px-5 pt-8 pb-28">
          <div className="flex items-center justify-between">
            <h2 className="text-xl leading-tight font-semibold tracking-tight">
              Activity
            </h2>
            {activity.length > 0 && (
              <button
                type="button"
                onClick={onViewAllActivity}
                className="text-sm font-medium text-primary"
              >
                View all
              </button>
            )}
          </div>
          <ActivityList
            activity={activity}
            activityLoading={activityLoading}
            onSelectActivity={onSelectActivity}
            limit={ACTIVITY_PREVIEW_LIMIT}
          />
        </div>
      </div>
    </div>
  );
}

const ACTION_CLASS = "flex w-[72px] flex-col items-center gap-1";

function ActionContent({
  icon: Icon,
  label,
  primary,
}: {
  icon: typeof Plus;
  label: string;
  primary?: boolean;
}) {
  return (
    <>
      <div
        className={cn(
          "flex size-12 items-center justify-center rounded-full",
          primary ? "bg-primary" : "bg-muted",
        )}
      >
        <Icon
          className={cn(
            "size-7",
            primary ? "text-primary-foreground" : "text-primary",
          )}
          strokeWidth={1.5}
        />
      </div>
      <span className="text-sm font-medium tracking-tight whitespace-nowrap text-muted-foreground">
        {label}
      </span>
    </>
  );
}
