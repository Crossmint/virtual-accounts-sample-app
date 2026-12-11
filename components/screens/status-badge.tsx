import { cn } from "@/lib/utils";
import type { VirtualAccountStatus } from "@/lib/virtual-account";

const LABEL: Record<VirtualAccountStatus, string> = {
  pending: "Opening",
  active: "Active",
  suspended: "Suspended",
  failed: "Failed",
  closed: "Closed",
};

export function StatusBadge({ status }: { status: VirtualAccountStatus }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-semibold",
        status === "active" && "bg-success text-success-foreground",
        status === "pending" && "bg-muted text-muted-foreground",
        (status === "suspended" ||
          status === "failed" ||
          status === "closed") &&
          "bg-destructive text-destructive-foreground",
      )}
    >
      {LABEL[status]}
    </span>
  );
}
