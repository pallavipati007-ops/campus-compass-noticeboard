import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const subSchema = z.object({
  token: z.string().min(10),
  subscription: z.object({
    endpoint: z.string().url().max(2000),
    expirationTime: z.number().nullable().optional(),
    keys: z.object({
      p256dh: z.string().min(10).max(500),
      auth: z.string().min(6).max(200),
    }),
  }),
});

export const getVapidPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  return { publicKey: process.env["VAPID_PUBLIC_KEY"]?.trim() ?? "" };
});

export const savePushSubscription = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => subSchema.parse(d))
  .handler(async ({ data }) => {
    const { db, getSession } = await import("./core.server");
    const sess = await getSession(data.token);
    if (!sess) throw new Error("Login required");
    const ownerId = sess.subject_id || "admin";
    const ownerRole = sess.role;
    const expiresAt = data.subscription.expirationTime
      ? new Date(data.subscription.expirationTime).toISOString()
      : null;

    const { error } = await db().from("push_subscriptions").upsert(
      {
        owner_id: ownerId,
        owner_role: ownerRole,
        endpoint: data.subscription.endpoint,
        p256dh: data.subscription.keys.p256dh,
        auth: data.subscription.keys.auth,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getMyNotifications = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const { db, getSession } = await import("./core.server");
    const sess = await getSession(data.token);
    if (!sess || !sess.subject_id) return [];
    const col = sess.role === "teacher" ? "teacher_id" : "student_id";
    const { data: rows, error } = await db()
      .from("user_notifications")
      .select("id, title, body, target_path, read_at, created_at")
      .eq(col, sess.subject_id)
      .order("created_at", { ascending: false })
      .limit(25);
    if (error) throw new Error(error.message);
    return (rows ?? []) as {
      id: string;
      title: string;
      body: string;
      target_path: string;
      read_at: string | null;
      created_at: string;
    }[];
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const { db, getSession } = await import("./core.server");
    const sess = await getSession(data.token);
    if (!sess || !sess.subject_id) return { ok: false };
    const col = sess.role === "teacher" ? "teacher_id" : "student_id";
    const { error } = await db()
      .from("user_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq(col, sess.subject_id)
      .is("read_at", null);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetFeeReminderSettings = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const { db, requireRole } = await import("./core.server");
    await requireRole(data.token, ["admin"]);
    const { data: row } = await db()
      .from("fee_rules")
      .select("id, reminder_day, reminders_enabled")
      .eq("id", 1)
      .maybeSingle();
    return {
      reminderDay: Number(row?.reminder_day ?? 28),
      remindersEnabled: Boolean(row?.reminders_enabled ?? true),
    };
  });

export const adminSaveFeeReminderSettings = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      token: z.string().min(10),
      reminderDay: z.number().int().min(1).max(31),
      remindersEnabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { db, requireRole } = await import("./core.server");
    await requireRole(data.token, ["admin"]);
    const { error } = await db().from("fee_rules").upsert(
      {
        id: 1,
        reminder_day: data.reminderDay,
        reminders_enabled: data.remindersEnabled,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export async function runMonthlyFeeReminders(customTitle?: string, customBody?: string) {
  const { db } = await import("./core.server");
  const { notifyOwner } = await import("./push.server");
  const { data: students } = await db().from("students").select("id");
  const title = customTitle || "ମାସିକ ଫି ରିମାଇଣ୍ଡର୍ (Fee Reminder)";
  const body =
    customBody ||
    "ଏହି ମାସର ସ୍କୁଲ୍ ଫି ଦାଖଲ କରିବାର ଶେଷ ସମୟ ନିକଟତର ହୋଇଛି। ଦୟାକରି ପୋର୍ଟାଲ୍‌ରେ ଫି ସ୍ଥିତି ଯାଞ୍ଚ କରନ୍ତୁ।";

  let notified = 0;
  let pushed = 0;
  for (const st of (students ?? []) as { id: string }[]) {
    const res = await notifyOwner({ role: "student", id: st.id, title, body, targetPath: "/portal" });
    notified++;
    pushed += res.sent;
  }
  return { notified, pushed };
}

export const adminSendFeeReminders = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const { requireRole } = await import("./core.server");
    await requireRole(data.token, ["admin"]);
    return runMonthlyFeeReminders();
  });
