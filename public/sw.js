self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.url.includes("/api/upload") || event.request.url.includes("r2.cloudflarestorage.com")) return;

  // Page navigations always hit the network so installed PWAs pick up new
  // deployments instead of rendering a stale cached build.
  const isNavigation = event.request.mode === "navigate";
  event.respondWith(
    fetch(event.request, isNavigation ? { cache: "no-store" } : undefined).catch(() => new Response("Offline"))
  );
});
