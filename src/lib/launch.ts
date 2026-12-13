/**
 * Coming-soon mode until launch (omp-api GET /site/launch). Shared by the middleware and the page.
 * If the API can't be reached, the built-in launch time applies: coming soon until 15 January 2027.
 */
export type LaunchStatus = {
  comingSoon: boolean;
  launchAt: string;
  autoLive: boolean;
  headline: string;
  message: string;
  previewKeyHash: string | null;
};

export const LAUNCH_FALLBACK: LaunchStatus = {
  comingSoon: true,
  launchAt: "2027-01-15T00:00:00+05:30",
  autoLive: true,
  headline: "We're getting the presses ready",
  message: "Premium & professional printing for individuals, businesses and corporate teams across India.",
  previewKeyHash: null,
};

export const PREVIEW_COOKIE = "omp_preview";

/** Is the site open to everyone now? */
export function isLive(s: Pick<LaunchStatus, "comingSoon" | "launchAt" | "autoLive">, now = Date.now()) {
  return !s.comingSoon || (s.autoLive && now >= Date.parse(s.launchAt));
}

function parse(value: unknown): LaunchStatus | null {
  const v = value as Partial<LaunchStatus> | null;
  if (!v || typeof v.comingSoon !== "boolean" || typeof v.launchAt !== "string" || Number.isNaN(Date.parse(v.launchAt)))
    return null;
  return {
    comingSoon: v.comingSoon,
    launchAt: v.launchAt,
    autoLive: v.autoLive !== false,
    headline: typeof v.headline === "string" && v.headline ? v.headline : LAUNCH_FALLBACK.headline,
    message: typeof v.message === "string" ? v.message : LAUNCH_FALLBACK.message,
    previewKeyHash: typeof v.previewKeyHash === "string" ? v.previewKeyHash : null,
  };
}

/** Reads the launch status from the API; null when there is no API to ask (local design work). */
export async function fetchLaunch(apiUrl: string | null, init?: RequestInit): Promise<LaunchStatus | null> {
  if (!apiUrl) return null;
  try {
    const res = await fetch(`${apiUrl}/api/v1/site/launch`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(3000),
      ...init,
    });
    if (res.ok) return parse(await res.json()) ?? LAUNCH_FALLBACK;
  } catch {
    // fall through
  }
  return LAUNCH_FALLBACK;
}

export async function sha256Hex(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
