import { db, todayKolkata } from "./core.server";
import { customButtonFieldsSchema, type CustomButtonField } from "./custom-button-rules";

export type CustomButton = {
  id: string;
  title: string;
  title_or: string;
  title_en: string;
  audience: string;
  action_type: string;
  destination_url?: string;
  fields: CustomButtonField[];
  eligible_classes: string[];
  event_date: string | null;
  last_date: string | null;
  venue: string;
  fee_amount: number;
  terms: string;
  is_exam?: boolean;
};

export async function listActiveCustomButtons(): Promise<CustomButton[]> {
  const { data, error } = await db()
    .from("custom_buttons")
    .select("*")
    .eq("is_active", true)
    .order("event_date", { ascending: true, nullsFirst: false })
    .limit(100);

  if (error) throw new Error("Could not load application forms.");
  const today = todayKolkata();

  return ((data ?? []) as Record<string, unknown>[]).flatMap((row) => {
    const lastDate = typeof row["last_date"] === "string" ? row["last_date"] : null;
    if (lastDate && lastDate < today) return [];
    const fields = customButtonFieldsSchema.safeParse(row["fields"]);
    if (!fields.success) return [];

    return [{
      id: String(row["id"]),
      title: String(row["title"] ?? row["title_en"] ?? row["title_or"] ?? "Application"),
      title_or: String(row["title_or"] ?? ""),
      title_en: String(row["title_en"] ?? ""),
      audience: String(row["audience"] ?? "both"),
      action_type: String(row["action_type"] ?? "form"),
      destination_url: String(row["destination_url"] ?? ""),
      fields: fields.data,
      eligible_classes: Array.isArray(row["eligible_classes"]) ? row["eligible_classes"].map(String) : [],
      event_date: typeof row["event_date"] === "string" ? row["event_date"] : null,
      last_date: lastDate,
      venue: String(row["venue"] ?? ""),
      fee_amount: Number(row["fee_amount"] ?? 0),
      terms: String(row["terms"] ?? "ମୁଁ ଏହି ନିୟମାବଳୀ ମାନିବାକୁ ପ୍ରସ୍ତୁତ ଅଛି।"),
      is_exam: Boolean(row["is_exam"] ?? false),
    }];
  });
}
