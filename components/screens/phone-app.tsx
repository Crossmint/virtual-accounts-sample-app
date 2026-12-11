"use client";

import { useEffect, useRef, useState } from "react";
import { useCrossmintAuth, useWallet } from "@crossmint/client-sdk-react-ui";
import { BatteryFull, Signal, Wifi } from "lucide-react";

import { cn } from "@/lib/utils";
import { Clock } from "@/components/common/clock";
import { useActivity, type ActivityItem } from "@/hooks/use-activity";
import { useBalance } from "@/hooks/use-balance";
import { useVirtualAccount } from "@/hooks/use-virtual-account";
import { AccountScreen } from "./account-screen";
import { ActivityScreen } from "./activity-screen";
import { BankTransferScreen } from "./bank-transfer-screen";
import { DepositSheet } from "./deposit-sheet";
import { HomeScreen } from "./home-screen";
import { LoginScreen } from "./login-screen";
import { TransactionDrawer } from "./transaction-drawer";
import { TAB_ORDER, TabBar, type Tab } from "./tab-bar";

export function PhoneApp() {
  const { login, logout, jwt, user, status } = useCrossmintAuth();
  const loggedIn = status === "logged-in";
  const email = user?.email?.toLowerCase();

  const [tab, setTab] = useState<Tab>("home");
  // null means the last view change was not a tab change
  const [slideDir, setSlideDir] = useState<"left" | "right" | null>(null);
  const [depositOpen, setDepositOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(
    null,
  );
  // drawers portal into the phone screen so they stay inside the frame
  const [screenEl, setScreenEl] = useState<HTMLDivElement | null>(null);

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    setSlideDir(
      TAB_ORDER.indexOf(next) > TAB_ORDER.indexOf(tab) ? "right" : "left",
    );
    setTab(next);
  };

  // CrossmintWalletProvider creates or loads the wallet at login
  const { wallet, status: walletStatus } = useWallet();
  const balance = useBalance();
  const activity = useActivity(loggedIn);
  const virtualAccount = useVirtualAccount(
    loggedIn ? jwt : undefined,
    loggedIn ? email : undefined,
  );
  const account =
    virtualAccount.state.phase === "ready"
      ? virtualAccount.state.account
      : null;
  const setupBusy = virtualAccount.state.phase === "setting-up";

  // Escape closes the front-most full-screen sheet. The vaul drawer closes
  // itself first (flushSync) and calls preventDefault, so skip those events.
  const onEscape = () => {
    if (selectedActivity !== null) return;
    if (activityOpen) setActivityOpen(false);
    else if (depositOpen && !setupBusy) setDepositOpen(false);
  };
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onEscapeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      ref={setScreenEl}
      className="relative flex h-full flex-col bg-background"
    >
      {/* mock status bar, desktop only */}
      <div className="hidden items-center justify-between px-8 pt-5 text-foreground md:flex">
        <Clock />
        <div className="flex items-center gap-1.5">
          <Signal className="size-[18px] fill-current" strokeWidth={1.5} />
          <Wifi className="size-[18px]" strokeWidth={2.5} />
          <BatteryFull className="size-6 fill-current" strokeWidth={1.5} />
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* keyed per view so each arrival re-runs its enter animation */}
        <div
          key={`tab-${tab}-${loggedIn}`}
          className={cn(
            "flex min-h-0 flex-1 animate-in flex-col duration-200 ease-out fade-in",
            slideDir === "right"
              ? "slide-in-from-right-8"
              : slideDir === "left"
                ? "slide-in-from-left-8"
                : tab === "account"
                  ? "duration-300"
                  : "zoom-in-95",
          )}
        >
          {!loggedIn ? (
            <LoginScreen
              busy={status === "initializing" || status === "in-progress"}
              onLogin={() => login()}
            />
          ) : tab === "home" ? (
            <HomeScreen
              balance={balance}
              onAddMoney={() => setDepositOpen(true)}
              virtualAccount={account}
              activity={activity.items}
              activityLoading={activity.loading}
              onSelectActivity={setSelectedActivity}
              onViewAllActivity={() => setActivityOpen(true)}
            />
          ) : (
            <AccountScreen
              email={email}
              walletAddress={wallet?.address}
              virtualAccount={account}
              onLogout={() => {
                setDepositOpen(false);
                setActivityOpen(false);
                setTab("home");
                void logout();
              }}
            />
          )}
        </div>

        {loggedIn && <TabBar active={tab} onChange={changeTab} />}

        {loggedIn && (
          <DepositSheet open={depositOpen} ariaLabel="Add money">
            <BankTransferScreen
              state={virtualAccount.state}
              deposits={virtualAccount.deposits}
              walletReady={walletStatus === "loaded"}
              onStart={() => void virtualAccount.start()}
              onClose={() => setDepositOpen(false)}
            />
          </DepositSheet>
        )}

        {loggedIn && (
          <DepositSheet open={activityOpen} ariaLabel="Activity">
            <ActivityScreen
              activity={activity.items}
              activityLoading={activity.loading}
              onSelectActivity={setSelectedActivity}
              onClose={() => setActivityOpen(false)}
            />
          </DepositSheet>
        )}
      </div>

      <TransactionDrawer
        open={selectedActivity !== null}
        onOpenChange={(next) => {
          if (!next) setSelectedActivity(null);
        }}
        container={screenEl}
        item={selectedActivity}
      />
    </div>
  );
}
