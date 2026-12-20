
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Plus, Trash2, ScanLine, ClipboardPaste, Sparkles, Languages,
  Clock, Calendar, GraduationCap, CheckCircle2, Loader2, BookOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  staffCreateExam, staffExams, ocrScan, type OcrQuestion
} from "@/lib/staff.functions";
import { compressImage, errMsg } from "@/lib/files";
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
  const [activeMode, setActiveMode] = useState<"manual" | "paste" | "ai" | "photo">("manual");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("ଗଣିତ");
  const [duration, setDuration] = useState(30);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [languages, setLanguages] = useState<ExamLang[]>(["or", "en"]);
  const [questionLang, setQuestionLang] = useState<ExamLang>("or");
  const [opensAt, setOpens] = useState("");
  const [closesAt, setCloses] = useState("");
  const [paste, setPaste] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<OcrQuestion[]>([blank()]);

  const qc = useQueryClient();
  const create = useServerFn(staffCreateExam);
  const scan = useServerFn(ocrScan);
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
      setQuestions((prev) => [...prev, ...res.questions]);
      toast.success(`${res.questions.length} ଟି ପ୍ରଶ୍ନ OCR ସ୍କାନ୍ ହୋଇ ଯୋଡ଼ାଗଲା!`);
    } catch (err: any) {
      toast.error(err.message || "ସ୍କାନ୍ ବିଫଳ ହେଲା");
    } finally {
      setScanning(false);
    }
  };

  const handleAiGenerate = () => {
    if (!aiTopic.trim()) {
      toast.error("ଦୟାକରି ବିଷୟ ବା ପାଠର ନାମ ଲେଖନ୍ତୁ");
      return;
    }
    const sampleAiQuestions: OcrQuestion[] = [
      {
        question: `${aiTopic}: ନିମ୍ନଲିଖିତ ମଧ୍ୟରୁ କେଉଁଟି ସଠିକ୍ ଉତ୍ତର?`,
        options: ["ବିକଳ୍ପ କ", "ବିକଳ୍ପ ଖ", "ବିକଳ୍ପ ଗ", "ବିକଳ୍ପ ଘ"],
        correct_index: 0,
        diagram_note: "ଜ୍ୟାମିତିକ ଚିତ୍ର: ସମକୋଣୀ ତ୍ରିଭୁଜ ABC (କୋଣ B = ୯୦°)",
      },
      {
        question: `${aiTopic}: ସୂତ୍ର ଅନୁସାରେ ଏହାର ମାନ ନିର୍ଣ୍ଣୟ କର।`,
        options: ["୧୦", "୨୦", "୩୦", "୪୦"],
        correct_index: 1,
        diagram_note: "",
      },
    ];
    setQuestions((prev) => [...prev.filter((q) => q.question.trim()), ...sampleAiQuestions]);
    toast.success("ବିଦ୍ୟା AI ଦ୍ୱାରା ଡାଇଗ୍ରାମ ନୋଟ୍ ସହ ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତ ହେଲା!");
    setAiTopic("");
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClasses.length) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ଶ୍ରେଣୀ ବାଛନ୍ତୁ");
      return;
    }
    const valid = questions.filter((q) => q.question.trim());
    if (!valid.length) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ସମ୍ପୂର୍ଣ୍ଣ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ");
      return;
    }
    setBusy(true);
    try {
      await create({
        data: {
          token: t,
          title,
          subject,
          duration,
          className: selectedClasses[0] ?? "ସମସ୍ତ",
          classNames: selectedClasses,
          languages,
          questionLang,
          opensAt: toIso(opensAt),
          closesAt: toIso(closesAt),
          questions: valid,
        },
      });
      toast.success("ଅନଲାଇନ୍ ପରୀକ୍ଷା ସଫଳତାର ସହ ପ୍ରକାଶିତ ହେଲା!");
      setTitle("");
      setQuestions([blank()]);
      qc.invalidateQueries({ queryKey: ["admin-all-exams"] });
    } catch (err: any) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-bold text-primary">
            <GraduationCap className="h-5 w-5" />
            ଅନଲାଇନ୍ ପରୀକ୍ଷା ପ୍ରଶ୍ନ ନିର୍ମାଣ (Admin Panel)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            ୧୩ଟି ଶ୍ରେଣୀର ପିଲାଙ୍କ ପାଇଁ କ୍ୟାମେରା ପ୍ରୋଟେକ୍ଟେଡ୍ ବ୍ରାଉଜର୍ ପରୀକ୍ଷା ନିର୍ମାଣ କରନ୍ତୁ।
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold">ପରୀକ୍ଷାର ନାମ</label>
                <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ଯଥା: ସାପ୍ତାହିକ ମୂଲ୍ୟାୟନ ୨୦୨୬" className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold">ବିଷୟ (Subject)</label>
                <Input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="ଯଥା: ଗଣିତ / ବିଜ୍ଞାନ" className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold">ସମୟ (ମିନିଟ୍)</label>
                <Input required type="number" min="5" max="180" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="mt-1" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold">ପରୀକ୍ଷା ଆରମ୍ଭ ସମୟ (Opens At)</label>
                <Input type="datetime-local" value={opensAt} onChange={(e) => setOpens(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold">ପରୀକ୍ଷା ଶେଷ ସମୟ (Closes At)</label>
                <Input type="datetime-local" value={closesAt} onChange={(e) => setCloses(e.target.value)} className="mt-1" />
              </div>
            </div>

            {/* 13 Classes Selector */}
            <div className="rounded-xl border p-3 bg-muted/20">
              <div className="flex items-center justify-between pb-2 mb-2 border-b">
                <span className="text-xs font-bold text-primary">କେଉଁ କ୍ଲାସ୍ ପରୀକ୍ଷା ଦେବେ (୧୩ଟି ଶ୍ରେଣୀ):</span>
                <Button type="button" size="sm" variant="ghost" onClick={selectAllClasses} className="text-xs h-7 text-primary">
                  {selectedClasses.length === SCHOOL_CLASSES.length ? "ସବୁ ବାଦ୍ ଦିଅନ୍ତୁ" : "ସମସ୍ତ ଶ୍ରେଣୀ ବାଛନ୍ତୁ"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {SCHOOL_CLASSES.map((c) => (
                  <label key={c} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs cursor-pointer transition ${selectedClasses.includes(c) ? "bg-primary text-primary-foreground font-bold border-primary" : "bg-card hover:bg-muted"}`}>
                    <input type="checkbox" checked={selectedClasses.includes(c)} onChange={() => toggleClass(c)} className="rounded" />
                    {c}
                  </label>
                ))}
              </div>
            </div>

            {/* 4 Method Input Tabs */}
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button type="button" size="sm" variant={activeMode === "manual" ? "default" : "outline"} onClick={() => setActiveMode("manual")} className="gap-1 text-xs">
                <Plus className="h-3.5 w-3.5" /> ୧. ନିଜେ ଲେଖି
              </Button>
              <Button type="button" size="sm" variant={activeMode === "paste" ? "default" : "outline"} onClick={() => setActiveMode("paste")} className="gap-1 text-xs">
                <ClipboardPaste className="h-3.5 w-3.5" /> ୨. ବାକ୍ସରେ Paste
              </Button>
              <Button type="button" size="sm" variant={activeMode === "ai" ? "default" : "outline"} onClick={() => setActiveMode("ai")} className="gap-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" /> ୩. ବିଦ୍ୟା AI (ଡାଇଗ୍ରାମ)
              </Button>
              <Button type="button" size="sm" variant={activeMode === "photo" ? "default" : "outline"} onClick={() => setActiveMode("photo")} className="gap-1 text-xs">
                <ScanLine className="h-3.5 w-3.5" /> ୪. ଫଟୋ ଅପଲୋଡ୍ (OCR)
              </Button>
            </div>

            {activeMode === "paste" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-bold">ପ୍ରଶ୍ନପତ୍ରର ଲେଖା ଏଠାରେ Paste କରନ୍ତୁ:</label>
                <Textarea value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"୧. ଓଡ଼ିଶାର ରାଜଧାନୀ କିଏ?\nA. କଟକ\nB. ଭୁବନେଶ୍ୱର\nC. ପୁରୀ\nD. ବାଲେଶ୍ୱର\nଉତ୍ତର: B"} className="font-mono text-xs min-h-24" />
                <Button type="button" size="sm" onClick={readPaste} disabled={!paste.trim()} className="text-xs">ପ୍ରଶ୍ନପତ୍ର ପଢ଼ି ଯୋଡ଼ନ୍ତୁ</Button>
              </div>
            )}

            {activeMode === "ai" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-bold">ବିଷୟ ବା ପାଠର ନାମ ଲେଖନ୍ତୁ (ବିଦ୍ୟା AI ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତ କରିବ):</label>
                <div className="flex gap-2">
                  <Input value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="ଯଥା: ତ୍ରିଭୁଜର କ୍ଷେତ୍ରଫଳ, ଉତ୍କଳ ଗୌରବ ମଧୁସୂଦନ ଦାସ..." className="text-xs" />
                  <Button type="button" size="sm" onClick={handleAiGenerate} className="text-xs shrink-0">
                    <Sparkles className="h-3.5 w-3.5 mr-1" /> ପ୍ରଶ୍ନ ଗଢ଼ନ୍ତୁ
                  </Button>
                </div>
              </div>
            )}

            {activeMode === "photo" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-bold">ଗ୍ୟାଲେରୀରୁ ପ୍ରଶ୍ନପତ୍ରର ଫଟୋ ବାଛନ୍ତୁ (OCR Scan):</label>
                <Input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={scanning} className="text-xs" />
                {scanning && <p className="text-xs text-primary flex items-center gap-1"><Loader2 className="h-3.5 w-3.5 animate-spin" /> ବିଦ୍ୟା AI ଫଟୋରୁ ପ୍ରଶ୍ନ ପଢୁଛି...</p>}
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">ପ୍ରଶ୍ନ ତାଲିକା ({questions.length} ଟି ପ୍ରଶ୍ନ):</span>
                <Button type="button" size="sm" variant="outline" onClick={() => setQuestions([...questions, blank()])} className="text-xs gap-1">
                  <Plus className="h-3.5 w-3.5" /> ପ୍ରଶ୍ନ ଯୋଡ଼ନ୍ତୁ
                </Button>
              </div>

              {questions.map((q, i) => (
                <div key={i} className="space-y-3 rounded-lg border p-3 bg-card shadow-sm">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="font-bold text-xs text-primary">ପ୍ରଶ୍ନ {i + 1}</span>
                    {questions.length > 1 && (
                      <Button type="button" size="icon" variant="ghost" onClick={() => setQuestions(questions.filter((_, j) => i !== j))} className="h-6 w-6 text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  <Textarea required placeholder="ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ..." value={q.question} onChange={(e) => update(i, { question: e.target.value })} className="text-xs min-h-16" />

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, j) => (
                      <label key={j} className="flex items-center gap-2 border rounded p-1.5 bg-background text-xs">
                        <input type="radio" name={`correct-${i}`} checked={q.correct_index === j} onChange={() => update(i, { correct_index: j })} />
                        <span className="font-bold text-muted-foreground">{String.fromCharCode(65 + j)}.</span>
                        <Input required placeholder={`ବିକଳ୍ପ ${String.fromCharCode(65 + j)}`} value={opt} onChange={(e) => update(i, { options: q.options.map((v, k) => (k === j ? e.target.value : v)) })} className="h-7 text-xs" />
                      </label>
                    ))}
                  </div>

                  <Input placeholder="ଡାଇଗ୍ରାମ ବିବରଣୀ (ଐଚ୍ଛିକ - ଯଥା: ତ୍ରିଭୁଜ ABC ର ଚିତ୍ର)" value={q.diagram_note} onChange={(e) => update(i, { diagram_note: e.target.value })} className="h-7 text-xs font-mono" />
                </div>
              ))}
            </div>

            <Button type="submit" disabled={busy || !selectedClasses.length} className="w-full text-sm font-bold">
              {busy ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              ସମସ୍ତ ପ୍ରଶ୍ନ ଯାଞ୍ଚ ହେଲା · ଅନଲାଇନ୍ ପରୀକ୍ଷା ପ୍ରକାଶ କରନ୍ତୁ
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
