import { Mail } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LoginScreen({
  busy,
  onLogin,
}: {
  busy: boolean;
  onLogin: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-6 pb-28">
      <div className="pt-10">
        <h1 className="text-[28px] leading-[1.2] font-medium tracking-[-0.02em]">
          Log in
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          Log in to get a personal IBAN. Euros you send to it arrive in your
          wallet as stablecoins.
        </p>
      </div>
      <Button
        variant="secondary"
        size="lg"
        className="mt-6 h-14 w-full rounded-2xl text-base font-semibold"
        disabled={busy}
        onClick={onLogin}
      >
        <Mail data-icon="inline-start" />
        {busy ? "Loading…" : "Continue with email"}
      </Button>
    </div>
  );
}
