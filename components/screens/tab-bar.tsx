import { CircleUserRound, House } from "lucide-react";

import { cn } from "@/lib/utils";

export const TAB_ORDER = ["home", "account"] as const;
export type Tab = (typeof TAB_ORDER)[number];

const tabs = [
  { id: "home", icon: House, label: "Home" },
  { id: "account", icon: CircleUserRound, label: "Account" },
] as const;

export function TabBar({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center px-5 pt-3 pb-6">
      <div className="flex items-center gap-2 rounded-full bg-card/70 px-2 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5 backdrop-blur-lg">
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={cn(
                "flex w-[100px] flex-col items-center gap-0.5 rounded-[40px] py-2 transition-colors duration-200",
                isActive ? "bg-muted" : "text-muted-foreground/50",
              )}
            >
              <Icon className="size-6" />
              <span className="text-xs font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
