import { createServerFn } from "@tanstack/react-start";
import { db, getSession, signRows, todayKolkata, checkPassword } from "./core.server";
import { vidyaAI, extractJson } from "./vidya-ai.server";
import { IMAGE_KEYS } from "./site-content";

export type Shloka = {
  day: string;
  sanskrit: string;
  transliteration: string;
  odia_meaning: string;
  english_meaning: string;
  source: string;
};

const FALLBACK_SHLOKA: Omit<Shloka, "day"> = {
  sanskrit: "सा विद्या या विमुक्तये।",
  transliteration: "Sā vidyā yā vimuktaye.",
  odia_meaning: "ଯାହା ମୁକ୍ତି ଦିଏ, ତାହା ହିଁ ପ୍ରକୃତ ବିଦ୍ୟା।",
  english_meaning: "True knowledge is that which liberates.",
  source: "Vishnu Purana",
};

/** Every admin-editable text plus signed URLs for every editable photo. Used by the whole site. */
export const getSiteConfig = createServerFn({ method: "GET" }).handler(async () => {
  const [{ data: rows }, { data: settings }] = await Promise.all([
    db().from("site_content").select("key, value"),
    db().from("app_settings").select("ai_setup_done").eq("id", 1).maybeSingle(),
  ]);
  const content: Record<string, string> = {};
  for (const c of (rows ?? []) as { key: string; value: string }[]) content[c.key] = c.value ?? "";
  const imgRows = IMAGE_KEYS.map((k) => ({ k, p: content[k] ?? "" }));
  const signed = await signRows(imgRows, ["p"]);
  const images: Record<string, string> = {};
  for (const s of signed) {
    const url = s["p_signed"] as string | null | undefined;
    if (url) images[s.k] = url;
  }
  return { content, images, aiSetupDone: Boolean(settings?.ai_setup_done) };
});

export type Box = {
  id: string;
  section: string;
  title_or: string;
  title_en: string;
  body_or: string;
  body_en: string;
  icon: string;
  image_url: string | null;
  image_url_signed?: string | null;
};

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const d = db();
  const [stats, notices, gallery, teachers, birthdays, boxes] = await Promise.all([
    d.from("site_stats").select("*").order("sort_order"),
    d.from("notices").select("*").order("is_pinned", { ascending: false }).order("created_at", { ascending: false }).limit(6),
    d.from("gallery").select("*").order("created_at", { ascending: false }).limit(12),
    d.rpc("public_teachers"),
    d.rpc("todays_birthdays"),
    d.from("site_boxes").select("*").order("sort_order"),
  ]);
  return {
    stats: (stats.data ?? []) as { id: string; label_en: string; label_or: string; value: string; icon: string }[],
    notices: (notices.data ?? []) as { id: string; title_en: string; title_or: string; body: string; is_pinned: boolean; created_at: string }[],
    gallery: await signRows((gallery.data ?? []) as { id: string; image_url: string; caption: string; category: string }[], ["image_url"]),
    teachers: await signRows((teachers.data ?? []) as { id: string; name: string; designation: string; subject: string; photo_url: string | null; is_leader: boolean }[], ["photo_url"]),
    birthdays: await signRows((birthdays.data ?? []) as { name: string; class_name: string; photo_url: string | null }[], ["photo_url"]),
    boxes: (await signRows((boxes.data ?? []) as Box[], ["image_url"])) as Box[],
  };
});

export const getTodayShloka = createServerFn({ method: "GET" }).handler(async (): Promise<Shloka> => {
  const day = todayKolkata();
  const d = db();
  const { data } = await d.from("shlokas").select("*").eq("day", day).maybeSingle();
  if (data) return data as Shloka;
  try {
    const { data: recent } = await d.from("shlokas").select("sanskrit").order("day", { ascending: false }).limit(20);
    const avoid = ((recent ?? []) as { sanskrit: string }[]).map((r) => r.sanskrit.slice(0, 40)).join(" | ");
    const ai = await vidyaAI({
      system:
        "You are Vidya AI for an Odia Saraswati Shishu Vidya Mandir school. You choose authentic, well-known Sanskrit shlokas suitable for school children (from Gita, Upanishads, Hitopadesha, Chanakya Niti, Subhashitas).",
      prompt: `Give ONE authentic Sanskrit shloka for date ${day}. Avoid these recent ones: ${avoid || "none"}. Return JSON with keys: sanskrit (Devanagari, with line break \\n between halves), transliteration (IAST/Latin), odia_meaning (simple Odia script for children, 1-2 sentences), english_meaning (1-2 sentences), source (text name).`,
      json: true,
    });
    const s = extractJson<Omit<Shloka, "day">>(ai.text);
    if (!s.sanskrit) throw new Error("bad shloka");
    const row = {
      day,
      sanskrit: String(s.sanskrit),
      transliteration: String(s.transliteration ?? ""),
      odia_meaning: String(s.odia_meaning ?? ""),
      english_meaning: String(s.english_meaning ?? ""),
      source: String(s.source ?? ""),
    };
    await d.from("shlokas").upsert(row);
    return row;
  } catch (e) {
    console.error("shloka generation failed", e);
    return { day, ...FALLBACK_SHLOKA };
  }
});

export const getNoticesList = createServerFn({ method: "GET" }).handler(async () => {
  const [n, notif] = await Promise.all([
    db().from("notices").select("*").order("is_pinned", { ascending: false }).order("created_at", { ascending: false }),
    db().from("notifications").select("*").eq("audience", "all").order("created_at", { ascending: false }).limit(30),
  ]);
  return {
    notices: (n.data ?? []) as { id: string; title_en: string; title_or: string; body: string; is_pinned: boolean; created_at: string }[],
    notifications: (notif.data ?? []) as { id: string; title: string; body: string; audience: string; created_at: string }[],
  };
});

export const getGalleryList = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await db().from("gallery").select("*").order("created_at", { ascending: false });
  return signRows((data ?? []) as { id: string; image_url: string; caption: string; category: string; created_at: string }[], ["image_url"]);
});

export const getFeeInfo = createServerFn({ method: "GET" }).handler(async () => {
  const [s, r, c] = await Promise.all([
    db().from("fee_structures").select("*").order("sort_order"),
    db().from("fee_rules").select("*").eq("id", 1).maybeSingle(),
    db().from("site_content").select("*").in("key", ["upi_id", "upi_name"]),
  ]);
  const cm: Record<string, string> = {};
  for (const x of (c.data ?? []) as { key: string; value: string }[]) cm[x.key] = x.value;
  return {
    structures: (s.data ?? []) as { class_name: string; school_fee: number; vehicle_fee: number; tuition_fee: number }[],
    rules: (r.data ?? { session_start: "2026-04-01", due_day: 10, late_fee_per_month: 0 }) as {
      session_start: string;
      due_day: number;
      late_fee_per_month: number;
    },
    upiId: cm["upi_id"] || "9658122158@paytm",
    upiName: cm["upi_name"] || "Pramod Kumar Pati",
  };
});

export const getRepositoryList = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await db().from("repository").select("*").order("created_at", { ascending: false });
  return signRows((data ?? []) as { id: string; class_name: string; subject: string; title: string; file_url: string; created_at: string }[], ["file_url"]);
});

export const submitComplaint = createServerFn({ method: "POST" })
  .inputValidator((d: { token?: string | null; name: string; phone: string; subject: string; message: string }) => d)
  .handler(async ({ data }) => {
    if (!data.message?.trim() || data.message.length > 4000) throw new Error("Please write your complaint");
    const s = await getSession(data.token);
    let role = "guest";
    let name = (data.name ?? "").slice(0, 120);
    let phone = (data.phone ?? "").slice(0, 20);
    let studentId: string | null = null;
    let teacherId: string | null = null;

    if (s?.role === "student") {
      role = "student";
      studentId = s.subject_id;
      const { data: st } = await db().from("students").select("name,phone").eq("id", s.subject_id).maybeSingle();
      name = st?.name ?? name;
      phone = st?.phone ?? phone;
    } else if (s?.role === "teacher") {
      role = "teacher";
      teacherId = s.subject_id;
      const { data: t } = await db().from("teachers").select("name,phone").eq("id", s.subject_id).maybeSingle();
      name = t?.name ?? name;
      phone = t?.phone ?? phone;
    }

    const refCode = `SSVM-G${Math.floor(100000 + Math.random() * 900000)}`;
    const { error } = await db().from("complaints").insert({
      from_role: role,
      from_name: name,
      from_phone: phone,
      student_id: studentId,
      teacher_id: teacherId,
      ref_code: refCode,
      subject: (data.subject ?? "").slice(0, 200),
      message: data.message.trim(),
      status: "open",
    });
    if (error) throw new Error("Could not submit complaint");
    return { ok: true, refCode };
  });

export const getMyComplaints = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const s = await getSession(data.token);
    if (!s || (s.role !== "student" && s.role !== "teacher")) return [];
    const col = s.role === "student" ? "student_id" : "teacher_id";
    const { data: rows } = await db()
      .from("complaints")
      .select("id,ref_code,subject,message,status,reply,created_at")
      .eq(col, s.subject_id)
      .order("created_at", { ascending: false })
      .limit(30);
    return (rows ?? []) as {
      id: string;
      ref_code: string | null;
      subject: string;
      message: string;
      status: string;
      reply: string | null;
      created_at: string;
    }[];
  });


/** First-launch setup: save the 6 Vidya AI keys, protected by the admin password. */
export const setupAiKeys = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { adminPassword: string; keys: { gemini: string[]; groq: string[] } }) => d,
  )
  .handler(async ({ data }) => {
    const { data: st } = await db().from("app_settings").select("admin_password_hash").eq("id", 1).maybeSingle();
    if (!(await checkPassword(data.adminPassword ?? "", st?.admin_password_hash ?? null)))
      return { ok: false, error: "Wrong admin password" };
    const g = (data.keys.gemini ?? []).map((k) => (k ?? "").trim());
    const q = (data.keys.groq ?? []).map((k) => (k ?? "").trim());
    await db()
      .from("app_settings")
      .update({
        gemini_key_1: g[0] || null,
        gemini_key_2: g[1] || null,
        gemini_key_3: g[2] || null,
        groq_key_1: q[0] || null,
        groq_key_2: q[1] || null,
        groq_key_3: q[2] || null,
        ai_setup_done: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    return { ok: true, error: null };
  });
