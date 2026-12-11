import { X } from "lucide-react";

import { ActivityList } from "@/components/common/activity-list";
import type { ActivityItem } from "@/hooks/use-activity";

// "View all" destination, the unbounded activity feed
export function ActivityScreen({
  activity,
  activityLoading,
  onSelectActivity,
  onClose,
}: {
  activity: ActivityItem[];
  activityLoading?: boolean;
  onSelectActivity: (item: ActivityItem) => void;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 scrollbar-none flex-col overflow-y-auto">
      <div className="px-6 pt-6">
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex size-9 items-center justify-center rounded-full bg-muted"
        >
          <X className="size-4.5" />
        </button>
        <h1 className="mt-4 text-[28px] font-medium tracking-[-0.02em]">
          Activity
        </h1>
      </div>

      <div className="mt-2 px-6 pb-8">
        <ActivityList
          activity={activity}
          activityLoading={activityLoading}
          onSelectActivity={onSelectActivity}
        />
      </div>
    </div>
  );
}
