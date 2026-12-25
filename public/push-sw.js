self.addEventListener("push", (event) => {
  let data = { title: "SSVM ଶଙ୍ଖୁଳା", body: "ନୂଆ ସୂଚନା ଆସିଛି।", url: "/portal" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Payload ନଥିଲେ କିମ୍ବା JSON ନହେଲେ ଡିଫଲ୍ଟ ଟେକ୍ସଟ୍ ଦେଖାଇବ
  }
  const safeUrl =
    typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/portal";

  event.waitUntil(
    self.registration.showNotification(data.title || "SSVM ଶଙ୍ଖୁଳା", {
      body: data.body || "ନୂଆ ସୂଚନା ଆସିଛି।",
      icon: "/__l5e/assets-v1/a46f922d-1410-4f33-8556-1f1efc15d73a/school-icon-192.png",
      badge: "/favicon.png",
      data: { url: safeUrl },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data && event.notification.data.url;
  const target = typeof raw === "string" && raw.startsWith("/") ? raw : "/portal";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(target);
          return client.focus();
        }
      }
      return clients.openWindow(target);
    }),
  );
});
