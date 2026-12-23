import { createServerFn } from "@tanstack/react-start";
import { db, requireRole } from "./core.server";
import { marksInput, examInput, rankAttempts, examLangLabel, type ExamLang } from "./portal-rules";
import { vidyaAI, extractJson } from "./vidya-ai.server";

export type OcrQuestion = { question: string; options: string[]; correct_index: number; diagram_note: string };
export type OcrAdmission = {
  name: string;
  class_name: string;
  phone: string;
  father_name: string;
  mother_name: string;
  dob: string;
  blood_group: string;
};

/** Vidya AI Offline OCR: photo of handwritten questions or admission form -> structured data. */
export const ocrScan = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; base64: string; mime: string; mode: "questions" | "admission"; subject?: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    if (!/^image\//.test(data.mime) || data.base64.length > 8_000_000) throw new Error("Please upload a clear photo");
    if (data.mode === "questions") {
      const ai = await vidyaAI({
        system:
          "You are Vidya AI's OCR & diagram builder for an Odia-medium school. Read handwritten or printed exam questions (Odia, English, Sanskrit, Hindi or maths) exactly as written.",
        prompt: `Convert every question in this photo into digital multiple-choice question cards. Return JSON: {"questions":[{"question": string, "options": [4 strings], "correct_index": 0-3, "diagram_note": string}]}.
Rules: keep the original language/script. If the paper shows options, copy them; if not, create 4 sensible options with exactly one correct answer. If the question has a diagram/figure, describe it in diagram_note (e.g. "Right triangle ABC, angle B = 90°, AB = 3 cm, BC = 4 cm"), else "". ${data.subject ? "Subject: " + data.subject : ""}`,
        image: { mime: data.mime, base64: data.base64 },
        json: true,
      });
      const parsed = extractJson<{ questions?: OcrQuestion[] }>(ai.text);
      const questions = (parsed.questions ?? [])
        .filter((q) => q && q.question)
        .map((q) => ({
          question: String(q.question),
          options: (Array.isArray(q.options) ? q.options : []).map(String).slice(0, 6),
          correct_index: Math.max(0, Math.min(5, Number(q.correct_index) || 0)),
          diagram_note: String(q.diagram_note ?? ""),
        }));
      return { provider: ai.provider, questions, admission: null as OcrAdmission | null };
    }
    const ai = await vidyaAI({
      system: "You are Vidya AI's OCR engine reading handwritten school admission forms (Odia or English).",
      prompt: `Read this admission form and return JSON with keys: name, class_name (one of: aruna, udaya, kirana, 1,2,3,4,5,6,7,8,9,10), phone (10 digits), father_name, mother_name, dob (YYYY-MM-DD), blood_group (like B+). Use "" for anything not readable. Do not include address.`,
      image: { mime: data.mime, base64: data.base64 },
      json: true,
    });
    const a = extractJson<Partial<OcrAdmission>>(ai.text);
    return {
      provider: ai.provider,
      questions: [] as OcrQuestion[],
      admission: {
        name: String(a.name ?? ""),
        class_name: String(a.class_name ?? ""),
        phone: String(a.phone ?? "").replace(/\D/g, "").slice(-10),
        father_name: String(a.father_name ?? ""),
        mother_name: String(a.mother_name ?? ""),
        dob: /^\d{4}-\d{2}-\d{2}$/.test(String(a.dob ?? "")) ? String(a.dob) : "",
        blood_group: String(a.blood_group ?? ""),
      },
    };
  });

/** Vidya AI Core Generator: Generates mixed questions for Offline paper or MCQ for Online exams */
export const staffAiGenerateQuestions = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      token: string;
      subject: string;
      className: string;
      topic: string;
      count?: number;
      mode?: "mcq" | "mixed";
    }) => d,
  )
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    if (!data.topic.trim()) throw new Error("ଦୟାକରି ବିଷୟ ବା ଅଧ୍ୟାୟର ନାମ ଲେଖନ୍ତୁ।");
    const count = Math.min(20, Math.max(2, data.count ?? 5));
    const isMcq = data.mode !== "mixed";

    const prompt = isMcq
      ? `Generate ${count} curriculum-appropriate multiple-choice questions (MCQ) for Class: "${data.className}", Subject: "${data.subject}", Topic: "${data.topic}".
All questions, options and explanations MUST be in clear Odia language (or English if the subject is English).
Return JSON: {"questions":[{"question": string, "options": [4 strings], "correct_index": 0-3, "diagram_note": string}]}.`
      : `Generate ${count} balanced exam questions for Class: "${data.className}", Subject: "${data.subject}", Topic: "${data.topic}".
Include:
- Section A: Multiple choice questions (1 mark each, 4 options).
- Section B: Short answer conceptual questions (2 or 3 marks each).
- Section C: Long answer questions (5 marks each, with an optional alternative question 'orText').
All questions MUST be in standard Odia language (or English for English subject).
Return JSON: {"questions":[{"section": "A"|"B"|"C", "text": string, "marks": number, "options": [4 strings], "orText": string}]}.`;

    const ai = await vidyaAI({
      system:
        "You are Vidya AI, the official academic intelligence engine of Sri Saraswati Sisu Vidya Mandir, Sankhula. You craft pedagogically sound, error-free school questions following Odisha BSE curriculum in Odia.",
      prompt,
      json: true,
    });

    return { provider: ai.provider, raw: ai.text };
  });

/** Vidya AI Sunday Weekly Notes Generator (1 A4 page per class) */
export const staffGenerateWeeklyNotes = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; className: string; subject: string; topic: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    if (!data.topic.trim()) throw new Error("ଦୟାକରି ସାପ୍ତାହିକ ପାଠର ନାମ ଲେଖନ୍ତୁ।");

    const ai = await vidyaAI({
      system:
        "You are Vidya AI generating 1-page A4 Weekly Study & Revision Notes (ସାପ୍ତାହିକ ଅଧ୍ୟୟନ ପତ୍ରିକା) for students of Sri Saraswati Sisu Vidya Mandir, Sankhula in Odia.",
      prompt: `Create a concise, rich 1-page weekly study note for Class: ${data.className}, Subject: ${data.subject}, Topic: "${data.topic}".
Structure the note into these 4 sections in Odia:
1. ମୁଖ୍ୟ ଶିକ୍ଷଣୀୟ ବିଷୟ (Core Concepts - 4 bullet points)
2. ମନେରଖିବା ସୂତ୍ର ଓ ନିୟମ (Key Formulas & Definitions)
3. ଆଦର୍ଶ ପ୍ରଶ୍ନୋତ୍ତର (1 Important Solved Question & Answer)
4. ରବିବାର ଅଭ୍ୟାସ ପ୍ରଶ୍ନ (3 Practice Questions for Students)
End with: '॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥'`,
    });

    return { provider: ai.provider, note: ai.text };
  });

/** Save OCR/manual questions into the bank (optionally attached to an exam). */
export const saveQuestions = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { token: string; examId?: string | null; className: string; subject: string; lang?: ExamLang; questions: OcrQuestion[] }) => d,
  )
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    const rows = data.questions.slice(0, 200).map((q, i) => ({
      exam_id: data.examId || null,
      class_name: data.className,
      subject: data.subject,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      diagram_note: q.diagram_note ?? "",
      source: "ocr",
      sort_order: i,
      lang: data.lang ?? "or",
    }));
    const { error } = await db().from("questions").insert(rows);
    if (error) throw new Error(error.message);
    return { saved: rows.length };
  });

export type StaffExam = {
  id: string; title: string; class_name: string; class_names: string[]; subject: string;
  duration_min: number; is_active: boolean; opens_at: string | null; closes_at: string | null; languages: string[];
};

export const staffExams = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    const { data: rows } = await db().from("exams").select("*").order("created_at", { ascending: false });
    return (rows ?? []) as StaffExam[];
  });

export const staffStudents = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; className: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    const { data: rows } = await db().from("students").select("id,name,roll_no,class_name").eq("class_name", data.className).order("name");
    return (rows ?? []) as { id: string; name: string; roll_no: string; class_name: string }[];
  });

export const staffSaveMarks = createServerFn({ method: "POST" })
  .inputValidator((d) => marksInput.parse(d))
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    if (!data.examName.trim() || !data.subject.trim()) throw new Error("Exam name and subject are required");
    const ids = data.rows.map((r) => r.studentId);
    await db().from("marks").delete().in("student_id", ids).eq("exam_name", data.examName.trim()).eq("subject", data.subject.trim());
    const rows = data.rows
      .filter((r) => Number.isFinite(r.obtained))
      .map((r) => ({
        student_id: r.studentId,
        exam_name: data.examName.trim(),
        subject: data.subject.trim(),
        max_marks: data.maxMarks,
        obtained: Math.max(0, Math.min(data.maxMarks, r.obtained)),
      }));
    if (rows.length) {
      const { error } = await db().from("marks").insert(rows);
      if (error) throw new Error(error.message);
    }
    return { saved: rows.length };
  });

export const staffClasses = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    const { data: rows, error } = await db().from("students").select("class_name");
    if (error) throw new Error("Could not load classes");
    return [...new Set((rows ?? []).map((r: { class_name: string }) => r.class_name))] as string[];
  });

export const staffCreateExam = createServerFn({ method: "POST" })
  .inputValidator((d) => examInput.parse(d))
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    const { data: exam, error } = await db().from("exams").insert({
      title: data.title,
      class_name: data.classNames[0] ?? data.className,
      class_names: data.classNames,
      subject: data.subject,
      duration_min: data.duration,
      is_active: false,
      mode: "sadharana",
      opens_at: data.opensAt ?? null,
      closes_at: data.closesAt ?? null,
      max_ufm_alerts: data.maxUfmAlerts,
      languages: data.languages,
    }).select("id").single();
    if (error || !exam) throw new Error("Could not create exam");
    const { error: qe } = await db().from("questions").insert(
      data.questions.map((q, i) => ({ ...q, exam_id: exam.id, class_name: data.classNames[0] ?? data.className, subject: data.subject, sort_order: i, source: "manual", lang: data.questionLang })),
    );
    if (qe) { await db().from("exams").delete().eq("id", exam.id); throw new Error("Could not save questions"); }
    const { error: publishError } = await db().from("exams").update({ is_active: true }).eq("id", exam.id);
    if (publishError) throw new Error("Exam saved as draft but could not publish");
    return { id: exam.id as string };
  });

/** Vidya AI writes the same paper in another offered language so students can choose it. */
export const staffTranslateQuestions = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string; to: ExamLang }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    const { data: exam } = await db().from("exams").select("id,languages").eq("id", data.examId).maybeSingle();
    if (!exam) throw new Error("Exam not found");
    if (!(((exam.languages ?? []) as string[]).includes(data.to))) throw new Error("This exam is not offered in that language");
    const { data: source } = await db().from("questions").select("sort_order,question,options,correct_index,diagram_note,lang,class_name,subject").eq("exam_id", exam.id).order("sort_order");
    const rows = (source ?? []) as { sort_order: number; question: string; options: string[]; correct_index: number; diagram_note: string; lang: string; class_name: string; subject: string }[];
    if (!rows.length) throw new Error("This exam has no questions to translate yet");
    const from = rows[0]?.lang ?? "or";
    const ai = await vidyaAI({
      system: "You are Vidya AI translating a school exam question paper into another language for young students of an Odisha primary school.",
      prompt: `Translate every question and all four of its options into ${examLangLabel(data.to)}. Keep the question order, keep numbers, formulas and names unchanged, and keep the meaning of each option. Return JSON: {"questions":[{"sort_order": number, "question": string, "options": [4 strings], "diagram_note": string}]}.
Questions (currently in ${examLangLabel(from)}): ${JSON.stringify(rows.map((r) => ({ sort_order: r.sort_order, question: r.question, options: r.options, diagram_note: r.diagram_note })))}`,
      json: true,
    });
    const parsed = extractJson<{ questions?: { sort_order: number; question: string; options: string[]; diagram_note: string }[] }>(ai.text);
    const translated = (parsed.questions ?? []).filter((q) => q && q.question);
    if (!translated.length) throw new Error("Vidya AI could not translate this paper; please try again");
    await db().from("questions").delete().eq("exam_id", exam.id).eq("lang", data.to);
    const insert = translated.map((q) => {
      const origin = rows.find((r) => r.sort_order === q.sort_order) ?? rows[0];
      return {
        exam_id: exam.id,
        class_name: origin?.class_name ?? "",
        subject: origin?.subject ?? "",
        question: String(q.question),
        options: (Array.isArray(q.options) ? q.options : []).map(String).slice(0, 4),
        correct_index: Number(origin?.correct_index ?? 0),
        diagram_note: String(q.diagram_note ?? origin?.diagram_note ?? ""),
        source: "ai",
        sort_order: Number(q.sort_order ?? origin?.sort_order ?? 0),
        lang: data.to,
      };
    });
    const { error } = await db().from("questions").insert(insert);
    if (error) throw new Error("Could not save the translated paper");
    return { saved: insert.length, provider: ai.provider };
  });

export const staffNotice = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; title: string; body: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    if (!data.title.trim() || !data.body.trim() || data.body.length > 4000) throw new Error("Enter a title and message");
    const { error } = await db().from("notices").insert({ title_en: data.title.slice(0,200), title_or: data.title.slice(0,200), body: data.body });
    if (error) throw new Error("Could not publish notice");
    return { ok: true };
  });

export const staffResults = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    const { data: rows, error } = await db().from("exam_attempts").select("id,score,total,status,violation,submitted_at,student_id,students(name,class_name)").eq("exam_id", data.examId);
    if (error) throw new Error("Could not load results");
    const attempts = (rows ?? []) as { id: string; score: number; total: number; status: string; violation: string; submitted_at: string; student_id: string; students: { name: string; class_name: string } | null }[];
    return rankAttempts(attempts);
  });
export const staffDeleteExam = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["teacher", "admin"]);
    if (!data.examId) throw new Error("Exam ID is required");
    await db().from("questions").delete().eq("exam_id", data.examId);
    await db().from("exam_attempts").delete().eq("exam_id", data.examId);
    await db().from("exam_runs").delete().eq("exam_id", data.examId);
    const { error } = await db().from("exams").delete().eq("id", data.examId);
    if (error) throw new Error("Could not delete exam");
    return { ok: true };
  });


/** Admin: Clean heavy exam photo snapshots to keep storage 100% clean */
export const staffCleanExamStorage = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; examId?: string }) => d)
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    let query = db().from("exam_attempts").update({ snapshot_path: null });
    if (data.examId) {
      query = query.eq("exam_id", data.examId);
    }
    const { error } = await query;
    if (error) throw new Error("Could not clean storage");
    return { ok: true };
  });
