import { createFileRoute } from "@tanstack/react-router";
import { db, todayKolkata } from "@/lib/core.server";
import { runMonthlyFeeReminders } from "@/lib/notifications.functions";

export const Route = createFileRoute("/api/public/fee-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["CRON_SECRET"]?.trim();
        const auth = request.headers.get("authorization") ?? "";
        if (!expected || auth !== `Bearer ${expected}`) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const url = new URL(request.url);
        const force = url.searchParams.get("force") === "1";

        const { data: rule } = await db()
          .from("fee_rules")
          .select("reminder_day, reminders_enabled")
          .eq("id", 1)
          .maybeSingle();

        const enabled = Boolean(rule?.reminders_enabled ?? true);
        const reminderDay = Number(rule?.reminder_day ?? 28);
        const todayDay = Number(todayKolkata().split("-")[2]);

        if (!force && (!enabled || todayDay !== reminderDay)) {
          return Response.json({ skipped: true, todayDay, reminderDay, enabled });
        }

        const result = await runMonthlyFeeReminders();
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
