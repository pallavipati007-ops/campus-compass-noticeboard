
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ShieldCheck, Clock, AlertTriangle, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startExam, submitExam, examHeartbeat } from "@/lib/student.functions";
import { shouldAutoSubmit, examLangLabel, type ExamLang } from "@/lib/portal-rules";
import { errMsg } from "@/lib/files";

type Run = Awaited<ReturnType<typeof startExam>>;

export function ExamRoom({ token, examId, languages, onClose }: { token: string; examId: string; languages: string[]; onClose: () => void }) {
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
    const photo = snapshot();
    queue.current = queue.current.then(async () => {
      if (!active.current) return;
      try {
        const r = await heartbeat({
          data: { token, examId, answers: answersRef.current, ...(photo ? { snapshotBase64: photo } : {}), ...(reason ? { violation: reason } : {}) },
        });
        setViolations(r.violations);
        if (shouldAutoSubmit(r.violations)) {
          active.current = false;
          void submit(reason || "Repeated security violation");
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
      if (Date.now() >= Date.parse(r.expiresAt) || shouldAutoSubmit(r.violations)) {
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

  useEffect(() => () => { active.current = false; stopCamera(); }, []);

  useEffect(() => {
    if (!run || result) return;
    const violation = (reason: string) => {
      if (!active.current || Date.now() - lastViolation.current < 1500) return;
      lastViolation.current = Date.now();
      toast.warning(reason);
      sync(reason);
    };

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
