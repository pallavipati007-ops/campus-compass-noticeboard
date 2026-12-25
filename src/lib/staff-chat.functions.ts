import { createServerFn } from "@tanstack/react-start";
import { db, requireRole } from "./core.server";

export type StaffChatMessage = {
  id: string;
  senderName: string;
  senderRole: "admin" | "teacher";
  text: string;
  time: string;
  createdAt: string;
};

const CHAT_KEY = "staff_chat_messages_json";
const MAX_MESSAGES = 40;

async function readMessages(): Promise<StaffChatMessage[]> {
  const { data } = await db()
    .from("site_content")
    .select("value")
    .eq("key", CHAT_KEY)
    .maybeSingle();
  if (!data?.value) return [];
  try {
    const parsed = JSON.parse(data.value);
    return Array.isArray(parsed) ? (parsed as StaffChatMessage[]) : [];
  } catch {
    return [];
  }
}

export const getStaffChatMessages = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    return readMessages();
  });

export const sendStaffChatMessage = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; text: string }) => d)
  .handler(async ({ data }) => {
    const s = await requireRole(data.token, ["teacher", "admin"]);
    const clean = data.text.trim();
    if (!clean) throw new Error("Khali message pathaiparibeni.");
    if (clean.length > 800) throw new Error("Message sarbadhika 800 akshara hoipariba.");

    let senderName = "ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ (Admin)";
    if (s.role === "teacher" && s.subject_id) {
      const { data: t } = await db()
        .from("teachers")
        .select("name")
        .eq("id", s.subject_id)
        .maybeSingle();
      if (t?.name) senderName = t.name;
      else senderName = "ଶିକ୍ଷକ / ଶିକ୍ଷୟିତ୍ରୀ";
    }

    const now = new Date();
    const msg: StaffChatMessage = {
      id: `msg_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
      senderName,
      senderRole: s.role === "admin" ? "admin" : "teacher",
      text: clean,
      time: now.toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }),
      createdAt: now.toISOString(),
    };

    const current = await readMessages();
    const updated = [...current.slice(-(MAX_MESSAGES - 1)), msg];
    const { error } = await db()
      .from("site_content")
      .upsert({ key: CHAT_KEY, value: JSON.stringify(updated) }, { onConflict: "key" });
    if (error) throw new Error("Message save heiparina: " + error.message);

    return updated;
  });

export const clearStaffChatMessages = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    await db().from("site_content").delete().eq("key", CHAT_KEY);
    return [] as StaffChatMessage[];
  });
