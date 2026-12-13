import type { Metadata } from "next";
import { ComingSoon } from "@/components/launch/ComingSoon";
import { API_URL } from "@/lib/api";
import { getSiteChrome } from "@/lib/chrome";
import { LAUNCH_FALLBACK, fetchLaunch } from "@/lib/launch";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Opening soon",
  description: "Order My Print opens soon: custom printing online in India.",
};

/** SF-LAUNCH-01 · Coming soon, shown on every page until launch (see src/middleware.ts). */
export default async function ComingSoonPage() {
  const [status, chrome] = await Promise.all([fetchLaunch(API_URL, { cache: "no-store" }), getSiteChrome()]);
  const s = status ?? LAUNCH_FALLBACK;
  return (
    <ComingSoon
      launchAt={s.launchAt}
      autoLive={s.autoLive}
      headline={s.headline}
      message={s.message}
      contact={chrome.contact}
    />
  );
}
