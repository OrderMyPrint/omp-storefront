import type { NextConfig } from "next";

/** Admin origins allowed to frame the visual editor canvas (/editor-preview). */
const adminOrigins = (
  process.env.NEXT_PUBLIC_ADMIN_ORIGINS ??
  "http://localhost:5173,https://admin.ordermyprint.in,https://omp-admin-two.vercel.app"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

/** The API origin; /api/* on this site is passed through to it so the cart cookie is this site's own. */
const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Pictures uploaded in the admin's media library (public Vercel Blob store, D-05).
  images: { remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }] },
  async rewrites() {
    return apiOrigin ? [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }] : [];
  },
  async headers() {
    return [
      {
        // The service worker must always be fresh so updates reach installed apps.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // The address holds the customer's private key: never pass it on, store it or index it.
        source: "/artwork/:token",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/editor-preview",
        headers: [
          { key: "Content-Security-Policy", value: `frame-ancestors ${adminOrigins.join(" ")}` },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
