import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Plus, Trash2, ScanLine, ClipboardPaste, Sparkles, Languages,
  Clock, Calendar, GraduationCap, CheckCircle2, Loader2, BookOpen, HardDrive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  staffCreateExam, staffExams, ocrScan, staffAiGenerateQuestions, staffDeleteExam, staffCleanExamStorage, type OcrQuestion
} from "@/lib/staff.functions";
import { compressImage } from "@/lib/files";
import {
  SCHOOL_CLASSES, EXAM_LANGUAGES, examLangLabel, parsePastedQuestions, type ExamLang
} from "@/lib/portal-rules";

const blank = (): OcrQuestion => ({
  question: "",
  options: ["", "", "", ""],
  correct_index: 0,
  diagram_note: "",
});

const toIso = (v: string) => (v ? new Date(v).toISOString() : null);

export function OnlineExamBuilder({ t }: { t: string }) {
  const [activeMode, setActiveMode] = useState<"manual" | "paste" | "ai" | "photo">("ai");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("ଗଣିତ");
  const [duration, setDuration] = useState(30);
  const [selectedClasses, setSelectedClasses] = useState<string[]>(["ଦଶମ"]);
  const [languages, setLanguages] = useState<ExamLang[]>(["or", "en"]);
  const [questionLang, setQuestionLang] = useState<ExamLang>("or");
  const [opensAt, setOpens] = useState("");
  const [closesAt, setCloses] = useState("");
  const [paste, setPaste] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiBusy, setAiBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<OcrQuestion[]>([blank()]);

  const qc = useQueryClient();
  const create = useServerFn(staffCreateExam);
  const scan = useServerFn(ocrScan);
  const aiGen = useServerFn(staffAiGenerateQuestions);
  const deleteExamFn = useServerFn(staffDeleteExam);
  const cleanStorageFn = useServerFn(staffCleanExamStorage);

  const exams = useQuery({ queryKey: ["admin-all-exams", t], queryFn: () => staffExams({ data: { token: t } }) });

  const toggleClass = (c: string) =>
    setSelectedClasses((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const selectAllClasses = () =>
    setSelectedClasses((prev) => (prev.length === SCHOOL_CLASSES.length ? [] : [...SCHOOL_CLASSES]));

  const update = (i: number, val: Partial<OcrQuestion>) =>
    setQuestions((q) => q.map((x, j) => (i === j ? { ...x, ...val } : x)));

  const readPaste = () => {
    const cards = parsePastedQuestions(paste);
    if (!cards.length) {
      toast.error("ପ୍ରଶ୍ନ ଚିହ୍ନଟ ହେଲା ନାହିଁ। ପ୍ରତ୍ୟେକ ପ୍ରଶ୍ନକୁ ୧, ୨ ବା 1, 2 ନମ୍ବର ସହ ଆରମ୍ଭ କରନ୍ତୁ।");
      return;
    }
    setQuestions(cards.map((c) => ({ ...c, options: Array.from({ length: 4 }, (_, i) => c.options[i] ?? "") })));
    toast.success(`${cards.length} ଟି ପ୍ରଶ୍ନ ସଫଳତାର ସହ ଯୋଡ଼ାଗଲା`);
    setPaste("");
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const img = await compressImage(file);
      const res = await scan({ data: { token: t, ...img, mode: "questions", subject } });
      if (!res.questions?.length) throw new Error("ଫଟୋରୁ ପ୍ରଶ୍ନ ପଢ଼ିହେଲା ନାହିଁ। ସଫା ଫଟୋ ଦିଅନ୍ତୁ।");
      setQuestions(res.questions);
      toast.success(`${res.questions.length} ଟି ପ୍ରଶ୍ନ ଫଟୋରୁ ସ୍କାନ୍ ହୋଇ ପ୍ରସ୍ତୁତ ହେଲା!`);
    } catch (err: any) {
      toast.error(err.message || "ଫଟୋ ସ୍କାନ୍ ବିଫଳ ହେଲା");
    } finally {
      setScanning(false);
    }
  };

  const handleAiGenerate = async () => {
    if (!aiTopic.trim()) {
      toast.error("ଦୟାକରି ବିଷୟ ବା ଅଧ୍ୟାୟର ନାମ ଲେଖନ୍ତୁ।");
      return;
    }
    setAiBusy(true);
    try {
      const targetClass = selectedClasses[0] || "ଦଶମ";
      const res = await aiGen({
        data: {
          token: t,
          subject,
          className: targetClass,
          topic: aiTopic.trim(),
          count: aiCount,
          mode: "mcq",
        },
      });

      let parsed: { questions?: OcrQuestion[] } = {};
      try {
        const clean = res.raw.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsed = JSON.parse(clean);
      } catch {
        toast.error("AI ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତିରେ ତ୍ରୁଟି ହେଲା, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।");
        return;
      }

      const validQuestions = (parsed.questions ?? []).map((q) => ({
        question: q.question,
        options: Array.from({ length: 4 }, (_, idx) => q.options?.[idx] ?? `ବିକଳ୍ପ ${idx + 1}`),
        correct_index: Math.max(0, Math.min(3, Number(q.correct_index) || 0)),
        diagram_note: q.diagram_note || "",
      }));

      if (!validQuestions.length) throw new Error("କୌଣସି ପ୍ରଶ୍ନ ବନିପାରିଲା ନାହିଁ।");

      setQuestions((prev) => [...prev.filter((q) => q.question.trim()), ...validQuestions]);
      toast.success(`${validQuestions.length} ଟି ପ୍ରଶ୍ନ ବିଦ୍ୟା AI ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ହେଲା!`);
      setAiTopic("");
    } catch (err: any) {
      toast.error(err.message || "ବିଦ୍ୟା AI ପ୍ରଶ୍ନ ବନାଇପାରିଲା ନାହିଁ।");
    } finally {
      setAiBusy(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClasses.length) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ଶ୍ରେଣୀ ବାଛନ୍ତୁ");
      return;
    }
    const valid = questions.filter((q) => q.question.trim());
    if (!valid.length) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ପ୍ରଶ୍ନ ରଖନ୍ତୁ");
      return;
    }
    for (const [idx, q] of valid.entries()) {
      if (q.options.some((o) => !o.trim())) {
        toast.error(`ପ୍ରଶ୍ନ #${idx + 1} ର ସମସ୍ତ ୪ଟି ବିକଳ୍ପ ଲେଖନ୍ତୁ`);
        return;
      }
    }
    setBusy(true);
    try {
      await create({
        data: {
          token: t,
          title: title.trim() || `${subject} - ମୂଲ୍ୟାୟନ ପରୀକ୍ଷା`,
          className: selectedClasses[0]!,
          classNames: selectedClasses,
          subject,
          duration,
          opensAt: toIso(opensAt),
          closesAt: toIso(closesAt),
          languages,
          questionLang,
          questions: valid,
        },
      });
      toast.success("ଅନଲାଇନ୍ ପରୀକ୍ଷା ସଫଳତାର ସହ ପ୍ରକାଶିତ ହେଲା!");
      setTitle("");
      setQuestions([blank()]);
      void qc.invalidateQueries({ queryKey: ["admin-all-exams"] });
    } catch (err: any) {
      toast.error(err.message || "ପରୀକ୍ଷା ପ୍ରକାଶନ ବିଫଳ ହେଲା");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteExam = async (examId: string, examTitle: string) => {
    if (!window.confirm(`ଆପଣ ନିଶ୍ଚିତ ଭାବେ '${examTitle}' ପରୀକ୍ଷା ଓ ଏହାର ସମସ୍ତ ଫଳାଫଳ ଡିଲିଟ୍ କରିବାକୁ ଚାହାଁନ୍ତି କି?`)) return;
    try {
      await deleteExamFn({ data: { token: t, examId } });
      toast.success("ପରୀକ୍ଷା ସଫଳତାର ସହ ଡିଲିଟ୍ ହେଲା!");
      void qc.invalidateQueries({ queryKey: ["admin-all-exams"] });
    } catch (e: any) {
      toast.error(e.message || "ପରୀକ୍ଷା ଡିଲିଟ୍ ବିଫଳ ହେଲା");
    }
  };

  const handleCleanStorage = async (examId?: string) => {
    if (!window.confirm("ଆପଣ ପରୀକ୍ଷାର ପୁରୁଣା ଫଟୋ ସ୍ନାପସଟ୍ ଗୁଡ଼ିକୁ ସଫା କରିବାକୁ ଚାହାଁନ୍ତି କି? (ଛାତ୍ରଙ୍କ ମାର୍କ ଓ ରେଜଲ୍ଟ ସୁରକ୍ଷିତ ରହିବ)")) return;
    try {
      await cleanStorageFn({ data: { token: t, examId } });
      toast.success("ପରୀକ୍ଷା ଷ୍ଟୋରେଜ୍ ସଫଳତାର ସହ ସଫା ହେଲା!");
    } catch (e: any) {
      toast.error(e.message || "ଷ୍ଟୋରେଜ୍ ସଫା ବିଫଳ ହେଲା");
    }
  };
