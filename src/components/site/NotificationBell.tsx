import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { useSession } from "@/lib/session";
import { getMyNotifications, markNotificationsRead } from "@/lib/notifications.functions";
import { Button } from "@/components/ui/button";

export function NotificationBell() {
  const { token, me } = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const { data: items = [] } = useQuery({
    queryKey: ["my-notifications", token],
    enabled: Boolean(token && me && me.role !== "admin"),
    queryFn: () => getMyNotifications({ data: { token: token! } }),
    refetchInterval: 60_000,
  });

  if (!token || !me || me.role === "admin") return null;
  const unread = items.filter((n) => !n.read_at).length;

  const markAll = async () => {
    await markNotificationsRead({ data: { token } });
    await qc.invalidateQueries({ queryKey: ["my-notifications", token] });
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative h-9 w-9 rounded-full hover:bg-royal-foreground/10"
      >
        <Bell className="h-4 w-4 text-gold" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-lg">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <span className="text-sm font-semibold">ସୂଚନା (Notifications)</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAll()}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> ସବୁ ପଢ଼ିଲି
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto divide-y">
            {items.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">କୌଣସି ନୂଆ ସୂଚନା ନାହିଁ।</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (n.target_path) void navigate({ to: n.target_path });
                  }}
                  className={`block w-full px-3 py-2.5 text-left text-xs transition hover:bg-muted/60 ${!n.read_at ? "bg-primary/5" : ""}`}
                >
                  <div className="font-semibold text-foreground">{n.title}</div>
                  {n.body && <p className="mt-0.5 text-muted-foreground">{n.body}</p>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
