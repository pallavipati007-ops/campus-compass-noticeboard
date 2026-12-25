import { createServerFn } from "@tanstack/react-start";
import { db, requireRole, uploadBase64, signRows, BUCKET } from "./core.server";
import { vidyaAI, extractJson } from "./vidya-ai.server";
import { assessReceipt, type ReceiptFields } from "./receipt";
import { computeDues, resolveFeeStructure } from "./fees";
import { paymentInput } from './payment-rules';
import { examCoversClass, examWindow, canStartExam, canSeeExamRank, rankAttempts, type ExamLang } from "./portal-rules";

async function studentFrom(token: string) {
  const s = await requireRole(token, ["student"]);
  const { data } = await db().from("students").select("*").eq("id", s.subject_id).maybeSingle();
  if (!data) throw new Error("UNAUTHORIZED");
  return data as {
    id: string;
    name: string;
    class_name: string;
    phone: string;
    uses_vehicle: boolean;
    takes_tuition: boolean;
    school_fee: number | null;
    vehicle_fee: number | null;
    tuition_fee: number | null;
    monthly_increment: number;
  };
}

type ExamRow = {
  id: string; title: string; subject: string; mode: string; duration_min: number;
  class_name: string; class_names: string[]; languages: string[]; opens_at: string | null; closes_at: string | null;
  max_ufm_alerts?: number;
};

type AttemptRow = { exam_id: string; score: number; total: number; status: string; submitted_at: string };

export const myExams = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const [{ data: exams }, { data: attempts }] = await Promise.all([
      db().from("exams").select("*").eq("is_active", true).order("created_at", { ascending: false }),
      db().from("exam_attempts").select("exam_id, score, total, status, submitted_at").eq("student_id", st.id),
    ]);
    const att = new Map(((attempts ?? []) as AttemptRow[]).map((a) => [a.exam_id, a]));
    const mine = ((exams ?? []) as ExamRow[]).filter((e) => examCoversClass(e, st.class_name));
    const ranked = mine.filter((e) => canSeeExamRank(e) && att.has(e.id));
    const ranks = new Map<string, { rank: number; of: number }>();
    if (ranked.length) {
      const { data: all } = await db().from("exam_attempts").select("exam_id, student_id, score, total, submitted_at").in("exam_id", ranked.map((e) => e.id));
      const byExam = new Map<string, { exam_id: string; student_id: string; score: number; total: number; submitted_at: string }[]>();
      for (const a of (all ?? []) as { exam_id: string; student_id: string; score: number; total: number; submitted_at: string }[]) {
        const list = byExam.get(a.exam_id) ?? [];
        list.push(a);
        byExam.set(a.exam_id, list);
      }
      for (const [examId, list] of byExam) {
        const ordered = rankAttempts(list);
        const own = ordered.find((r) => r.student_id === st.id);
        if (own) ranks.set(examId, { rank: own.rank, of: ordered.length });
      }
    }
    return mine.map((e) => ({
      ...e,
      window: examWindow(e),
      attempt: (att.get(e.id) as AttemptRow | undefined) ?? null,
      rank: (ranks.get(e.id) as { rank: number; of: number } | undefined) ?? null,
    }));
  });

export const startExam = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string; lang?: ExamLang }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: exam } = await db().from("exams").select("*").eq("id", data.examId).maybeSingle();
    if (!exam || !examCoversClass(exam, st.class_name) || !exam.is_active) throw new Error("Exam not available");
    if (!canStartExam(exam)) throw new Error(examWindow(exam) === "upcoming" ? "This exam has not opened yet" : "This exam has closed");
    const { data: prev } = await db().from("exam_attempts").select("id").eq("exam_id", exam.id).eq("student_id", st.id).maybeSingle();
    if (prev) throw new Error("You have already submitted this exam");
    const offered = (((exam.languages ?? []) as string[]).length ? (exam.languages as string[]) : ["or"]);
    const requested = data.lang && offered.includes(data.lang) ? data.lang : null;
    const { error } = await db().from("exam_runs").upsert({ exam_id: exam.id, student_id: st.id, lang: requested ?? offered[0] ?? "or" }, { onConflict: "exam_id,student_id", ignoreDuplicates: true });
    if (error) throw new Error("Could not start exam");
    const { data: run } = await db().from("exam_runs").select("*").eq("exam_id", exam.id).eq("student_id", st.id).single();
    let lang = offered.includes(String(run?.lang)) ? String(run?.lang) : (requested ?? offered[0] ?? "or");
    // A run with nothing answered yet still follows the student's own language choice.
    if (requested && requested !== lang && !Object.keys(((run?.answers ?? {}) as Record<string, unknown>)).length) {
      await db().from("exam_runs").update({ lang: requested }).eq("id", run.id);
      lang = requested;
    }
    const { data: qs } = await db().from("questions").select("id, question, options, diagram_note").eq("exam_id", exam.id).eq("lang", lang).order("sort_order");
    const list = (qs ?? []) as { id: string; question: string; options: string[]; diagram_note: string }[];
    if (!list.length) throw new Error("This exam has no questions in that language yet");
    return {
      exam: exam as ExamRow,
      questions: list,
      lang,
      offered,
      startedAt: run.started_at as string,
      expiresAt: new Date(Date.parse(run.started_at) + exam.duration_min * 60000).toISOString(),
      answers: run.answers as Record<string, number>, violations: run.violations as number,
      student: { name: st.name, className: st.class_name },
    };
  });

export const examHeartbeat = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string; answers: Record<string, number>; snapshotBase64?: string; violation?: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: run } = await db().from("exam_runs").select("*").eq("exam_id", data.examId).eq("student_id", st.id).single();
    if (!run) throw new Error("Exam not started");
    const { data: finished } = await db().from("exam_attempts").select("id").eq("exam_id", data.examId).eq("student_id", st.id).maybeSingle();
    if (finished) return { violations: run.violations as number };
    const snapshots = Array.isArray(run.snapshots) ? run.snapshots as string[] : [];
    if (data.snapshotBase64 && data.snapshotBase64.length < 1000000 && snapshots.length < 40) snapshots.push(await uploadBase64("snapshots", data.snapshotBase64, "image/jpeg"));
    const violations = run.violations + (data.violation ? 1 : 0);
    const { error } = await db().from("exam_runs").update({ answers: data.answers, snapshots, violations, last_violation: data.violation?.slice(0,300) || run.last_violation }).eq("id", run.id);
    if (error) throw new Error("Could not save exam progress");
    return { violations: violations as number };
  });

export const submitExam = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string; answers: Record<string, number>; violation?: string; snapshotBase64?: string | null; startedAt?: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: exam } = await db().from("exams").select("*").eq("id", data.examId).maybeSingle();
    if (!exam || !examCoversClass(exam, st.class_name)) throw new Error("Exam not available");
    const { data: prev } = await db().from("exam_attempts").select("score,total").eq("exam_id", data.examId).eq("student_id", st.id).maybeSingle();
    if (prev) return { score: Number(prev.score), total: Number(prev.total), duplicate: true };
    const { data: run } = await db().from("exam_runs").select("*").eq("exam_id", data.examId).eq("student_id", st.id).single();
    if (!run) throw new Error("Exam not started");
    const late = Date.now() > Date.parse(run.started_at) + exam.duration_min * 60000 + 10000;
    const answers = late ? run.answers : data.answers;
    const { data: qs } = await db().from("questions").select("id,correct_index").eq("exam_id", data.examId).eq("lang", String(run.lang ?? "or"));
    const list = (qs ?? []) as { id: string; correct_index: number }[];
    const score = list.filter(q => answers[q.id] === q.correct_index).length;
    const violation = data.violation || (run.violations >= 2 ? run.last_violation : "");
    const paths = run.snapshots as string[];
    const { error } = await db().from("exam_attempts").insert({ exam_id: data.examId, student_id: st.id, answers, score, total: list.length, status: violation ? "auto_submitted" : "submitted", violation: violation.slice(0,300), snapshot_path: paths.at(-1) ?? null, started_at: run.started_at });
    if (error) throw new Error("Could not submit exam; please retry");
    return { score, total: list.length, duplicate: false };
  });

export const myMarks = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const [{ data: marks }, { data: attempts }] = await Promise.all([
      db().from("marks").select("*").eq("student_id", st.id).order("created_at"),
      db().from("exam_attempts").select("score,total,status,submitted_at,exam_id,exams(title,subject)").eq("student_id", st.id).order("submitted_at", { ascending: false }),
    ]);
    return {
      marks: (marks ?? []) as { id: string; exam_name: string; subject: string; max_marks: number; obtained: number }[],
      attempts: (attempts ?? []) as { score: number; total: number; status: string; submitted_at: string; exams: { title: string; subject: string } | null }[],
    };
  });

export const weakSubjectAnalysis = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; lang: "or" | "en" }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: marks } = await db().from("marks").select("exam_name, subject, max_marks, obtained").eq("student_id", st.id);
    const rows = (marks ?? []) as { exam_name: string; subject: string; max_marks: number; obtained: number }[];
    if (!rows.length) return { weak: [] as string[], notes: "", provider: "" };
    const bySub = new Map<string, { o: number; m: number }>();
    for (const r of rows) {
      const c = bySub.get(r.subject) ?? { o: 0, m: 0 };
      c.o += Number(r.obtained);
      c.m += Number(r.max_marks);
      bySub.set(r.subject, c);
    }
    const pct = [...bySub.entries()].map(([s, v]) => ({ subject: s, pct: v.m ? Math.round((v.o / v.m) * 100) : 0 }));
    pct.sort((a, b) => a.pct - b.pct);
    const weak = pct.filter((p) => p.pct < 60).map((p) => p.subject);
    const focus = weak.length ? weak : pct.slice(0, 1).map((p) => p.subject);
    const ai = await vidyaAI({
      system: "You are Vidya AI, a kind revision coach for students of an Odisha Saraswati Shishu Vidya Mandir.",
      prompt: `Student class: ${st.class_name}. Subject percentages: ${pct.map((p) => `${p.subject} ${p.pct}%`).join(", ")}. Focus subjects: ${focus.join(", ")}.
Write targeted study notes in ${data.lang === "or" ? "simple Odia script" : "simple English"}: for each focus subject give 4 key concepts to revise, 3 practice tips and a 7-day mini plan. Use short markdown headings and bullet points. Keep it under 450 words.`,
    });
    return { weak, notes: ai.text, provider: ai.provider, pct };
  });

export const myFees = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const [{ data: fs }, { data: rules }, { data: pays }] = await Promise.all([
      db().from("fee_structures").select("*").eq("class_name", st.class_name).maybeSingle(),
      db().from("fee_rules").select("*").eq("id", 1).maybeSingle(),
      db().from("payments").select("*").eq("student_id", st.id).order("created_at", { ascending: false }),
    ]);
    const payments = (pays ?? []) as { amount: number; status: string }[];
    const paid = payments.filter((p) => p.status === "approved").reduce((a, b) => a + Number(b.amount), 0);
    const classFees = (fs ?? { school_fee: 0, vehicle_fee: 0, tuition_fee: 0 }) as { school_fee: number; vehicle_fee: number; tuition_fee: number };
    const structure = resolveFeeStructure(classFees, st);
    const r = (rules ?? { session_start: "2026-04-01", due_day: 10, late_fee_per_month: 0 }) as { session_start: string; due_day: number; late_fee_per_month: number };
    return {
      student: { name: st.name, className: st.class_name, usesVehicle: st.uses_vehicle, takesTuition: st.takes_tuition },
      structure,
      rules: r,
      dues: computeDues(structure, r, { uses_vehicle: st.uses_vehicle, takes_tuition: st.takes_tuition }, paid, new Date(), Number(st.monthly_increment || 0)),
      payments: payments as unknown as {
        id: string;
        amount: number;
        month_label: string;
        status: string;
        ai_verdict: string;
        ai_notes: string;
        txn_id: string;
        utr: string;
        created_at: string;
        approved_at: string | null;
        student_name: string;
        class_name: string;
      }[],
    };
  });

export const submitPayment = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; submissionId: string; base64: string; mime: string; amount: number; month: string }) => paymentInput.parse(d))
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: existing, error: lookupError } = await db().from('payments').select('id').eq('student_id', st.id).eq('submission_id', data.submissionId).maybeSingle();
    if (lookupError) throw new Error('Could not check payment; retry safely.');
    if (existing) return { id: existing.id as string, duplicate: true };
    const path = await uploadBase64("receipts", data.base64, data.mime);
    const { data: saved, error } = await db().from('payments').insert({
      submission_id: data.submissionId, student_id: st.id, student_name: st.name,
      class_name: st.class_name, amount: data.amount, month_label: data.month,
      screenshot_path: path, ai_verdict: 'unchecked', ai_notes: 'Awaiting receipt analysis / Admin review',
    }).select('id').single();
    if (error) {
      await db().storage.from(BUCKET).remove([path]);
      if (error.code === '23505') {
        const { data: duplicate } = await db().from('payments').select('id').eq('student_id', st.id).eq('submission_id', data.submissionId).maybeSingle();
        if (duplicate) return { id: duplicate.id as string, duplicate: true };
      }
      throw new Error('Could not save payment; screenshot will retry.');
    }
    return { id: saved.id as string, duplicate: false };
  });

export const analyzePayment = createServerFn({ method: 'POST' })
  .inputValidator((d: { token: string; id: string }) => d)
  .handler(async ({ data }) => {
    const st = await studentFrom(data.token);
    const { data: payment, error } = await db().from('payments').select('*').eq('id', data.id).eq('student_id', st.id).maybeSingle();
    if (error || !payment) throw new Error('Payment not found');
    if (payment.status !== 'pending' || payment.ai_verdict !== 'unchecked' || !payment.screenshot_path) return { skipped: true };
    const { data: image, error: imageError } = await db().storage.from(BUCKET).download(payment.screenshot_path);
    if (imageError || !image) return { skipped: true };
    const bytes = new Uint8Array(await image.arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const base64 = btoa(binary);
    const amount = Number(payment.amount);
    let fields: ReceiptFields = {};
    let aiNotes = "";
    let verdict = "unreadable";
    try {
      const ai = await vidyaAI({
        system:
          "You are Vidya AI's PhonePe receipt OCR engine. Read the screenshot exactly and never guess values that are not visible.",
        prompt: `Extract these fields from the PhonePe/UPI transaction screenshot as JSON:
is_payment_receipt (boolean), status (e.g. "Transaction Successful"), paid_to (name under "Paid to"), banking_name (the "Banking Name" line, if shown), mobile (phone shown under payee, keep masking characters), transaction_id (PhonePe Transaction ID, starts with T), utr (UTR number digits), debited_account (e.g. "XXXXXX1234" or bank name), amount (number only), date_time (as shown). Use empty string for anything not visible.`,
        image: { mime: image.type || 'image/jpeg', base64 },
        json: true,
      });
      fields = extractJson<ReceiptFields>(ai.text);
      const { data: used } = await db().from("payments").select("txn_id, utr").neq("status", "rejected").neq('id', data.id).limit(2000);
      const u = (used ?? []) as { txn_id: string; utr: string }[];
      const res = assessReceipt(fields, amount, { txn: u.map((x) => x.txn_id).filter(Boolean), utr: u.map((x) => x.utr).filter(Boolean) });
      verdict = res.verdict;
      aiNotes = `[${ai.provider}] ` + res.notes.join(" · ");
    } catch (e) {
      aiNotes = "Vidya AI could not read this receipt: " + (e as Error).message;
    }
    const { error: updateError } = await db().from("payments").update({
      txn_id: String(fields.transaction_id ?? "").trim(),
      utr: String(fields.utr ?? "").replace(/\s/g, ""),
      paid_to: String(fields.paid_to ?? ""),
      banking_name: String(fields.banking_name ?? ""),
      debited_account: String(fields.debited_account ?? ""),
      paid_at: String(fields.date_time ?? ""),
      ai_amount: Number(String(fields.amount ?? "").replace(/[^\d.]/g, "")) || null,
      ai_verdict: verdict,
      ai_notes: aiNotes,
    }).eq('id', data.id).eq('student_id', st.id).eq('status', 'pending');
    if (updateError) throw new Error("Could not save receipt analysis");
    return { verdict, notes: aiNotes, fields };
  });

export const myNotifications = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const s = await requireRole(data.token, ["student", "teacher"]);
    const aud = s.role === "student" ? "students" : "teachers";
    const { data: rows } = await db().from("notifications").select("*").in("audience", ["all", aud]).order("created_at", { ascending: false }).limit(30);
    return (rows ?? []) as { id: string; title: string; body: string; created_at: string }[];
  });

export const signedSnapshot = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; path: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const [r] = await signRows([{ p: data.path }], ["p"]);
    return (r?.["p_signed"] as string | null | undefined) ?? null;
  });
