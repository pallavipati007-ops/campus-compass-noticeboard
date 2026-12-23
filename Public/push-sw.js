self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "SSVM ଶଙ୍ଖୁଳା";
  const options = {
    body: data.body || "ନୂଆ ସୂଚନା ଆସିଛି।",
    icon: "/favicon.png",
    badge: "/favicon.png",
    data: { url: data.url || "/portal" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil(clients.openWindow(target));
});
