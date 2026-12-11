import Image from "next/image";
import { DeviceFrame } from "@/components/common/device-frame";
import { SiteHeader } from "@/components/common/site-header";
import { PhoneApp } from "@/components/screens/phone-app";

export default function Home() {
  return (
    <main className="relative mx-auto flex min-h-0 w-full flex-1 flex-col items-center justify-center md:max-w-7xl md:p-6">
      <div className="fixed top-6 left-6 z-10 hidden md:flex">
        <SiteHeader />
      </div>

      <DeviceFrame className="flex-1 md:flex-none">
        <PhoneApp />
      </DeviceFrame>

      <Image
        src="/powered-by-crossmint.svg"
        alt="Powered by Crossmint"
        width={209}
        height={19}
        className="fixed right-3 bottom-6 hidden h-auto w-[180px] md:block 2xl:absolute 2xl:right-auto 2xl:left-1/2 2xl:w-[230px] 2xl:-translate-x-1/2"
      />
    </main>
  );
}
