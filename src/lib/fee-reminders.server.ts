import { db } from "./core.server";
import { notifyOwner } from "./push.server";

export async function runMonthlyFeeReminders(customTitle?: string, customBody?: string) {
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
