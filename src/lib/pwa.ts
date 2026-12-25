export function pwaAllowed(hostname: string, production: boolean, framed: boolean, disabled: boolean) {
  const host = hostname.toLowerCase();
  const platform = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  return (
    production &&
    !framed &&
    !disabled &&
    !(platform && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) &&
    !/^(?:.+\.)?(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host)
  );
}

export async function registerSchoolPwa() {
  if (!("serviceWorker" in navigator)) return null;
  const allowed = pwaAllowed(
    location.hostname,
    import.meta.env.PROD,
    window.self !== window.top,
    new URLSearchParams(location.search).get("sw") === "off",
  );
  const registrations = await navigator.serviceWorker.getRegistrations();

  if (!allowed) {
    await Promise.all(
      registrations
        .filter((r) =>
          [r.active, r.waiting, r.installing].some(
            (w) => w && ["/sw.js", "/push-sw.js"].includes(new URL(w.scriptURL).pathname),
          ),
        )
        .map((r) => r.unregister()),
    );
    return null;
  }

  // Remove old standalone push-sw.js so only unified /sw.js runs
  await Promise.all(
    registrations
      .filter((r) =>
        [r.active, r.waiting, r.installing].some(
          (w) => w && new URL(w.scriptURL).pathname === "/push-sw.js",
        ),
      )
      .map((r) => r.unregister()),
  );

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  // TanStack has no static index.html; seed the current public page for the first offline visit.
  if (["/", "/repository"].includes(location.pathname)) {
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      if (!(await cache.match(location.pathname))) await cache.add(location.pathname);
    } catch {
      /* Offline visit remains possible after a successful navigation. */
    }
  }
  return registration;
}
