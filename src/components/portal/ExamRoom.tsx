import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ShieldCheck, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startExam, submitExam, examHeartbeat } from "@/lib/student.functions";
import { shouldAutoSubmit, examLangLabel, type ExamLang } from "@/lib/portal-rules";
import { errMsg } from "@/lib/files";

type Run = Awaited<ReturnType<typeof startExam>>;
export function ExamRoom({ token, examId, languages, onClose }: { token: string; examId: string; languages: string[]; onClose: () => void }) {
  const begin = useServerFn(startExam); const finish = useServerFn(submitExam); const heartbeat = useServerFn(examHeartbeat);
  const [run, setRun] = useState<Run | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({}); const answersRef = useRef<Record<string, number>>({});
  const [remaining, setRemaining] = useState(0); const [violations, setViolations] = useState(0);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [lang, setLang] = useState<ExamLang>((languages[0] ?? "or") as ExamLang);
  const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream | null>(null); const root = useRef<HTMLDivElement>(null);
  const submitting = useRef(false); const active = useRef(false); const lastViolation = useRef(0); const queue = useRef(Promise.resolve());
  function snapshot() { const v = video.current; if (!v || v.readyState < 2) return undefined; const c = document.createElement("canvas"); c.width = 480; c.height = 360; c.getContext("2d")?.drawImage(v, 0, 0, 480, 360); return c.toDataURL("image/jpeg", 0.6); }
  function stopCamera() { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; }
  async function submit(reason?: string) {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); active.current = false;
    try { await queue.current; const r = await finish({ data: { token, examId, answers: answersRef.current, ...(reason ? { violation: reason } : {}) } }); setResult(r); stopCamera(); if (document.fullscreenElement) await document.exitFullscreen(); }
    catch(e) { setError(errMsg(e)); active.current = true; submitting.current = false; }
    finally { setBusy(false); }
  }
  function sync(reason?: string) {
    const photo = snapshot();
    queue.current = queue.current.then(async () => {
      if (!active.current) return;
      try { const r = await heartbeat({ data: { token, examId, answers: answersRef.current, ...(photo ? { snapshotBase64: photo } : {}), ...(reason ? { violation: reason } : {}) } }); setViolations(r.violations); if (shouldAutoSubmit(r.violations)) { active.current = false; void submit(reason || "Repeated security violation"); } }
      catch { setError("Progress could not be saved. Check your connection."); }
    });
  }
  async function launch() {
    setBusy(true); setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !root.current?.requestFullscreen) throw new Error("Use a browser supporting camera access and fullscreen exams.");
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (video.current) { video.current.srcObject = stream.current; await video.current.play(); }
      await root.current.requestFullscreen();
      const r = await begin({ data: { token, examId, lang } }); setRun(r); setAnswers(r.answers); answersRef.current = r.answers; setViolations(r.violations); active.current = true;
      if (Date.now() >= Date.parse(r.expiresAt) || shouldAutoSubmit(r.violations)) void submit("Expired or interrupted exam");
    } catch(e) { stopCamera(); if (document.fullscreenElement) await document.exitFullscreen(); setError(errMsg(e)); }
    finally { setBusy(false); }
  }
    // ସ୍କ୍ରିନ୍ ଲାଇଟ୍ ଅନ୍ ରହିବା (Screen WakeLock)
  useEffect(() => {
    let wakeLock: any = null;
    if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
      (navigator as any).wakeLock?.request("screen").then((wl: any) => { wakeLock = wl; }).catch(() => {});
    }
    return () => { wakeLock?.release().catch(() => {}); };
  }, []);

  // ଟ୍ୟାବ୍ ବଦଳାଇବା କିମ୍ବା ମିନିମାଇଜ୍ କଲେ ସ୍ୱତଃ ଦାଖଲ
  useEffect(() => {
    const handleBlur = () => {
      if (active.current) {
        toast.warning("ଟ୍ୟାବ୍ ବଦଳାଇବା କାରଣରୁ ପରୀକ୍ଷା ସ୍ୱତଃ ଦାଖଲ ହେଉଛି!");
        void submit("Security auto-submit: Tab switched or browser minimized");
      }
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);


  useEffect(() => { return () => { active.current = false; stopCamera(); }; }, []);
  useEffect(() => {
    if (!run || result) return;
    const violation = (reason: string) => { if (!active.current || Date.now() - lastViolation.current < 1500) return; lastViolation.current = Date.now(); toast.warning(reason); sync(reason); };
    const visibility = () => { if (document.hidden) violation("Tab switched or browser minimized"); };
    const full = () => { if (!document.fullscreenElement) violation("Fullscreen exited"); };
    const prevent = (e: Event) => e.preventDefault();
    const before = (e: BeforeUnloadEvent) => { if (active.current) { e.preventDefault(); e.returnValue = ""; } };
    document.addEventListener("visibilitychange", visibility); document.addEventListener("fullscreenchange", full);
    document.addEventListener("contextmenu", prevent); document.addEventListener("copy", prevent); document.addEventListener("paste", prevent); window.addEventListener("beforeunload", before);
    const timer = setInterval(() => { const secs = Math.max(0, Math.ceil((Date.parse(run.expiresAt) - Date.now()) / 1000)); setRemaining(secs); if (!secs) void submit(); if (stream.current?.getVideoTracks().some(t => t.readyState === "ended" || t.muted)) violation("Camera interrupted"); }, 1000);
    let captureTimer: ReturnType<typeof setTimeout>;
    const capture = () => { if (!active.current) return; sync(); captureTimer = setTimeout(capture, 20000 + Math.random() * 20000); }; captureTimer = setTimeout(capture, 2000);
    return () => { clearInterval(timer); clearTimeout(captureTimer); document.removeEventListener("visibilitychange", visibility); document.removeEventListener("fullscreenchange", full); document.removeEventListener("contextmenu", prevent); document.removeEventListener("copy", prevent); document.removeEventListener("paste", prevent); window.removeEventListener("beforeunload", before); };
    // The run owns this exam session; answer changes are read through answersRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, result]);
  return <div ref={root} className="fixed inset-0 z-50 overflow-y-auto bg-background p-4 sm:p-8">
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"><h1 className="text-2xl font-bold">{run?.exam.title || "Camera-proctored exam"}</h1>{run && !result && <span className="flex items-center gap-2 font-mono text-xl"><Clock />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2,"0")}</span>}</header>
      <div className="my-4 flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><p className="flex items-center gap-2 text-success"><ShieldCheck /> Camera monitoring</p><p className="text-sm text-muted-foreground">Tab switches and fullscreen exits are recorded. A second violation submits the exam.</p>{violations > 0 && <p role="alert" className="text-destructive">Violations: {violations}/2</p>}</div><video ref={video} muted autoPlay playsInline className="aspect-video w-40 rounded-lg border bg-muted object-cover" /></div>
      {error && <p role="alert" className="my-4 text-destructive">{error}</p>}
      {result ? <div className="py-12 text-center"><h2 className="text-3xl font-bold">Exam submitted</h2><p className="my-6 text-4xl font-bold text-primary">{result.score} / {result.total}</p><Button onClick={onClose}>Back to portal</Button></div> : !run ? <div className="space-y-5 py-10">
        {languages.length > 1 && <fieldset className="max-w-xl border p-4"><legend className="px-2 font-semibold">Choose your question paper language</legend><div className="flex flex-wrap gap-3">{languages.map(k => <label key={k} className="flex items-center gap-2"><input type="radio" name="exam-lang" checked={lang === k} onChange={() => setLang(k as ExamLang)} />{examLangLabel(k)}</label>)}</div></fieldset>}
        <p>Camera consent: your live camera is displayed and periodic photos are stored for school review during this exam.</p><div className="flex gap-3"><Button disabled={busy} onClick={launch}><Camera />{busy ? "Starting…" : "Allow camera & start"}</Button><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button></div>
      </div> : <>
        {!document.fullscreenElement && <Button className="my-3" onClick={() => root.current?.requestFullscreen()}>Return to fullscreen</Button>}
        <div className="space-y-8">{run.questions.map((q,i) => <section key={q.id} className="border-b pb-6"><h2 className="text-lg font-semibold">{i+1}. {q.question}</h2>{q.diagram_note && <p className="my-2 text-sm text-muted-foreground">{q.diagram_note}</p>}<div className="mt-3 grid gap-3 sm:grid-cols-2">{q.options.map((option,j) => <label key={j} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${answers[q.id] === j ? "border-primary bg-accent" : "bg-card"}`}><input type="radio" name={q.id} checked={answers[q.id] === j} disabled={busy} onChange={() => { const next = { ...answersRef.current, [q.id]: j }; answersRef.current = next; setAnswers(next); sync(); }} /><span>{String.fromCharCode(65+j)}. {option}</span></label>)}</div></section>)}</div>
        <Button className="my-8" disabled={busy} onClick={() => { if (window.confirm("Submit your exam now?")) void submit(); }}>{busy ? "Submitting…" : "Submit exam"}</Button>
      </>}
    </div>
  </div>;
}
