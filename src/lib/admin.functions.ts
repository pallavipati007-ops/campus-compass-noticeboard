
import { createServerFn } from "@tanstack/react-start";
import { db, requireRole, hashPassword, checkPassword, uploadBase64, signRows, BUCKET, newToken } from "./core.server";
import { vidyaAI } from "./vidya-ai.server";
import { resetSessionsInput } from './portal-rules';
import { paymentTransition } from './payment-rules';

const TABLES = {
  students: { order: "name", asc: true, files: ["photo_url"] },
  teachers: { order: "sort_order", asc: true, files: ["photo_url"] },
  site_stats: { order: "sort_order", asc: true, files: [] },
  site_content: { order: "key", asc: true, files: [], pk: "key" },
  site_boxes: { order: "sort_order", asc: true, files: ["image_url"] },
  notices: { order: "created_at", asc: false, files: [] },
  gallery: { order: "created_at", asc: false, files: ["image_url"] },
  fee_structures: { order: "sort_order", asc: true, files: [], pk: "class_name" },
  fee_rules: { order: "id", asc: true, files: [] },
  exams: { order: "created_at", asc: false, files: [] },
  questions: { order: "sort_order", asc: true, files: [] },
  exam_attempts: { order: "submitted_at", asc: false, files: ["snapshot_path"] },
  marks: { order: "created_at", asc: false, files: [] },
  payments: { order: "created_at", asc: false, files: ["screenshot_path"] },
  complaints: { order: "created_at", asc: false, files: [] },
  repository: { order: "created_at", asc: false, files: ["file_url"] },
  notifications: { order: "created_at", asc: false, files: [] },

  custom_buttons: { order: "created_at", asc: false, files: [] },
  custom_applications: { order: "created_at", asc: false, files: [] },
} as const;
export type AdminTable = keyof typeof TABLES;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

function tableCfg(t: string) {
  if (!(t in TABLES)) throw new Error("Unknown table");
  return TABLES[t as AdminTable] as { order: string; asc: boolean; files: readonly string[]; pk?: string };
}

export const adminList = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; table: AdminTable; eq?: Record<string, string | number | boolean> }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const cfg = tableCfg(data.table);
    let q = db().from(data.table).select("*").order(cfg.order, { ascending: cfg.asc }).limit(2000);
    for (const [k, v] of Object.entries(data.eq ?? {})) {
      if (!/^[a-z_]+$/.test(k)) continue;
      q = q.eq(k, v);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    let clean = ((rows ?? []) as Row[]).map((r) => {
      const { password_hash, ...rest } = r;
      return { ...rest, has_password: Boolean(password_hash) };
    });
    if (data.table === "teachers") {
      clean = clean.map((r) => {
        const assignments = (r["teaching_assignments"] as { class_name?: string; subject?: string }[]) ?? [];
        const classesStr = assignments.length
          ? assignments.map((a) => (a.subject ? `${a.class_name}:${a.subject}` : a.class_name)).join(", ")
          : ((r["assigned_classes"] as string[]) ?? []).join(", ");
        return { ...r, classes: classesStr };
      });
    }
    return (await signRows(clean, [...cfg.files])) as Row[];
  });

export const adminSave = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; table: AdminTable; row: Row }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const cfg = tableCfg(data.table);
    const row: Row = {};
    if (data.table === 'payments') throw new Error('Use payment review to change payment status.');
    for (const [k, v] of Object.entries(data.row)) {
      if (k.endsWith("_signed") || k === "has_password" || k === "password_hash") continue;
      if (data.table === "students" && ["school_fee", "vehicle_fee", "tuition_fee", "monthly_increment"].includes(k)) {
        if (v === "" && k !== "monthly_increment") row[k] = null;
        else {
          const amount = Number(v);
          if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) throw new Error("Student fees must be between 0 and 10,000,000.");
          row[k] = amount;
        }
      } else {
        row[k] = v === "" && (k === "dob" || k === "exam_id") ? null : v;
      }
    }
    if (data.table === "teachers") {
      if ("password" in row) {
        const pw = String(row["password"] ?? "");
        delete row["password"];
        if (pw) row["password_hash"] = await hashPassword(pw);
      }
      if ("classes" in row) {
        const raw = String(row["classes"] ?? "").trim();
        delete row["classes"];
        if (raw) {
          const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
          row["assigned_classes"] = parts.map((p) => p.split(":")[0]?.trim() || p);
          row["teaching_assignments"] = parts.map((p) => {
            const [c, s] = p.split(":").map((x) => x.trim());
            return { class_name: c || "", subject: s || String(row["subject"] || "") };
          });
        } else {
          row["assigned_classes"] = [];
          row["teaching_assignments"] = [];
        }
      }
      if ("class_teacher_of" in row && (!row["class_teacher_of"] || row["class_teacher_of"] === "")) {
        row["class_teacher_of"] = null;
      }
    }
    // Address/Thikana is intentionally never stored.
    delete row["address"];
    const pk = cfg.pk ?? "id";
    if (!row[pk] && pk === "id") delete row["id"];
    const { data: saved, error } = await db().from(data.table).upsert(row, { onConflict: pk }).select().maybeSingle();
    if (error) throw new Error(error.message);
    const { password_hash, ...rest } = (saved ?? {}) as Row;
    void password_hash;
    return rest;
  });

/** Save many site texts/photos at once (key -> value). Empty value resets the field to its default. */
export const adminSaveContent = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; values: Record<string, string> }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const entries = Object.entries(data.values ?? {}).filter(([k]) => /^[a-z0-9_]{1,60}$/.test(k));
    const clear = entries.filter(([, v]) => !String(v ?? "").trim()).map(([k]) => k);
    const rows = entries.filter(([, v]) => String(v ?? "").trim()).map(([key, value]) => ({ key, value: String(value).slice(0, 8000) }));
    if (rows.length) {
      const { error } = await db().from("site_content").upsert(rows, { onConflict: "key" });
      if (error) throw new Error(error.message);
    }
    if (clear.length) await db().from("site_content").delete().in("key", clear);
    return { saved: rows.length, cleared: clear.length };
  });

export const adminDelete = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; table: AdminTable; id: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    if (data.table === 'payments') throw new Error('Payment ledger records must be retained.');
    const cfg = tableCfg(data.table);
    const { error } = await db().from(data.table).delete().eq(cfg.pk ?? "id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUploadImage = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; base64: string; mime: string; folder: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    if (!/^image\//.test(data.mime)) throw new Error("Only images");
    const folder = data.folder.replace(/[^a-z0-9_-]/gi, "") || "misc";
    const path = await uploadBase64(`media/${folder}`, data.base64, data.mime);
    const [signed] = await signRows([{ p: path }], ["p"]);
    return { path, url: (signed?.["p_signed"] as string | null | undefined) ?? null };
  });

/** PDFs can be large, so the browser uploads them directly with a one-time signed URL. */
export const adminCreatePdfUpload = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const path = `media/repository/${Date.now()}-${newToken().slice(0, 10)}.pdf`;
    const { data: up, error } = await db().storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !up) throw new Error("Could not prepare upload");
    return { path, uploadToken: up.token as string, bucket: BUCKET };
  });

export const adminDashboard = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const count = async (t: string, f?: [string, string]) => {
      let q = db().from(t).select("*", { count: "exact", head: true });
      if (f) q = q.eq(f[0], f[1]);
      return (await q).count ?? 0;
    };
    const [students, teachers, pending, complaints, exams, attempts] = await Promise.all([
      count("students"),
      count("teachers"),
      count("payments", ["status", "pending"]),
      count("complaints", ["status", "open"]),
      count("exams"),
      count("exam_attempts"),
    ]);
    const { data: approved } = await db().from("payments").select("amount").eq("status", "approved");
    const collected = ((approved ?? []) as { amount: number }[]).reduce((a, b) => a + Number(b.amount || 0), 0);
    return { students, teachers, pending, complaints, exams, attempts, collected };
  });
