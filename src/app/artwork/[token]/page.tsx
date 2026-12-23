import type { Metadata } from "next";
import { ArtworkUpload } from "@/components/artwork/ArtworkUpload";
import { getSiteChrome } from "@/lib/chrome";

/** The address is private to one order, so it is never indexed or sent on to other sites. */
export const metadata: Metadata = {
  title: "Upload your artwork",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** SF-ART-01 · Customer artwork upload, opened from the private link in an email. */
export default async function ArtworkPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, chrome] = await Promise.all([params, getSiteChrome()]);
  return <ArtworkUpload token={token} contact={chrome.contact} />;
}
