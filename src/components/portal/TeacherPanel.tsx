import { StaffChat } from "@/components/portal/StaffChat";
import { DailyAttendance } from "./DailyAttendance";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, Trash2, ScanLine, ClipboardPaste, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { staffClasses, staffStudents, staffSaveMarks, staffCreateExam, staffExams, staffNotice, staffResults, staffTranslateQuestions, ocrScan, type OcrQuestion } from "@/lib/staff.functions";
import { compressImage, errMsg } from "@/lib/files";
import { getTeacherLeaves, applyTeacherLeave } from "@/lib/teacher-leave.functions";
import { EXAM_LANGUAGES, examLangLabel, parsePastedQuestions, type ExamLang } from "@/lib/portal-rules";

const blank = (): OcrQuestion => ({ question: "", options: ["", "", "", ""], correct_index: 0, diagram_note: "" });
const toIso = (value: string) => (value ? new Date(value).toISOString() : null);
const fromIso = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 16) : "");

export function TeacherPanel({ token, teacherName = "ଶିକ୍ଷକ / ଶିକ୍ଷୟିତ୍ରୀ" }: { token: string; teacherName?: string }) {
  const [tab, setTab] = useState("attendance");
  const [className, setClass] = useState("");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [full, setFull] = useState(100);
  const [duration, setDuration] = useState(30);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [questions, setQuestions] = useState<OcrQuestion[]>([blank()]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [examId, setExam] = useState("");
  const [classNames, setClassNames] = useState<string[]>([]);
  const [languages, setLanguages] = useState<ExamLang[]>(["or", "en"]);
  const [questionLang, setQuestionLang] = useState<ExamLang>("or");
  const [opensAt, setOpens] = useState("");
  const [closesAt, setCloses] = useState("");
  const [leaveFrom, setLeaveFrom] = useState("");
  const [leaveTo, setLeaveTo] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const leaves = useQuery({ queryKey: ["teacher-leaves", token], queryFn: () => getTeacherLeaves({ data: { token } }), enabled: tab === "leave" });
  const sendLeave = useServerFn(applyTeacherLeave);
  const [paste, setPaste] = useState("");
  const qc = useQueryClient();
  const save = useServerFn(staffSaveMarks);
  const create = useServerFn(staffCreateExam);
  const scan = useServerFn(ocrScan);
  const publish = useServerFn(staffNotice);
  const translate = useServerFn(staffTranslateQuestions);
  const classes = useQuery({ queryKey: ["staff-classes", token], queryFn: () => staffClasses({ data: { token } }) });
  const students = useQuery({ queryKey: ["roster", token, className], queryFn: () => staffStudents({ data: { token, className } }), enabled: !!className });
  const exams = useQuery({ queryKey: ["staff-exams", token], queryFn: () => staffExams({ data: { token } }) });
  const results = useQuery({ queryKey: ["staff-results", token, examId], queryFn: () => staffResults({ data: { token, examId } }), enabled: !!examId });
  const selected = exams.data?.find((e) => e.id === examId) ?? null;
  async function action(fn: () => Promise<unknown>) { setBusy(true); try { await fn(); toast.success("ସଫଳତାର ସହ ସେଭ୍ ହେଲା"); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } }
  const update = (i: number, value: Partial<OcrQuestion>) => setQuestions(q => q.map((x, j) => i === j ? { ...x, ...value } : x));
  const toggleClass = (c: string) => setClassNames(l => l.includes(c) ? l.filter(x => x !== c) : [...l, c]);
  const toggleLang = (k: ExamLang) => setLanguages(l => l.includes(k) ? l.filter(x => x !== k) : [...l, k]);
  const writeLang: ExamLang = languages.includes(questionLang) ? questionLang : languages[0] ?? "or";
  const readPaste = () => {
    const cards = parsePastedQuestions(paste);
    if (!cards.length) { toast.error("ପ୍ରଶ୍ନ ପଢ଼ିବା ସମ୍ଭବ ହେଲାନାହିଁ। ପ୍ରତ୍ୟେକ ପ୍ରଶ୍ନ ଆରମ୍ଭରେ ନମ୍ବର ଦିଅନ୍ତୁ।"); return; }
    setQuestions(cards.map(c => ({ ...c, options: Array.from({ length: 4 }, (_, i) => c.options[i] ?? "") })));
    toast.success(`${cards.length} ଟି ପ୍ରଶ୍ନ ଯୋଡ଼ାଗଲା`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          ["attendance", "Daily Attendance (ହାଜିରା)"],
          ["marks", "School marks (ମାର୍କ ଏଣ୍ଟ୍ରି)"],
          ["leave", "Leave (ଛୁଟି ଆବେଦନ)"],
          ["exam", "Create exam (ନୂଆ ପରୀକ୍ଷା)"],
          ["roster", "Class roster (ଛାତ୍ର ତାଲିକା)"],
          ["results", "Exam results (ଫଳାଫଳ)"],
          ["notice", "Notice (ବିଜ୍ଞପ୍ତି)"],
          ["staff_chat", "Staff Chat (ଶିକ୍ଷକ ଆଲୋଚନା)"],
        ].map(([id, label]) => (
          <Button key={id} variant={tab === id ? "default" : "outline"} onClick={() => setTab(id ?? "attendance")}>
            {label}
          </Button>
        ))}
      </div>

      {(tab === "marks" || tab === "roster") && (
        <label className="block max-w-md font-semibold">
          ଶ୍ରେଣୀ ବାଛନ୍ତୁ
          <select className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={className} onChange={e => { setClass(e.target.value); setMarks({}); }}>
            <option value="">Select class</option>
            {classes.data?.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
      )}

      {classes.error && <p role="alert" className="text-destructive">Could not load classes.</p>}

            {tab === "marks" && (
        <form className="space-y-5" onSubmit={e => { e.preventDefault(); const rows = (students.data ?? []).filter(s => marks[s.id]?.trim()).map(s => ({ studentId: s.id, obtained: Number(marks[s.id]) })); if (!rows.length) { toast.error("ଅତିକମରେ ଜଣେ ଛାତ୍ରଙ୍କର ମାର୍କ ଦିଅନ୍ତୁ।"); return; } void action(() => save({ data: { token, examName: title, subject, maxMarks: full, rows } })); }}>
          
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="font-semibold text-sm">Exam name<Input required value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label className="font-semibold text-sm">Subject<Input required value={subject} onChange={e => setSubject(e.target.value)} /></label>
            <label className="font-semibold text-sm">Full marks<Input required type="number" min="1" max="1000" value={full} onChange={e => setFull(Number(e.target.value))} /></label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b"><th className="p-3">Student</th><th className="p-3">Roll</th><th className="p-3">Full mark</th><th className="p-3">Secured mark</th></tr></thead>
              <tbody>{students.data?.map(s => <tr key={s.id} className="border-b"><td className="p-3">{s.name}</td><td className="p-3">{s.roll_no || "—"}</td><td className="p-3">{full}</td><td className="p-3"><Input aria-label={`Secured marks for ${s.name}`} className="w-24" type="number" min="0" max={full} value={marks[s.id] ?? ""} onChange={e => setMarks({ ...marks, [s.id]: e.target.value })} /></td></tr>)}</tbody>
            </table>
          </div>
          <Button disabled={busy || !className} type="submit">Save class marks</Button>
        </form>
      )}

      {tab === "roster" && <div>{students.data?.map(s => <div className="border-b py-3" key={s.id}><b>{s.name}</b> · Roll {s.roll_no || "—"}</div>)}</div>}

      {tab === "exam" && (
        <form className="space-y-6" onSubmit={e => { e.preventDefault(); const picked = classNames.length ? classNames : className ? [className] : []; void action(async () => { await create({ data: { token, title, subject, duration, className: picked[0] ?? "", classNames: picked, languages, questionLang: writeLang, opensAt: toIso(opensAt), closesAt: toIso(closesAt), questions } }); setQuestions([blank()]); setPaste(""); qc.invalidateQueries({ queryKey: ["staff-exams"] }); }); }}>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="font-semibold text-sm">Exam title<Input required value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label className="font-semibold text-sm">Subject<Input required value={subject} onChange={e => setSubject(e.target.value)} /></label>
            <label className="font-semibold text-sm">Minutes<Input type="number" min="1" max="180" required value={duration} onChange={e => setDuration(Number(e.target.value))} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-semibold text-sm">Opens<Input type="datetime-local" value={opensAt} onChange={e => setOpens(e.target.value)} /></label>
            <label className="font-semibold text-sm">Closes<Input type="datetime-local" value={closesAt} onChange={e => setCloses(e.target.value)} /></label>
          </div>
          <fieldset className="border p-4 rounded-xl"><legend className="px-2 font-semibold">Classes taking this exam</legend><div className="flex flex-wrap gap-3">{classes.data?.map(c => <label key={c} className="flex items-center gap-2"><input type="checkbox" checked={classNames.includes(c)} onChange={() => toggleClass(c)} />{c}</label>)}</div>{!classes.data?.length && <p className="text-sm text-muted-foreground">No classes with students yet.</p>}</fieldset>
          <fieldset className="border p-4 rounded-xl"><legend className="px-2 font-semibold">Languages offered to students</legend><div className="flex flex-wrap gap-3">{EXAM_LANGUAGES.map(l => <label key={l.key} className="flex items-center gap-2"><input type="checkbox" checked={languages.includes(l.key)} onChange={() => toggleLang(l.key)} />{l.label}</label>)}</div><label className="mt-3 block max-w-xs font-semibold text-sm">Questions are written in<select className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={writeLang} onChange={e => setQuestionLang(e.target.value as ExamLang)}>{languages.map(k => <option key={k} value={k}>{examLangLabel(k)}</option>)}</select></label></fieldset>
          <label className="block"><span className="flex items-center gap-2 font-semibold"><ScanLine /> Scan question paper</span><Input type="file" accept="image/*" disabled={busy} onChange={async e => { const f = e.target.files?.[0]; if (!f) return; await action(async () => { const image = await compressImage(f); const r = await scan({ data: { token, ...image, mode: "questions", subject } }); if (!r.questions.length) throw new Error("No questions detected"); setQuestions(r.questions.map(q => ({ ...q, options: Array.from({ length: 4 }, (_, i) => q.options[i] ?? "") }))); }); }} /></label>
          <div className="space-y-3"><span className="flex items-center gap-2 font-semibold"><ClipboardPaste /> Paste question paper</span><Textarea aria-label="Paste question paper" className="min-h-32 font-mono text-sm" placeholder={"1. ୨ + ୩ କେତେ?\nA. ୪\nB. ୫\nC. ୬\nD. ୭\nଉତ୍ତର: B"} value={paste} onChange={e => setPaste(e.target.value)} /><Button type="button" variant="outline" disabled={busy || !paste.trim()} onClick={readPaste}>Read pasted paper</Button></div>
          {questions.map((q, i) => (
            <div key={i} className="space-y-3 border-b pb-6">
              <div className="flex items-center justify-between"><h3 className="font-bold">Question {i + 1}</h3><Button type="button" size="icon" variant="ghost" aria-label={`Delete question ${i + 1}`} onClick={() => setQuestions(questions.filter((_, j) => i !== j))}><Trash2 /></Button></div>
              <Textarea aria-label={`Question ${i + 1}`} required value={q.question} onChange={e => update(i, { question: e.target.value })} />
              <div className="grid gap-3 sm:grid-cols-2">{q.options.map((o, j) => <label key={j} className="flex items-center gap-2"><input type="radio" aria-label={`Correct answer ${String.fromCharCode(65 + j)} for question ${i + 1}`} name={`correct-${i}`} checked={q.correct_index === j} onChange={() => update(i, { correct_index: j })} /><Input required aria-label={`Option ${String.fromCharCode(65 + j)} for question ${i + 1}`} value={o} onChange={e => update(i, { options: q.options.map((v, k) => k === j ? e.target.value : v) })} /></label>)}</div>
              <Input placeholder="Diagram description (optional)" value={q.diagram_note} onChange={e => update(i, { diagram_note: e.target.value })} />
            </div>
          ))}
          <div className="flex gap-3"><Button type="button" variant="outline" onClick={() => setQuestions([...questions, blank()])}><Plus /> Add question</Button><Button type="submit" disabled={busy || !(classNames.length || className)}>Review complete · Publish exam</Button></div>
        </form>
      )}

      {tab === "results" && (
        <div className="space-y-6">
          <select aria-label="Exam results" className="h-10 max-w-full rounded-md border bg-background px-3 font-semibold" value={examId} onChange={e => setExam(e.target.value)}>
            <option value="">Select exam</option>
            {exams.data?.map(e => <option value={e.id} key={e.id}>{e.title} · {(e.class_names?.length ? e.class_names : [e.class_name]).join(", ")}</option>)}
          </select>
          {selected && (
                        <div className="border p-4 rounded-xl">
                          
              <p className="flex items-center gap-2 font-semibold"><Languages /> Question paper languages</p>
              <p className="my-2 text-sm text-muted-foreground">Written in {fromIso(selected.opens_at) ? `opens ${fromIso(selected.opens_at)}, closes ${fromIso(selected.closes_at)}` : "no time window"} · offered: {selected.languages.map(examLangLabel).join(", ")}</p>
              <div className="flex flex-wrap gap-2">{selected.languages.filter(k => k !== "or").map(k => <Button key={k} type="button" size="sm" variant="outline" disabled={busy} onClick={() => void action(async () => { await translate({ data: { token, examId: selected.id, to: k as ExamLang } }); })}>Write in {examLangLabel(k)}</Button>)}</div>
            </div>
          )}
          {results.data?.map(r => <div key={r.id} className="border-b py-4"><b>Rank {r.rank}</b> · <b>{r.students?.name}</b> · {r.score}/{r.total}<p className="text-sm text-muted-foreground">{r.status} {r.violation && `· ${r.violation}`}</p></div>)}
          {examId && !results.isPending && !results.data?.length && <p className="py-6 text-muted-foreground">No submissions yet.</p>}
        </div>
      )}

            {tab === "leave" && (
        <div className="space-y-6 max-w-2xl">
          <form className="space-y-3 rounded-xl border p-4" onSubmit={e => { e.preventDefault(); void action(async () => { await sendLeave({ data: { token, fromDate: leaveFrom, toDate: leaveTo, reason: leaveReason } }); setLeaveFrom(""); setLeaveTo(""); setLeaveReason(""); qc.invalidateQueries({ queryKey: ["teacher-leaves"] }); }); }}>
            <h3 className="font-bold">ନୂଆ ଛୁଟି ଆବେଦନ</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">ଆରମ୍ଭ ତାରିଖ<Input type="date" required value={leaveFrom} onChange={e => setLeaveFrom(e.target.value)} /></label>
              <label className="text-sm font-semibold">ଶେଷ ତାରିଖ<Input type="date" required value={leaveTo} onChange={e => setLeaveTo(e.target.value)} /></label>
            </div>
            <label className="block text-sm font-semibold">କାରଣ<Textarea required value={leaveReason} onChange={e => setLeaveReason(e.target.value)} /></label>
            <Button disabled={busy} type="submit">ଆବେଦନ ପଠାନ୍ତୁ</Button>
          </form>
          <div className="space-y-2">
            {(leaves.data ?? []).map(lv => (
              <div key={lv.id} className="rounded-lg border p-3 text-sm flex flex-wrap justify-between gap-2">
                <div><b>{lv.fromDate} → {lv.toDate}</b><p className="text-muted-foreground">{lv.reason}</p></div>
                <span className="font-semibold">{lv.status}</span>
              </div>
            ))}
            {!leaves.isPending && !(leaves.data?.length) && <p className="text-sm text-muted-foreground">କୌଣସି ଛୁଟି ଆବେଦନ ନାହିଁ।</p>}
          </div>
        </div>
      )}

            {tab === "staff_chat" && <StaffChat token={token} role="teacher" userName={teacherName} />}
      {tab === "notice" && (
        <form className="max-w-xl space-y-4" onSubmit={e => { e.preventDefault(); void action(async () => { await publish({ data: { token, title, body: notice } }); setNotice(""); }); }}>
          <label className="font-semibold text-sm">Title<Input required value={title} onChange={e => setTitle(e.target.value)} /></label>
          <label className="font-semibold text-sm">Notice<Textarea required value={notice} onChange={e => setNotice(e.target.value)} /></label>
     <Button disabled={busy}>Publish notice</Button>
        </form>
      )}
      {tab === "attendance" && <DailyAttendance token={token} assignedClasses={classes.data ?? []} />}
    </div>
  );
}
