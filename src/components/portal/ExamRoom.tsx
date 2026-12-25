import { DiagramSvg, type DiagramType } from "@/components/exam/DiagramSvg";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ShieldCheck, Clock, AlertTriangle, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startExam, submitExam, examHeartbeat } from "@/lib/student.functions";
import { shouldAutoSubmit, examLangLabel, type ExamLang } from "@/lib/portal-rules";
import { errMsg } from "@/lib/files";

type Run = Awaited<ReturnType<typeof startExam>>;
      export function ExamRoom({
  token, examId, languages, maxViolations = 2, onClose,
}: {
  token: string; examId: string; languages: string[]; maxViolations?: number; onClose: () => void;
}) {
        


  const begin = useServerFn(startExam);
  const finish = useServerFn(submitExam);
  const heartbeat = useServerFn(examHeartbeat);

  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answersRef = useRef<Record<string, number>>({});
  const [remaining, setRemaining] = useState(0);
  const [violations, setViolations] = useState(0);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [lang, setLang] = useState<ExamLang>((languages[0] ?? "or") as ExamLang);
  const [rulesAgreed, setRulesAgreed] = useState(false);

  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  const active = useRef(false);
  const lastViolation = useRef(0);
  const queue = useRef(Promise.resolve());

  // ୧୫–୨୦ KB ର ଅତି ହାଲୁକା ସ୍ନାପସଟ୍ (ଷ୍ଟୋରେଜ୍ ଫୁଲ୍ ନହେବା ପାଇଁ)
  function snapshot() {
    const v = video.current;
    if (!v || v.readyState < 2) return undefined;
    const c = document.createElement("canvas");
    c.width = 480; c.height = 360;
    c.getContext("2d")?.drawImage(v, 0, 0, 480, 360);
    return c.toDataURL("image/jpeg", 0.45);
  }

  function stopCamera() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  async function submit(reason?: string) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    active.current = false;
    try {
      await queue.current;
      const r = await finish({ data: { token, examId, answers: answersRef.current, ...(reason ? { violation: reason } : {}) } });
      setResult(r);
      stopCamera();
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    } catch (e) {
      setError(errMsg(e));
      active.current = true;
      submitting.current = false;
    } finally {
      setBusy(false);
    }
  }

  function sync(reason?: string) {
    queue.current = queue.current.then(async () => {
      if (!active.current) return;
      try {
        const r = await heartbeat({
          data: { token, examId, answers: answersRef.current, ...(reason ? { violation: reason } : {}) },
        });
        setViolations(r.violations);
       if (r.violations >= maxViolations || shouldAutoSubmit(r.violations, maxViolations)) {
                      
      active.current = false;
          void submit(reason || "Repeated security violation (UFM)");
        }
      } catch {
        setError("ଇଣ୍ଟରନେଟ୍ ସଂଯୋଗ ଯାଞ୍ଚ କରନ୍ତୁ।");
      }
    });
  }


  async function launch() {
    if (!rulesAgreed) {
      toast.error("ଦୟାକରି ପରୀକ୍ଷା ନିୟମାବଳୀରେ ସହମତି ପ୍ରଦାନ କରନ୍ତୁ।");
      return;
    }
        stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
        
    setBusy(true);
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !root.current?.requestFullscreen) {
        throw new Error("କ୍ୟାମେରା ଓ ଫୁଲ୍ ସ୍କ୍ରିନ୍ ସମର୍ଥନ କରୁଥିବା ବ୍ରାଉଜର୍ ବ୍ୟବହାର କରନ୍ତୁ।");
      }
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (video.current) {
        video.current.srcObject = stream.current;
        await video.current.play();
      }
      await root.current.requestFullscreen();
      const r = await begin({ data: { token, examId, lang } });
      setRun(r);
      setAnswers(r.answers);
      answersRef.current = r.answers;
      setViolations(r.violations);
      active.current = true;
      if (Date.now() >= Date.parse(r.expiresAt) || shouldAutoSubmit(r.violations, maxViolations)) {
                  
        void submit("ପରୀକ୍ଷା ସମୟ ସମାପ୍ତ");
      }
    } catch (e) {
      stopCamera();
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  // ସ୍କ୍ରିନ୍ ଲାଇଟ୍ ଅନ୍ ରହିବା (Screen WakeLock)
  useEffect(() => {
    let wakeLock: any = null;
    if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
      (navigator as any).wakeLock?.request("screen").then((wl: any) => { wakeLock = wl; }).catch(() => {});
    }
    return () => { wakeLock?.release().catch(() => {}); };
  }, []);

    useEffect(() => {
    const handleBlur = () => {
      if (active.current && Date.now() - lastViolation.current > 2000) {
        lastViolation.current = Date.now();
        toast.warning("ଅନ୍ୟ ଟ୍ୟାବ୍/ଆପ୍ ଖୋଲିଲେ UFM ଆଲର୍ଟ ଗଣନା ହେବ!");
        sync("Tab switched or window lost focus");
      }
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);
            

  useEffect(() => () => { active.current = false; stopCamera(); }, []);

  useEffect(() => {
    if (!run || result) return;
    const violation = (reason: string) => {
      if (!active.current || Date.now() - lastViolation.current < 1500) return;
      lastViolation.current = Date.now();
      toast.warning(reason);
      sync(reason);
    };
            const probeCanvas = document.createElement("canvas");
    probeCanvas.width = 64; probeCanvas.height = 48;
    const probeCtx = probeCanvas.getContext("2d", { willReadFrequently: true });
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let audioData: Uint8Array<ArrayBuffer> | null = null;
        
    try {
      const s = stream.current;
      if (s && s.getAudioTracks().length > 0) {
        audioCtx = new AudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        audioCtx.createMediaStreamSource(s).connect(analyser);
        audioData = new Uint8Array(analyser.frequencyBinCount);
      }
    } catch { /* audio check optional */ }

    const FaceDet = (window as unknown as { FaceDetector?: new () => { detect: (el: HTMLVideoElement) => Promise<unknown[]> } }).FaceDetector;
    const detector = FaceDet ? new FaceDet() : null;
    let darkStreak = 0, noFaceStreak = 0, noiseStreak = 0;

    const proctorTimer = setInterval(async () => {
      if (!active.current || !video.current || video.current.readyState < 2) return;
      // 1) କ୍ୟାମେରା କଳା/ବନ୍ଦ ଯାଞ୍ଚ
      if (probeCtx) {
        probeCtx.drawImage(video.current, 0, 0, 64, 48);
        const px = probeCtx.getImageData(0, 0, 64, 48).data;
        let sum = 0;
        for (let i = 0; i < px.length; i += 4) sum += ((px[i] ?? 0) + (px[i + 1] ?? 0) + (px[i + 2] ?? 0)) / 3;
        const avg = sum / (px.length / 4);
        darkStreak = avg < 18 ? darkStreak + 1 : 0;
        if (darkStreak >= 2) { darkStreak = 0; violation("Camera covered or too dark"); return; }
      }
      // 2) ମୁହଁ ନ ଦେଖାଯିବା ଯାଞ୍ଚ (FaceDetector ଥିବା ବ୍ରାଉଜର୍‌ରେ)
      if (detector) {
        try {
          const faces = await detector.detect(video.current);
          noFaceStreak = faces.length === 0 ? noFaceStreak + 1 : 0;
          if (noFaceStreak >= 2) { noFaceStreak = 0; violation("Face missing from camera"); return; }
        } catch { /* ignore */ }
      }
      // 3) ମାଇକ୍ ଶବ୍ଦ / କଥାବାର୍ତ୍ତା ଯାଞ୍ଚ
      if (analyser && audioData) {
        analyser.getByteFrequencyData(audioData);
        let total = 0;
        for (let i = 0; i < audioData.length; i++) total += audioData[i] ?? 0;
        const level = total / audioData.length;
        noiseStreak = level > 55 ? noiseStreak + 1 : 0;
        if (noiseStreak >= 3) { noiseStreak = 0; violation("Talking or loud sound detected"); }
      }
    }, 2500);


    const visibility = () => { if (document.hidden) violation("Tab switched or browser minimized"); };
    const full = () => { if (!document.fullscreenElement) violation("Fullscreen exited"); };
    const prevent = (e: Event) => e.preventDefault();
    const before = (e: BeforeUnloadEvent) => { if (active.current) { e.preventDefault(); e.returnValue = ""; } };

    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", full);
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("copy", prevent);
    document.addEventListener("paste", prevent);
    window.addEventListener("beforeunload", before);

    const timer = setInterval(() => {
      const secs = Math.max(0, Math.ceil((Date.parse(run.expiresAt) - Date.now()) / 1000));
      setRemaining(secs);
      if (!secs) void submit();
      if (stream.current?.getVideoTracks().some((t) => t.readyState === "ended" || t.muted)) {
        violation("Camera interrupted");
      }
    }, 1000);

    let captureTimer: ReturnType<typeof setTimeout>;
    const capture = () => {
      if (!active.current) return;
      sync();
      captureTimer = setTimeout(capture, 25000 + Math.random() * 15000);
    };
    captureTimer = setTimeout(capture, 2000);

    return () => {
      clearInterval(timer);
      clearTimeout(captureTimer);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", full);
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("copy", prevent);
      document.removeEventListener("paste", prevent);
      window.removeEventListener("beforeunload", before);
    };
  }, [run, result]);
  return (
    <div ref={root} className="fixed inset-0 z-50 overflow-y-auto bg-background p-4 sm:p-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <h1 className="text-xl sm:text-2xl font-bold">{run?.exam.title || "କ୍ୟାମେରା ନିରୀକ୍ଷଣ ପରୀକ୍ଷା (Online Exam)"}</h1>
          {run && !result && (
            <span className="flex items-center gap-2 font-mono text-xl font-bold bg-primary/10 text-primary px-3 py-1 rounded-lg">
              <Clock className="h-5 w-5" />
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </span>
          )}
        </header>

        <div className="my-4 flex flex-wrap items-center justify-between gap-4 bg-muted/40 p-3 rounded-lg border">
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" /> ୧୦୦% ବ୍ରାଉଜର୍ ସୁରକ୍ଷା ଓ କ୍ୟାମେରା ପ୍ରକ୍ଟରିଂ ଚାଲୁଅଛି
            </p>
            <p className="text-muted-foreground text-xs">
              ଟ୍ୟାବ୍ ବଦଳାଇବା କିମ୍ବା ଫୁଲ୍ ସ୍କ୍ରିନ୍ ବନ୍ଦ କଲେ ଭାୟୋଲେସନ୍ ଗଣନା ହେବ। ୨ୟ ଭାୟୋଲେସନ୍ ପରେ ପରୀକ୍ଷା ସ୍ୱତଃ ଦାଖଲ (Auto-submit) ହୋଇଯିବ।
            </p>
            {violations > 0 && (
              <p role="alert" className="font-bold text-destructive flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" /> ନିରାପତ୍ତା ଚେତାବନୀ: {violations}/2
              </p>
            )}
          </div>
          <video ref={video} muted autoPlay playsInline className="aspect-video w-32 sm:w-40 rounded-lg border bg-black object-cover shadow-sm" />
        </div>

        {error && <p role="alert" className="my-3 text-xs font-bold text-destructive">{error}</p>}

        {result ? (
          <div className="py-12 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-emerald-600">ପରୀକ୍ଷା ସଫଳତାର ସହ ଦାଖଲ ହେଲା!</h2>
            <p className="text-4xl font-extrabold text-primary">{result.score} / {result.total}</p>
            <Button onClick={onClose} className="font-bold">ଛାତ୍ର ପୋର୍ଟାଲ୍ କୁ ଫେରନ୍ତୁ</Button>
          </div>
        ) : !run ? (
          <div className="space-y-4 py-4">
            {/* Exam Rules & Instructions Card */}
            <div className="rounded-xl border bg-card p-4 space-y-3 text-xs shadow-sm">
              <h3 className="font-bold text-sm text-primary flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                ପରୀକ୍ଷା ପୂର୍ବରୁ ଜରୁରୀ ସୁରକ୍ଷା ନିୟମାବଳୀ (Security Rules)
              </h3>
              <ul className="space-y-2 text-muted-foreground list-disc pl-5 leading-relaxed">
                <li><strong>ଲାଇଭ୍ କ୍ୟାମେରା:</strong> ପରୀକ୍ଷା ଆରମ୍ଭରୁ ଶେଷ ପର୍ଯ୍ୟନ୍ତ କ୍ୟାମେରା ଅନ୍ ରହିବ ଏବଂ ଆପଣଙ୍କ ମୁହଁ ସ୍କ୍ରିନ୍ ସାମ୍ନାରେ ରହିବା ବାଧ୍ୟତାମୂଳକ।</li>
                <li><strong>ସିଧା ଦୃଷ୍ଟି:</strong> କେବଳ ସ୍କ୍ରିନ୍ ଆଡ଼କୁ ଚାହିଁ ପ୍ରଶ୍ନୋତ୍ତର କରନ୍ତୁ; ବାରମ୍ବାର ମୁହଁ ଏପଟ ସେପଟ କଲେ UFM ଚେତାବନୀ (Alert) ଆସିବ।</li>
                <li><strong>ଫୁଲ୍-ସ୍କ୍ରିନ୍ ଓ ଟ୍ୟାବ୍ ଲକ୍:</strong> ପରୀକ୍ଷା ବେଳେ ଅନ୍ୟ କୌଣସି ଆପ୍ ବା ଟ୍ୟାବ୍ ଖୋଲିବା ସମ୍ପୂର୍ଣ୍ଣ ନିଷିଦ୍ଧ।</li>
                <li><strong>ଅଟୋ-ସବମିଟ୍:</strong> ସର୍ବାଧିକ ୨ଟି ନିୟମ ଉଲ୍ଲଙ୍ଘନ (Violations) କିମ୍ବା ସମୟ ସମାପ୍ତ ହେଲେ ପରୀକ୍ଷା ସ୍ୱତଃ ଦାଖଲ (Auto-submit) ହୋଇଯିବ।</li>
              </ul>
              <div
                onClick={() => setRulesAgreed(!rulesAgreed)}
                className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer select-none transition-colors ${
                  rulesAgreed ? "bg-primary/10 border-primary text-primary font-bold" : "bg-muted/40 hover:bg-muted"
                }`}
              >
                {rulesAgreed ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
                <span>ମୁଁ ଏହି ସମସ୍ତ ନିୟମ ଭଲଭାବେ ପଢ଼ିଲି ଏବଂ ନିଷ୍ଠାର ସହ ପରୀକ୍ଷା ଦେବାକୁ ସହମତ ଅଛି।</span>
              </div>
            </div>

            {languages.length > 1 && (
              <fieldset className="border p-3 rounded-lg">
                <legend className="px-2 font-bold text-xs">ପ୍ରଶ୍ନପତ୍ରର ଭାଷା ବାଛନ୍ତୁ</legend>
                <div className="flex flex-wrap gap-3 mt-1 text-xs">
                  {languages.map((k) => (
                    <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" name="exam-lang" checked={lang === k} onChange={() => setLang(k as ExamLang)} />
                      {examLangLabel(k)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="flex gap-3 pt-2">
              <Button disabled={busy || !rulesAgreed} onClick={launch} className="font-bold gap-2">
                <Camera className="h-4 w-4" />
                {busy ? "ଆରମ୍ଭ ହେଉଛି..." : "କ୍ୟାମେରା ଅନୁମତି ଦିଅନ୍ତୁ ଓ ପରୀକ୍ଷା ଆରମ୍ଭ କରନ୍ତୁ"}
              </Button>
              <Button variant="outline" disabled={busy} onClick={onClose}>ବାତିଲ କରନ୍ତୁ</Button>
            </div>
          </div>
        ) : (
          <>
            {!document.fullscreenElement && (
              <Button className="my-2 text-xs font-bold" variant="destructive" onClick={() => root.current?.requestFullscreen()}>
                ଫୁଲ୍ ସ୍କ୍ରିନ୍ କୁ ଫେରନ୍ତୁ
              </Button>
            )}
            <div className="space-y-6 pt-2">
              {run.questions.map((q, i) => (
                <section key={q.id} className="rounded-lg border bg-card p-4 shadow-sm">
                  <h2 className="text-sm sm:text-base font-bold text-primary">{i + 1}. {q.question}</h2>
                                    {q.diagram_note && (() => {
                    const txt = q.diagram_note.toLowerCase();
                    const dType: DiagramType | null =
                      txt.includes("ତ୍ରିଭୁଜ") || txt.includes("triangle") ? "triangle" :
                      txt.includes("ବୃତ୍ତ") || txt.includes("circle") ? "circle" :
                      txt.includes("ଆୟତ") || txt.includes("rectangle") ? "rectangle" :
                      txt.includes("କୋଣ") || txt.includes("angle") ? "angle" : null;
                    return (
                      <div className="my-3 p-3 rounded-lg border border-dashed bg-muted/30 text-xs">
                        {dType && <DiagramSvg type={dType} />}
                        <span className="font-semibold text-primary block mb-1">📐 [ ଚିତ୍ର ବିବରଣୀ ]:</span>
                        <p className="text-muted-foreground">{q.diagram_note}</p>
                      </div>
                    );
                  })()}

                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs">
                    {q.options.map((option, j) => (
                      <label
                        key={j}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-md border p-3 transition-colors ${
                          answers[q.id] === j ? "border-primary bg-primary/10 font-semibold" : "bg-background hover:bg-muted/40"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === j}
                          disabled={busy}
                          onChange={() => {
                            const next = { ...answersRef.current, [q.id]: j };
                            answersRef.current = next;
                            setAnswers(next);
                            sync();
                          }}
                        />
                        <span>{String.fromCharCode(65 + j)}. {option}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <Button
              className="my-8 w-full sm:w-auto font-bold"
              disabled={busy}
              onClick={() => {
                if (window.confirm("ଆପଣ ନିଶ୍ଚିତ ଭାବେ ପରୀକ୍ଷା ଦାଖଲ କରିବାକୁ ଚାହାଁନ୍ତି କି?")) void submit();
              }}
            >
              {busy ? "ଦାଖଲ ହେଉଛି..." : "ପରୀକ୍ଷା ଦାଖଲ କରନ୍ତୁ (Submit Exam)"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
