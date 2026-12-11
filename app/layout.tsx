import type { Metadata } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { InlineScript } from "@/components/common/inline-script";
import { Providers } from "./providers";

// display font for the balance figure only, body text uses the system stack
const monaSans = Mona_Sans({ subsets: ["latin"], variable: "--font-display" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Crossmint EUR Virtual Accounts Demo",
  description:
    "Get a personal IBAN and receive SEPA transfers as stablecoins in your wallet",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // the inline script sets --device-scale on <html> before hydration
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        monaSans.variable,
      )}
    >
      <body className="flex h-dvh flex-col overflow-hidden bg-app-canvas">
        {/* formula must match device-frame.tsx */}
        <InlineScript html="(function(){try{var m=window.innerWidth>=1536?96:40;var s=Math.max(0.35,Math.min(1,(window.innerHeight-m)/886));document.documentElement.style.setProperty('--device-scale',String(s));}catch(e){}})();" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
