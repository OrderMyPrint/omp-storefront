/*
 * Order My Print service worker (docs/approvals/install-app-approval.md).
 * Nothing is cached: prices and the cart always come live from the server.
 * It exists so browsers allow installing the site; when a page can't be
 * reached at all it shows a short "you're offline" note instead of an error.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const OFFLINE = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Order My Print</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;color:#102848;background:#fff;text-align:center;padding:24px}button{margin-top:16px;min-height:44px;padding:0 20px;border:1px solid #102848;border-radius:8px;background:#fff;color:#102848;font:600 14px system-ui}</style></head><body><div><h1 style="font-size:20px">You're offline</h1><p>Connect to the internet to see live prices and your cart.</p><button onclick="location.reload()">Try again</button></div></body></html>`;

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return; // everything else goes to the network untouched
  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } }),
    ),
  );
});
