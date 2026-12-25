self.addEventListener("push", (event) => {
  let data = { title: "SSVM ଶଙ୍ଖୁଳା", body: "ନୂଆ ସୂଚନା ଆସିଛି।", url: "/portal" };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        data = { ...data, ...parsed };
      }
    }
  } catch {}
  event.waitUntil(
    self.registration.showNotification(String(data.title || "SSVM ଶଙ୍ଖୁଳା"), {
      body: String(data.body || "ନୂଆ ସୂଚନା ଆସିଛି।"),
      icon: "/favicon.png",
      badge: "/favicon.png",
      data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/portal" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data?.url;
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
