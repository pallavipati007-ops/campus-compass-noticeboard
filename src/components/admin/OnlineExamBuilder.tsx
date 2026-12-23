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
  const [maxUfmAlerts, setMaxUfmAlerts] = useState(2);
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
          maxUfmAlerts,
          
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
    await cleanStorageFn({ data: { token: t, ...(examId ? { examId } : {}) } });
      
      toast.success("ପରୀକ୍ଷା ଷ୍ଟୋରେଜ୍ ସଫଳତାର ସହ ସଫା ହେଲା!");
    } catch (e: any) {
      toast.error(e.message || "ଷ୍ଟୋରେଜ୍ ସଫା ବିଫଳ ହେଲା");
    }
  };
  return (
    <div className="space-y-6">
      {/* Published Exams Manager & Storage Cleaner */}
      <Card>
        <CardHeader className="bg-primary/5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
              <BookOpen className="h-4 w-4" />
              <span>ପ୍ରକାଶିତ ପରୀକ୍ଷା ସମୂହ ଓ ଷ୍ଟୋରେଜ୍ କ୍ଲିନ୍ ({exams.data?.length ?? 0})</span>
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCleanStorage()}
              className="text-xs h-7 gap-1.5 text-amber-600 border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            >
              <HardDrive className="h-3.5 w-3.5" /> ସମସ୍ତ ଫଟୋ ଷ୍ଟୋରେଜ୍ ସଫା କରନ୍ତୁ
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-3 text-xs">
          {exams.isLoading ? (
            <p className="text-muted-foreground py-2">ପରୀକ୍ଷା ତାଲିକା ଲୋଡ୍ ହେଉଛି...</p>
          ) : !exams.data?.length ? (
            <p className="text-muted-foreground py-2">କୌଣସି ପରୀକ୍ଷା ଏପର୍ଯ୍ୟନ୍ତ ପ୍ରକାଶ ପାଇନାହିଁ।</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {exams.data.map((ex) => (
                <div key={ex.id} className="rounded-lg border p-3 flex flex-col justify-between gap-2 bg-card">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-primary">{ex.title}</span>
                      <Badge variant="secondary" className="text-[10px]">{ex.subject}</Badge>
                    </div>
                                        <p className="text-[11px] text-muted-foreground mt-1">
                      ଶ୍ରେଣୀ: {ex.class_names?.length ? ex.class_names.join(", ") : ex.class_name} • ସମୟ: {ex.duration_min} ମିନିଟ୍
                    </p>
                    
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCleanStorage(ex.id)}
                      className="text-[11px] h-7 px-2 text-muted-foreground hover:text-foreground"
                      title="ଏହି ପରୀକ୍ଷାର ଫଟୋ ସ୍ନାପସଟ୍ ହଟାନ୍ତୁ"
                    >
                      ଷ୍ଟୋରେଜ୍ ସଫା
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDeleteExam(ex.id, ex.title)}
                      className="text-[11px] h-7 px-2.5 gap-1 font-semibold"
                    >
                      <Trash2 className="h-3 w-3" /> ଡିଲିଟ୍
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Online Exam Builder Form */}
      <Card>
        <CardHeader className="bg-primary/5 pb-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
            <GraduationCap className="h-4 w-4" />
            <span>ନୂଆ ଅନଲାଇନ୍ ପରୀକ୍ଷା ନିର୍ମାଣ (Create Online Exam)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4 text-xs">
          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold">ପରୀକ୍ଷାର ଶୀର୍ଷକ</label>
                <Input
                  placeholder="ଯଥା: ଅର୍ଦ୍ଧବାର୍ଷିକ ପରୀକ୍ଷା ୨୦୨୬"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">ବିଷୟ</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-md border bg-background p-2 text-xs"
                >
                  <option value="ଗଣିତ">ଗଣିତ</option>
                  <option value="ବିଜ୍ଞାନ">ବିଜ୍ଞାନ</option>
                  <option value="ସାହିତ୍ୟ">ସାହିତ୍ୟ (MIL)</option>
                  <option value="ଇଂରାଜୀ">ଇଂରାଜୀ</option>
                  <option value="ସାମାଜିକ ବିଜ୍ଞାନ">ସାମାଜିକ ବିଜ୍ଞାନ</option>
                  <option value="ସଂସ୍କୃତ">ସଂସ୍କୃତ</option>
                  <option value="ସାଧାରଣ ଜ୍ଞାନ">ସାଧାରଣ ଜ୍ଞାନ</option>
                </select>
              </div>
            </div>

            {/* Class Multi-Select Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold">ପରୀକ୍ଷା ଦେବାକୁ ଥିବା ଶ୍ରେଣୀ ବାଛନ୍ତୁ</label>
                <Button type="button" variant="ghost" size="sm" onClick={selectAllClasses} className="h-6 text-[11px]">
                  {selectedClasses.length === SCHOOL_CLASSES.length ? "ସବୁ ହଟାନ୍ତୁ" : "ସବୁ ଶ୍ରେଣୀ ବାଛନ୍ତୁ"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SCHOOL_CLASSES.map((c) => {
                  const sel = selectedClasses.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleClass(c)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium border transition ${
                        sel ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="text-xs font-semibold">ସମୟ ଅବଧି (ମିନିଟ୍)</label>
                <Input
                  type="number"
                  min={5}
                  max={180}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) || 30)}
                  className="mt-1 text-xs"
                />
              </div>
                            <div>
                <label className="text-xs font-semibold">ସର୍ବାଧିକ UFM ଆଲର୍ଟ (ଅଟୋ-ସବମିଟ୍)</label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={maxUfmAlerts}
                  onChange={(e) => setMaxUfmAlerts(Math.max(1, Math.min(10, Number(e.target.value) || 2)))}
                  className="mt-1 text-xs"
                />
              </div>
              
              <div>
                <label className="text-xs font-semibold">ଆରମ୍ଭ ସମୟ (ଇଚ୍ଛାଧୀନ)</label>
                <Input type="datetime-local" value={opensAt} onChange={(e) => setOpens(e.target.value)} className="mt-1 text-xs" />
              </div>
              <div>
                <label className="text-xs font-semibold">ଶେଷ ସମୟ (ଇଚ୍ଛାଧୀନ)</label>
                <Input type="datetime-local" value={closesAt} onChange={(e) => setCloses(e.target.value)} className="mt-1 text-xs" />
              </div>
            </div>

            {/* 4 Generation Modes */}
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button
                type="button"
                size="sm"
                variant={activeMode === "ai" ? "default" : "outline"}
                onClick={() => setActiveMode("ai")}
                className="gap-1 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" /> ୧. ବିଦ୍ୟା AI
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeMode === "manual" ? "default" : "outline"}
                onClick={() => setActiveMode("manual")}
                className="gap-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> ୨. ହାତରେ ଲେଖି
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeMode === "paste" ? "default" : "outline"}
                onClick={() => setActiveMode("paste")}
                className="gap-1 text-xs"
              >
                <ClipboardPaste className="h-3.5 w-3.5" /> ୩. Paste କରନ୍ତୁ
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeMode === "photo" ? "default" : "outline"}
                onClick={() => setActiveMode("photo")}
                className="gap-1 text-xs"
              >
                <ScanLine className="h-3.5 w-3.5" /> ୪. ଫଟୋ (OCR)
              </Button>
            </div>

            {/* AI Generation Box */}
            {activeMode === "ai" && (
              <div className="rounded-lg border bg-primary/5 p-3 space-y-2">
                <div className="font-bold text-primary flex items-center gap-1.5 text-xs">
                  <Sparkles className="h-4 w-4" />
                  <span>ବିଦ୍ୟା AI ଅନଲାଇନ୍ MCQ ଜେନେରେଟର୍ (ଚିତ୍ର ସହାୟତା ସହ)</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-4">
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="ଯଥା: ଜ୍ୟାମିତି - ତ୍ରିଭୁଜର ଧର୍ମ କିମ୍ବା ବୀଜଗଣିତ / ବିଜ୍ଞାନ..."
                      value={aiTopic}
                      onChange={(e) => setAiTopic(e.target.value)}
                      className="text-xs bg-background"
                      disabled={aiBusy}
                    />
                  </div>
                  <div>
                    <select
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value))}
                      className="w-full rounded border bg-background p-2 text-xs"
                      disabled={aiBusy}
                    >
                      <option value={3}>୩ ଟି ପ୍ରଶ୍ନ</option>
                      <option value={5}>୫ ଟି ପ୍ରଶ୍ନ</option>
                      <option value={10}>୧୦ ଟି ପ୍ରଶ୍ନ</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAiGenerate}
                    disabled={aiBusy || !aiTopic.trim()}
                    className="text-xs gap-1.5 font-bold"
                  >
                    {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {aiBusy ? "ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତ ହେଉଛି..." : "MCQ ପ୍ରଶ୍ନ ବନାନ୍ତୁ"}
                  </Button>
                </div>
              </div>
            )}

            {/* Paste Box */}
            {activeMode === "paste" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-semibold">ପ୍ରଶ୍ନ ଲେଖା ଏଠାରେ Paste କରନ୍ତୁ:</label>
                <Textarea
                  rows={4}
                  placeholder="୧. ତ୍ରିଭୁଜର ତିନିକୋଣର ସମଷ୍ଟି କେତେ?&#10;A. ୯୦°&#10;B. ୧୮୦°&#10;C. ୩୬୦°&#10;D. ୨୭୦°"
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                  className="font-mono text-xs"
                />
                <Button type="button" size="sm" onClick={readPaste} disabled={!paste.trim()} className="text-xs">
                  ପ୍ରଶ୍ନ ପଢ଼ି ଯୋଡ଼ନ୍ତୁ
                </Button>
              </div>
            )}

            {/* Photo OCR */}
            {activeMode === "photo" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-semibold">ଗ୍ୟାଲେରୀରୁ ପ୍ରଶ୍ନପତ୍ର ଫଟୋ ବାଛନ୍ତୁ (OCR):</label>
                <Input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={scanning} className="text-xs" />
                {scanning && (
                  <p className="text-xs text-primary flex items-center gap-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> ବିଦ୍ୟା AI ଫଟୋରୁ ପ୍ରଶ୍ନ ପଢୁଛି...
                  </p>
                )}
              </div>
            )}

            {/* Question Cards List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">ପ୍ରଶ୍ନ ସମୂହ ({questions.length})</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setQuestions((q) => [...q, blank()])}
                  className="h-7 text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> ନୂଆ ପ୍ରଶ୍ନ ଯୋଡ଼ନ୍ତୁ
                </Button>
              </div>

              {questions.map((q, idx) => (
                <div key={idx} className="rounded-lg border bg-card p-3 space-y-2 text-xs shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-primary">ପ୍ରଶ୍ନ #{idx + 1}</span>
                    {questions.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setQuestions((all) => all.filter((_, j) => j !== idx))}
                        className="h-6 w-6 p-0 text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="ପ୍ରଶ୍ନର ବିବରଣୀ ଲେଖନ୍ତୁ..."
                    value={q.question}
                    onChange={(e) => update(idx, { question: e.target.value })}
                    className="text-xs"
                  />
                  <Input
                    placeholder="ଚିତ୍ର ସମ୍ପର୍କିତ ନୋଟ୍ (ଇଚ୍ଛାଧୀନ, ଯଥା: ଚିତ୍ରରେ ∠ABC = 90° ଦିଆଯାଇଛି)"
                    value={q.diagram_note ?? ""}
                    onChange={(e) => update(idx, { diagram_note: e.target.value })}
                    className="text-[11px] bg-muted/20"
                  />
                  <div className="grid gap-2 sm:grid-cols-2 pt-1">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name={`correct-${idx}`}
                          checked={q.correct_index === oi}
                          onChange={() => update(idx, { correct_index: oi })}
                          className="h-3.5 w-3.5 text-primary"
                          title="ସଠିକ୍ ଉତ୍ତର ବାଛନ୍ତୁ"
                        />
                        <Input
                          placeholder={`ବିକଳ୍ପ ${String.fromCharCode(65 + oi)}`}
                          value={opt}
                          onChange={(e) => {
                            const opts = [...q.options];
                            opts[oi] = e.target.value;
                            update(idx, { options: opts });
                          }}
                          className="text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Button type="submit" disabled={busy} className="w-full text-xs font-bold gap-1.5">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {busy ? "ପ୍ରକାଶିତ ହେଉଛି..." : "ଅନଲାଇନ୍ ପରୀକ୍ଷା ପ୍ରକାଶ କରନ୍ତୁ (Publish Exam)"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
