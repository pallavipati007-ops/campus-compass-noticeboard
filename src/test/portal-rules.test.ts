import { describe, it, expect } from "vitest";
import { sessionAutoApproved, shouldAutoSubmit, marksInput, SCHOOL_CLASSES, normalizeSchoolClass, matchesStudentKyc, matchesDevice, canEndOwnSession, resetSessionsInput, examClasses, examCoversClass, examWindow, canStartExam, canSeeExamRank, rankAttempts, parsePastedQuestions, examInput } from "../lib/portal-rules";
describe("School portal rules", () => {
  it("verified students do not wait for admin approval", () => expect(sessionAutoApproved("student")).toBe(true));
  it("teachers enter directly after password verification", () => expect(sessionAutoApproved("teacher")).toBe(true));
  it.each(SCHOOL_CLASSES)('matches registered class suffix for %s', className => {
    const identity = { name: 'ପରୀକ୍ଷା ଛାତ୍ର', phone: '9000000001', fatherName: 'ପରୀକ୍ଷା ପିତା', motherName: 'ପରୀକ୍ଷା ମାତା', dob: '2014-01-02', className };
    expect(matchesStudentKyc(identity, { ...identity, className: `${className} ଶ୍ରେଣୀ` })).toBe(true);
    expect(normalizeSchoolClass(`${className} ଶ୍ରେଣୀ`)).toBe(className);
  });
  it.each(['name', 'phone', 'fatherName', 'motherName', 'dob', 'className'] as const)('rejects a mismatch in %s', field => {
    const identity = { name: 'ପରୀକ୍ଷା ଛାତ୍ର', phone: '9000000001', fatherName: 'ପରୀକ୍ଷା ପିତା', motherName: 'ପରୀକ୍ଷା ମାତା', dob: '2014-01-02', className: 'ଦଶମ' };
    expect(matchesStudentKyc({ ...identity, [field]: field === 'phone' ? '9000000002' : 'ଭୁଲ' }, identity)).toBe(false);
  });
  it.each(['student', 'teacher'])('locks %s access to the verified device', role => {
    expect(matchesDevice(role, 'device-a', 'device-a')).toBe(true);
    expect(matchesDevice(role, 'device-a', 'device-b')).toBe(false);
    expect(matchesDevice(role, null, 'device-a')).toBe(false);
    expect(matchesDevice(role, 'device-a', null)).toBe(false);
  });
  it.each(['student', 'teacher'])('%s cannot end their own session', role => expect(canEndOwnSession(role)).toBe(false));
  it('allows only Admin to end their own session', () => expect(canEndOwnSession('admin')).toBe(true));
  it('requires a verified profile identifier for an individual reset', () => {
    expect(resetSessionsInput.safeParse({ token: 'a'.repeat(64), scope: 'one' }).success).toBe(false);
    expect(resetSessionsInput.safeParse({ token: 'a'.repeat(64), scope: 'one', subjectId: '11111111-1111-4111-8111-111111111111' }).success).toBe(true);
  });
  it("second proctor violation auto-submits", () => { expect(shouldAutoSubmit(1)).toBe(false); expect(shouldAutoSubmit(2)).toBe(true); });
  it("applies one full mark to every student's secured mark", () => {
    const input = { token: "x".repeat(64), examName: "School exam", subject: "Maths", maxMarks: 100, rows: [{ studentId: "11111111-1111-4111-8111-111111111111", obtained: 80 }, { studentId: "22222222-2222-4222-8222-222222222222", obtained: 101 }] };
    expect(marksInput.safeParse(input).success).toBe(false);
    const second = input.rows[1];
    if (!second) throw new Error("Second mark missing");
    second.obtained = 90;
    expect(marksInput.parse(input).maxMarks).toBe(100);
  });
});

const NOW = new Date("2026-12-08T10:00:00Z");
const iso = (hours: number) => new Date(NOW.getTime() + hours * 3600_000).toISOString();

describe("Online exam window, classes and languages", () => {
  it("uses the multi-class list and falls back to the single class it was made with", () => {
    expect(examClasses({ class_name: "ଦଶମ", class_names: ["ଦଶମ", "ନବମ"] })).toEqual(["ଦଶମ", "ନବମ"]);
    expect(examClasses({ class_name: "ଦଶମ", class_names: [] })).toEqual(["ଦଶମ"]);
    expect(examClasses({ class_name: "ଦଶମ", class_names: null })).toEqual(["ଦଶମ"]);
  });
  it("covers a student's class with or without the ଶ୍ରେଣୀ suffix", () => {
    const exam = { class_name: "ଦଶମ", class_names: ["ଦଶମ", "ନବମ"] };
    expect(examCoversClass(exam, "ଦଶମ")).toBe(true);
    expect(examCoversClass(exam, "ଦଶମ ଶ୍ରେଣୀ")).toBe(true);
    expect(examCoversClass(exam, "ଅଷ୍ଟମ")).toBe(false);
    expect(examCoversClass({ class_name: "ଦଶମ", class_names: [] }, "ଦଶମ")).toBe(true);
  });
  it("sits an exam only inside its open window", () => {
    const exam = { opens_at: iso(-1), closes_at: iso(1) };
    expect(examWindow(exam, NOW)).toBe("open");
    expect(examWindow({ ...exam, opens_at: iso(1) }, NOW)).toBe("upcoming");
    expect(examWindow({ ...exam, closes_at: iso(-1) }, NOW)).toBe("closed");
    expect(examWindow({ opens_at: null, closes_at: null }, NOW)).toBe("open");
    expect(canStartExam(exam, NOW)).toBe(true);
    expect(canStartExam({ ...exam, closes_at: iso(-1) }, NOW)).toBe(false);
    expect(canSeeExamRank({ ...exam, closes_at: iso(-1) }, NOW)).toBe(true);
    expect(canSeeExamRank(exam, NOW)).toBe(false);
  });
  it("ranks best score first, ties together, earliest submission first", () => {
    const ranked = rankAttempts([
      { score: 2, total: 4, submitted_at: iso(0) },
      { score: 4, total: 4, submitted_at: iso(2) },
      { score: 4, total: 4, submitted_at: iso(1) },
    ]);
    expect(ranked.map((r) => [r.score, r.rank])).toEqual([[4, 1], [4, 1], [2, 3]]);
    expect(ranked.map((r) => r.submitted_at)).toEqual([iso(1), iso(2), iso(0)]);
  });
  it("reads a pasted question paper into editable cards", () => {
    const cards = parsePastedQuestions(
      "ଗଣିତ ପରୀକ୍ଷା\n1. ୨ + ୩ କେତେ?\nA. ୪\nB. ୫\nC. ୬\nD. ୭\nଉତ୍ତର: B\n2) What is the square root of 16?\n(a) 2\n(b) 3\n(c) 4\n(d) 6\nAnswer: c",
    );
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({ question: "୨ + ୩ କେତେ?", options: ["୪", "୫", "୬", "୭"], correct_index: 1 });
    expect(cards[1]).toMatchObject({ question: "What is the square root of 16?", options: ["2", "3", "4", "6"], correct_index: 2 });
  });
  it("leaves missing options blank and keeps a question without an answer marker at option A", () => {
    const [card] = parsePastedQuestions("1. 5 x 4?\nA. 20\nB. 9");
    expect(card?.options).toEqual(["20", "9", "", ""]);
    expect(card?.correct_index).toBe(0);
  });
  it("accepts a four-language exam for two classes and rejects a window that closes before it opens", () => {
    const base = {
      token: "x".repeat(64), title: "ଗଣିତ ଅନ୍‌ଲାଇନ୍ ପରୀକ୍ଷା", className: "ଦଶମ", subject: "ଗଣିତ", duration: 20,
      classNames: ["ଦଶମ", "ନବମ"], languages: ["or", "en", "hi", "sa"], questionLang: "or",
      questions: [{ question: "୨ + ୩?", options: ["୪", "୫", "୬", "୭"], correct_index: 1, diagram_note: "" }],
    };
    expect(examInput.safeParse({ ...base, opensAt: iso(-1), closesAt: iso(1) }).success).toBe(true);
    expect(examInput.safeParse({ ...base, opensAt: iso(1), closesAt: iso(-1) }).success).toBe(false);
    expect(examInput.safeParse({ ...base, questionLang: "sa", languages: ["or", "en"] }).success).toBe(false);
    expect(examInput.safeParse({ ...base, classNames: ["ଅଷ୍ଟମ"] }).success).toBe(false);
  });
});