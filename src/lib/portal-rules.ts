import { z } from "zod";

export const sessionAutoApproved = (role: string) => role === "admin" || role === "student" || role === "teacher";
export const shouldAutoSubmit = (violations: number, limit = 2) =>
  violations >= Math.max(1, Math.min(10, limit));
export const marksInput = z.object({
  token: z.string().min(20), examName: z.string().trim().min(1).max(120),
  subject: z.string().trim().min(1).max(120), maxMarks: z.number().positive().max(1000),
  rows: z.array(z.object({ studentId: z.string().uuid(), obtained: z.number().min(0) })).min(1).max(500),
}).superRefine((d, ctx) => {
  if (d.rows.some((r) => r.obtained > d.maxMarks)) ctx.addIssue({ code: "custom", message: "Secured marks cannot exceed full marks" });
});

/** The four languages an online exam can be offered in. */
export const EXAM_LANGUAGES = [
  { key: "or", label: "ଓଡ଼ିଆ" },
  { key: "en", label: "English" },
  { key: "hi", label: "हिन्दी" },
  { key: "sa", label: "संस्कृतम्" },
] as const;
export type ExamLang = (typeof EXAM_LANGUAGES)[number]["key"];
export const EXAM_LANG_KEYS = EXAM_LANGUAGES.map((l) => l.key) as ExamLang[];
export const examLangLabel = (key: string) => EXAM_LANGUAGES.find((l) => l.key === key)?.label ?? key;

const examLang = z.enum(["or", "en", "hi", "sa"]);
const windowTime = z.string().datetime({ offset: true }).nullable();

export const examInput = z.object({
  token: z.string().min(20), title: z.string().trim().min(1).max(150), className: z.string().min(1).max(80),
  subject: z.string().trim().min(1).max(100), duration: z.number().int().min(1).max(180),
  classNames: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  languages: z.array(examLang).min(1).max(4), questionLang: examLang,
  maxUfmAlerts: z.number().int().min(1).max(10).default(2),
  opensAt: windowTime.optional(), closesAt: windowTime.optional(),
  questions: z.array(z.object({ question: z.string().trim().min(1).max(4000), options: z.array(z.string().trim().min(1).max(1000)).length(4), correct_index: z.number().int().min(0).max(3), diagram_note: z.string().max(2000) })).min(1).max(200),
}).superRefine((d, ctx) => {
  if (d.opensAt && d.closesAt && Date.parse(d.opensAt) >= Date.parse(d.closesAt))
    ctx.addIssue({ code: "custom", path: ["closesAt"], message: "The exam must close after it opens" });
  if (!d.classNames.includes(d.className)) ctx.addIssue({ code: "custom", path: ["classNames"], message: "Pick at least one class" });
  if (!d.languages.includes(d.questionLang)) ctx.addIssue({ code: "custom", path: ["questionLang"], message: "The written language must be one of the offered languages" });
});

export type StudentIdentity = { name: string; phone: string; fatherName: string; motherName: string; className: string; dob: string };
export const normalizePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);
const normalizeName = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
export const SCHOOL_CLASSES = ['ଅରୁଣ', 'ଉଦୟ', 'କିରଣ', 'ପ୍ରଥମ', 'ଦ୍ୱିତୀୟ', 'ତୃତୀୟ', 'ଚତୁର୍ଥ', 'ପଞ୍ଚମ', 'ଷଷ୍ଠ', 'ସପ୍ତମ', 'ଅଷ୍ଟମ', 'ନବମ', 'ଦଶମ'] as const;
export function normalizeSchoolClass(value: string) {
  return normalizeName(value).replace(/\s*ଶ୍ରେଣୀ\s*$/, '').trim();
}
export const canEndOwnSession = (role: string) => role === 'admin';
export const resetSessionsInput = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  scope: z.enum(['all', 'student', 'teacher', 'one']),
  subjectId: z.string().uuid().optional(),
}).refine(d => d.scope !== 'one' || Boolean(d.subjectId), { message: 'Select a profile to reset' });
export function matchesStudentKyc(input: StudentIdentity, student: StudentIdentity) {
  return normalizePhone(input.phone).length === 10 && normalizePhone(input.phone) === normalizePhone(student.phone)
    && input.dob === student.dob
    && Boolean(normalizeSchoolClass(input.className)) && normalizeSchoolClass(input.className) === normalizeSchoolClass(student.className)
    && (["name", "fatherName", "motherName"] as const).every(key => Boolean(normalizeName(input[key])) && normalizeName(input[key]) === normalizeName(student[key]));
}
export const matchesDevice = (role: string, bound: string | null, current: string | null) => role === "admin" || Boolean(bound && current && bound === current);

/** Classes an exam is set for: the multi-class list, or the single class it was created with. */
export function examClasses(exam: { class_name?: string | null; class_names?: string[] | null }): string[] {
  const list = (exam.class_names ?? []).map((c) => String(c).trim()).filter(Boolean);
  if (list.length) return list;
  const single = (exam.class_name ?? "").trim();
  return single ? [single] : [];
}

/** True when the student's class is one of the exam's classes, ignoring the ଶ୍ରେଣୀ suffix. */
export function examCoversClass(exam: { class_name?: string | null; class_names?: string[] | null }, className: string) {
  const wanted = normalizeSchoolClass(className);
  if (!wanted) return false;
  return examClasses(exam).some((c) => normalizeSchoolClass(c) === wanted);
}

export type ExamWindow = "upcoming" | "open" | "closed";

/** Where an exam sits in its open/close window. An exam with no times is always open. */
export function examWindow(exam: { opens_at?: string | null; closes_at?: string | null }, now: Date = new Date()): ExamWindow {
  const opens = exam.opens_at ? Date.parse(exam.opens_at) : null;
  const closes = exam.closes_at ? Date.parse(exam.closes_at) : null;
  if (opens !== null && now.getTime() < opens) return "upcoming";
  if (closes !== null && now.getTime() > closes) return "closed";
  return "open";
}

/** A student may only sit an exam while its window is open. */
export const canStartExam = (exam: { opens_at?: string | null; closes_at?: string | null }, now: Date = new Date()) => examWindow(exam, now) === "open";

/** Rankings and result review are released only once the window has closed. */
export const canSeeExamRank = (exam: { opens_at?: string | null; closes_at?: string | null }, now: Date = new Date()) => examWindow(exam, now) === "closed";

export type RankableAttempt = { score: number; total: number; submitted_at: string };

/** Sorts attempts best score first, earliest submission breaking a tie, and gives equal scores the same rank. */
export function rankAttempts<T extends RankableAttempt>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.score - a.score || Date.parse(a.submitted_at) - Date.parse(b.submitted_at));
  let rank = 0;
  let previousScore: number | null = null;
  return sorted.map((row, i) => {
    if (previousScore === null || previousScore !== row.score) rank = i + 1;
    previousScore = row.score;
    return { ...row, rank };
  });
}

export type PastedQuestion = { question: string; options: string[]; correct_index: number; diagram_note: string };

const OPTION_LETTERS = ["A", "B", "C", "D"];
const answerIndex = (token: string) => {
  const letter = token.trim().charAt(0).toUpperCase();
  const byLetter = OPTION_LETTERS.indexOf(letter);
  if (byLetter >= 0) return byLetter;
  const digit = Number(token.trim());
  return digit >= 1 && digit <= 4 ? digit - 1 : 0;
};

/**
 * Reads a question paper pasted as plain text into editable question cards.
 * Recognises "1." / "1)" question starts, "A." / "(a)" / "B -" option lines and
 * an "Answer: B" (also Odia ଉତ୍ତର / Hindi उत्तर) marker. Missing options are left
 * blank for the teacher to fill in.
 */
export function parsePastedQuestions(text: string): PastedQuestion[] {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const out: PastedQuestion[] = [];
  let current: PastedQuestion | null = null;
  const flush = () => {
    if (current && current.question.trim()) out.push({ ...current, options: Array.from({ length: 4 }, (_, i) => current!.options[i] ?? "") });
    current = null;
  };
  for (const line of lines) {
    const answer = line.match(/^(?:answer|ans|ଉତ୍ତର|उत्तर)\s*[:\-–]\s*([A-Da-d1-4])\b/i);
    if (answer && current) { current.correct_index = answerIndex(answer[1] ?? ""); continue; }
    const option = line.match(/^\(?([A-Da-d])\s*[.)\]:\-]\s*(.+)$/);
    if (option && current) { current.options.push(option[2] ?? ""); continue; }
    const start = line.match(/^\d{1,3}\s*[.)\]:\-]\s*(.+)$/);
    if (start) { flush(); current = { question: start[1] ?? "", options: [], correct_index: 0, diagram_note: "" }; continue; }
    if (current) current.question = `${current.question}\n${line}`;
  }
  flush();
  return out.filter((q) => q.question.trim().length > 0);
}
