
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
  custom_exam_subjects: { order: "created_at", asc: true, files: [] },
  custom_exam_marks: { order: "updated_at", asc: false, files: [] },
  custom_exam_attendance: { order: "updated_at", asc: false, files: [] },
  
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
    let clean: Row[] = ((rows ?? []) as Row[]).map((r) => {
      const { password_hash, ...rest } = r;
      return { ...rest, has_password: Boolean(password_hash) };
    });
        if (data.table === "teachers") {
      clean = clean.map((r: Row) => {
        const assignments = (r["teaching_assignments"] as { class_name?: string; subject?: string }[] | undefined) ?? [];
        const assigned = (r["assigned_classes"] as string[] | undefined) ?? [];
        const classesStr = assignments.length
          ? assignments.map((a) => (a.subject ? `${a.class_name}:${a.subject}` : a.class_name)).join(", ")
          : assigned.join(", ");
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
        if (data.table === "complaints" && saved && (row["reply"] || row["status"] === "resolved")) {
      const sId = (saved as Row)["student_id"] as string | null;
      const tId = (saved as Row)["teacher_id"] as string | null;
      if (sId || tId) {
        await db().from("user_notifications").insert({
          student_id: sId ?? null,
          teacher_id: tId ?? null,
          title: `ଅଭିଯୋଗର ଉତ୍ତର (${(saved as Row)["ref_code"] || "Grievance"})`,
          body: String((saved as Row)["reply"] || "ଆପଣଙ୍କ ଅଭିଯୋଗର ସମାଧାନ କରାଯାଇଛି।").slice(0, 500),
          target_path: "/complaints",
        });
      }
    }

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

export const adminUploadFile = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; base64: string; mime: string; folder?: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const folder = (data.folder ?? "repository").replace(/[^a-z0-9_-]/gi, "") || "repository";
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
export const adminChangePassword = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; current: string; next: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    if ((data.next ?? "").length < 6) return { ok: false, error: "New password must be at least 6 characters" };
    const { data: st } = await db().from("app_settings").select("admin_password_hash").eq("id", 1).maybeSingle();
    if (!(await checkPassword(data.current ?? "", st?.admin_password_hash ?? null)))
      return { ok: false, error: "Current password is wrong" };
    await db().from("app_settings").update({ admin_password_hash: await hashPassword(data.next) }).eq("id", 1);
    return { ok: true, error: null };
  });

function mask(k: string | null | undefined) {
  // Never send any part of a saved key back to the browser.
  return k ? "saved" : "";
}

export const adminGetKeys = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const { data: s } = await db().from("app_settings").select("*").eq("id", 1).maybeSingle();
    const r = (s ?? {}) as Record<string, string | null>;
    return {
      gemini: [r["gemini_key_1"], r["gemini_key_2"], r["gemini_key_3"]].map(mask),
      groq: [r["groq_key_1"], r["groq_key_2"], r["groq_key_3"]].map(mask),
      done: Boolean((s as { ai_setup_done?: boolean } | null)?.ai_setup_done),
    };
  });

/** Empty string keeps the saved key; "-" clears it. */
export const adminSaveKeys = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; gemini: string[]; groq: string[] }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const upd: Record<string, string | null | boolean> = { ai_setup_done: true, updated_at: new Date().toISOString() };
    data.gemini.forEach((k, i) => {
      const v = (k ?? "").trim();
      if (v === "-") upd[`gemini_key_${i + 1}`] = null;
      else if (v) upd[`gemini_key_${i + 1}`] = v;
    });
    data.groq.forEach((k, i) => {
      const v = (k ?? "").trim();
      if (v === "-") upd[`groq_key_${i + 1}`] = null;
      else if (v) upd[`groq_key_${i + 1}`] = v;
    });
    await db().from("app_settings").update(upd).eq("id", 1);
    return { ok: true };
  });

export const adminTestAI = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    try {
      const r = await vidyaAI({ prompt: "Reply with exactly: Vidya AI ready" });
      return { ok: true, provider: r.provider, text: r.text.slice(0, 120) };
    } catch (e) {
      return { ok: false, provider: "", text: (e as Error).message };
    }
  });

export const adminSessions = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const { data: rows, error } = await db().from("sessions").select("token,role,subject_id,created_at,last_seen").neq("role", "admin").eq("approved", true).order("last_seen", { ascending: false }).limit(2000);
    if (error) throw new Error('Could not load device sessions');
    const list = (rows ?? []) as { token: string; role: string; subject_id: string; created_at: string; last_seen: string }[];
    const sIds = list.filter((r) => r.role === "student").map((r) => r.subject_id);
    const tIds = list.filter((r) => r.role === "teacher").map((r) => r.subject_id);
    const [st, te] = await Promise.all([
      sIds.length ? db().from("students").select("id,name,class_name").in("id", sIds) : { data: [] },
      tIds.length ? db().from("teachers").select("id,name").in("id", tIds) : { data: [] },
    ]);
    const names = new Map<string, string>();
    for (const s of (st.data ?? []) as { id: string; name: string }[]) names.set(s.id, s.name);
    for (const t of (te.data ?? []) as { id: string; name: string }[]) names.set(t.id, t.name);
    return list.map((r) => ({
      id: r.token.slice(0, 12),
      role: r.role,
      subjectId: r.subject_id,
      name: names.get(r.subject_id) ?? "—",
      lastSeen: r.last_seen,
    }));
  });

export const adminResetSessions = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; scope: "all" | "student" | "teacher" | "one"; subjectId?: string }) => resetSessionsInput.parse(d))
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    let q = db().from("sessions").delete();
    if (data.scope === "all") q = q.neq("role", "admin");
    else if (data.scope === "one" && data.subjectId) q = q.eq("subject_id", data.subjectId);
    else q = q.eq("role", data.scope);
    const { error } = await q;
    if (error) throw new Error('Device reset failed; please try again');
    return { ok: true };
  });

export const adminVerifyPayment = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; id: string; status: "approved" | "rejected" | "pending"; note?: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    if (!['approved', 'rejected', 'pending'].includes(data.status)) throw new Error('Invalid payment status');
    const { data: payment, error: readError } = await db().from('payments').select('id,status,screenshot_path,approved_at').eq('id', data.id).maybeSingle();
    if (readError || !payment) throw new Error('Payment not found');
    paymentTransition(payment.status, data.status);
    const { data: updated, error } = await db().from('payments').update({
      status: data.status, admin_note: (data.note ?? '').slice(0, 1000),
      ...(data.status === 'approved' ? { approved_at: payment.approved_at || new Date().toISOString() } : {}),
    }).eq('id', data.id).eq('status', payment.status).select('id').maybeSingle();
    if (error || !updated) throw new Error('Payment changed during review; refresh and retry.');
    if (data.status === 'approved' && payment.screenshot_path) {
      const { error: purgeError } = await db().storage.from(BUCKET).remove([payment.screenshot_path]);
      if (purgeError) return { ok: true, purgePending: true };
      const { error: clearError } = await db().from('payments').update({ screenshot_path: null }).eq('id', data.id).eq('status', 'approved');
      if (clearError) return { ok: true, purgePending: true };
    }
    return { ok: true, purgePending: false };
  });

async function namesFor(list: { role: string; subject_id: string | null }[]) {
  const sIds = list.filter((r) => r.role === "student").map((r) => r.subject_id);
  const tIds = list.filter((r) => r.role === "teacher").map((r) => r.subject_id);
  const [st, te] = await Promise.all([
    sIds.length ? db().from("students").select("id,name,class_name,phone").in("id", sIds) : { data: [] },
    tIds.length ? db().from("teachers").select("id,name,phone").in("id", tIds) : { data: [] },
  ]);
  const m = new Map<string, { name: string; class_name?: string; phone?: string }>();
  for (const x of [...(st.data ?? []), ...(te.data ?? [])] as { id: string; name: string; class_name?: string; phone?: string }[]) m.set(x.id, x);
  return m;
}

/** Student/teacher logins waiting for the admin's approval. */
export const adminLoginRequests = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const { data: rows } = await db().from("sessions").select("token,role,subject_id,created_at").eq("approved", false).order("created_at", { ascending: false }).limit(200);
    const list = (rows ?? []) as { token: string; role: string; subject_id: string; created_at: string }[];
    const names = await namesFor(list);
    return list.map((r) => ({
      key: r.token.slice(0, 16),
      role: r.role,
      name: names.get(r.subject_id)?.name ?? "—",
      className: names.get(r.subject_id)?.class_name ?? "",
      phone: names.get(r.subject_id)?.phone ?? "",
      createdAt: r.created_at,
    }));
  });

export const adminDecideLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; key: string; approve: boolean }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    if (!/^[0-9a-f]{16}$/.test(data.key ?? "")) throw new Error("Bad request");
    const q = db().from("sessions");
    if (data.approve) await q.update({ approved: true }).like("token", data.key + "%").eq("approved", false);
    else await q.delete().like("token", data.key + "%").eq("approved", false);
    return { ok: true };
  });
