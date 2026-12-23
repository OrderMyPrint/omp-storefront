import { NextResponse, type NextRequest } from "next/server";
import { type LaunchStatus, PREVIEW_COOKIE, fetchLaunch, isLive, sha256Hex } from "@/lib/launch";

/**
 * Until launch, every page shows the coming-soon page (the address stays the same).
 * Staff open the real site with the preview link from admin Settings → Launch (?preview=…),
 * which sets a cookie on this browser. The visual editor canvas and
 * customers' private artwork upload pages (/artwork/…) are never blocked.
 */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "") || null;
const COMING_SOON = "/coming-soon";

let cached: { at: number; value: LaunchStatus | null } | null = null;

async function launch() {
  if (cached && Date.now() - cached.at < 15_000) return cached.value;
  const value = await fetchLaunch(API_URL, { cache: "no-store" });
  cached = { at: Date.now(), value };
  return value;
}

export async function middleware(request: NextRequest) {
  const status = await launch();
  const { pathname, searchParams } = request.nextUrl;

  // No API configured (local design work): the full site, no gate.
  if (!status) return NextResponse.next();

  // A preview link: remember it on this browser, then drop it from the address.
  const offered = searchParams.get("preview");
  if (offered !== null) {
    const url = request.nextUrl.clone();
    url.searchParams.delete("preview");
    const res = NextResponse.redirect(url);
    if (status.previewKeyHash && (await sha256Hex(offered)) === status.previewKeyHash)
      res.cookies.set(PREVIEW_COOKIE, offered, {
        httpOnly: true,
        secure: request.nextUrl.protocol === "https:",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    return res;
  }

  const live = isLive(status);
  if (pathname === COMING_SOON) return live ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  if (live) return NextResponse.next();

  const cookie = request.cookies.get(PREVIEW_COOKIE)?.value;
  if (cookie && status.previewKeyHash && (await sha256Hex(cookie)) === status.previewKeyHash) {
    const res = NextResponse.next();
    res.headers.set("x-robots-tag", "noindex, nofollow");
    return res;
  }

  const res = NextResponse.rewrite(new URL(COMING_SOON, request.url));
  res.headers.set("cache-control", "no-store");
  return res;
}

export const config = {
  // Pages only: not Next's files, the API pass-through, files with an extension, the editor canvas
  // or a customer's private artwork upload page (it must work before launch too).
  matcher: ["/((?!_next/|api/|editor-preview|artwork/|.*\\.[a-zA-Z0-9]+$).*)"],
};
