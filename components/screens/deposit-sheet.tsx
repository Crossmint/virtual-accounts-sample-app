"use client";

import { cn } from "@/lib/utils";

/** the sheet's duration-300 slide plus a buffer, keep in sync */
export const SHEET_TRANSITION_MS = 320;

/** Full page over Home that slides in like a drawer. Not a vaul drawer,
 *  because the method and currency drawers must open on top of it. */
export function DepositSheet({
  open,
  ariaLabel,
  children,
}: {
  open: boolean;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div
      // clip: focus can scroll an overflow-hidden box, see DeviceFrame
      className="absolute inset-0 z-30 overflow-clip"
      inert={!open || undefined}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={cn(
          "absolute inset-0 flex flex-col bg-background transition-transform duration-300 ease-out motion-reduce:transition-none",
          open ? "translate-y-0" : "translate-y-full",
        )}
      >
        {children}
      </div>
    </div>
  );
}
