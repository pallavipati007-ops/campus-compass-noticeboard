
import { useState } from "react";
import { Printer, FileText, Plus, Trash2, Sparkles, BookOpen, ClipboardPaste, ScanLine, Loader2, Calendar } from "lucide-react";
import { ocrScan, staffAiGenerateQuestions, staffGenerateWeeklyNotes } from "@/lib/staff.functions";
import { compressImage } from "@/lib/files";
import { SCHOOL_CLASSES, parsePastedQuestions } from "@/lib/portal-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { printDocument } from "./admit-print";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

interface OfflineQuestion {
  id: string;
  section: "A" | "B" | "C";
  text: string;
  marks: number;
  options?: string[]; // for Section A MCQ
  orText?: string;    // for Section C Long questions
}

export function generateQuestionPaperHtml(
  meta: {
    schoolNameOr: string;
    schoolNameEn: string;
    examTitle: string;
    className: string;
    subject: string;
    time: string;
    fullMarks: number;
  },
  questions: OfflineQuestion[],
): string {
  const secA = questions.filter((q) => q.section === "A");
  const secB = questions.filter((q) => q.section === "B");
  const secC = questions.filter((q) => q.section === "C");

  const renderSection = (title: string, list: OfflineQuestion[], startIdx: number) => {
    if (!list.length) return "";
    return `
      <div style="margin-top: 18px;">
        <div style="font-weight: bold; font-size: 14px; text-decoration: underline; margin-bottom: 8px; text-align: center;">
          ${title}
        </div>
        ${list
          .map((q, i) => {
            const num = startIdx + i;
            let optHtml = "";
            if (q.options && q.options.length > 0) {
              optHtml = `
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; margin-left: 24px; margin-top: 4px; font-size: 13px;">
                  ${q.options.map((opt, oi) => `<div>(${String.fromCharCode(65 + oi)}) ${opt}</div>`).join("")}
                </div>`;
            }
            let orHtml = "";
            if (q.orText) {
              orHtml = `
                <div style="text-align: center; font-weight: bold; margin: 6px 0; font-size: 12px;">-- କିମ୍ବା --</div>
                <div style="margin-left: 20px; font-size: 13px;">${q.orText}</div>`;
            }
            return `
              <div style="margin-bottom: 10px; page-break-inside: avoid;">
                <div style="display: flex; justify-content: space-between; font-size: 13.5px; line-height: 1.4;">
                  <div style="flex: 1;"><strong>${num}.</strong> ${q.text}</div>
                  <div style="min-width: 40px; text-align: right; font-weight: bold;">[${q.marks}]</div>
                </div>
                ${optHtml}
                ${orHtml}
              </div>`;
          })
          .join("")}
      </div>`;
  };

  let cur = 1;
  const hA = renderSection("ବିଭାଗ - 'କ' (ବସ୍ତୁନିଷ୍ଠ ପ୍ରଶ୍ନୋତ୍ତର / MCQ)", secA, cur);
  cur += secA.length;
  const hB = renderSection("ବିଭାଗ - 'ଖ' (ସଂକ୍ଷିପ୍ତ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ)", secB, cur);
  cur += secB.length;
  const hC = renderSection("ବିଭାଗ - 'ଗ' (ଦୀର୍ଘ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ)", secC, cur);

  return `
    <div style="font-family: 'Kalinga', 'Noto Sans Oriya', 'Arial', sans-serif; padding: 24px; max-width: 800px; margin: 0 auto; color: #111; position: relative;">
      
            <!-- School Official Round Logo Watermark -->
      <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.07; pointer-events: none; z-index: 0;">
        <img src="/favicon.png" alt="SSVM Logo" style="width: 300px; height: 300px; border-radius: 50%; object-fit: cover;" />
      </div>
      

      <!-- Letterhead Header -->
      <div style="text-align: center; border-bottom: 2.5px double #1e3a8a; padding-bottom: 12px; margin-bottom: 14px;">
        <div style="font-size: 12px; font-weight: bold; color: #991b1b; letter-spacing: 1px;">॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥</div>
        <div style="font-size: 22px; font-weight: 900; color: #1e3a8a; margin: 4px 0;">${meta.schoolNameOr}</div>
        <div style="font-size: 13px; font-weight: 600; color: #475569; text-transform: uppercase;">${meta.schoolNameEn}</div>
        <div style="font-size: 16px; font-weight: bold; color: #111; margin-top: 6px; background: #f1f5f9; display: inline-block; padding: 2px 16px; border-radius: 4px;">
          ${meta.examTitle}
        </div>
      </div>

      <!-- Exam Meta Grid -->
      <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: bold; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; margin-bottom: 12px;">
        <div>ଶ୍ରେଣୀ: <span style="font-weight: normal;">${meta.className}</span></div>
        <div>ବିଷୟ: <span style="font-weight: normal;">${meta.subject}</span></div>
        <div>ସମୟ: <span style="font-weight: normal;">${meta.time}</span></div>
        <div>ପୂର୍ଣ୍ଣସଂଖ୍ୟା: <span style="font-weight: normal;">${meta.fullMarks}</span></div>
      </div>

      <!-- Instruction note -->
      <div style="font-size: 11px; font-style: italic; color: #475569; margin-bottom: 14px; text-align: center;">
        (ସମସ୍ତ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେବା ବାଧ୍ୟତାମୂଳକ। ପ୍ରତ୍ୟେକ ପ୍ରଶ୍ନ ପାର୍ଶ୍ୱରେ ତାହାର ମୂଲ୍ୟାଙ୍କ ପ୍ରଦତ୍ତ ହୋଇଛି।)
      </div>

      <!-- Sections -->
      ${hA}
      ${hB}
      ${hC}

      <!-- Footer -->
      <div style="margin-top: 30px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px;">
        ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା • ବିଦ୍ୟା AI ଦ୍ୱାରା ପ୍ରସ୍ତୁତ
      </div>
    </div>
  `;
}

export function OfflinePaperPrinter({ t }: { t: string }) {
  const [examTitle, setExamTitle] = useState("ସାପ୍ତାହିକ ଅଭ୍ୟାସ ପରୀକ୍ଷା - ୨୦୨୬");
  const [className, setClassName] = useState("ଦଶମ");
  const [subject, setSubject] = useState("ସାହିତ୍ୟ");
  const [time, setTime] = useState("୧ ଘଣ୍ଟା ୩୦ ମିନିଟ୍");
  const [fullMarks, setFullMarks] = useState(50);

  // Modes
  const [activeTab, setActiveTab] = useState<"manual" | "paste" | "ai" | "notes" | "photo">("ai");

  // Vidya AI Question Input
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(8);
  const [aiLoading, setAiLoading] = useState(false);

  // Vidya AI Sunday Notes Input
  const [notesTopic, setNotesTopic] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);

  // Manual / Paste Inputs
  const [pasteText, setPasteText] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);

  const aiGenerate = useServerFn(staffAiGenerateQuestions);
  const notesGenerate = useServerFn(staffGenerateWeeklyNotes);
  const runOcr = useServerFn(ocrScan);

  const [questions, setQuestions] = useState<OfflineQuestion[]>([
    {
      id: "1",
      section: "A",
      text: "କାନ୍ତକବି ଲକ୍ଷ୍ମୀକାନ୍ତ ମହାପାତ୍ରଙ୍କ ରଚିତ ରାଜ୍ୟ ସଙ୍ଗୀତଟିର ନାମ କ'ଣ?",
      marks: 1,
      options: ["ବନ୍ଦେ ଉତ୍କଳ ଜନନୀ", "କଦମ କଦମ ବଢାଏ ଜା", "ସାରେ ଜହାଁ ସେ ଆଚ୍ଛା", "ଜନ ଗଣ ମନ"],
    },
    {
      id: "2",
      section: "A",
      text: "ଓଡ଼ିଆ ଭାଗବତର ରଚୟିତା କିଏ?",
      marks: 1,
      options: ["ଜଗନ୍ନାଥ ଦାସ", "ସାରଳା ଦାସ", "ବଳରାମ ଦାସ", "ଅଚ୍ୟୁତାନନ୍ଦ ଦାସ"],
    },
    {
      id: "3",
      section: "B",
      text: "ମାତୃଭାଷା ଶିକ୍ଷାର ଦୁଇଟି ମୁଖ୍ୟ ଉପାଦେୟତା ସଂକ୍ଷେପରେ ଲେଖ।",
      marks: 2,
    },
    {
      id: "4",
      section: "C",
      text: "ଉତ୍କଳ ଜନନୀଙ୍କ ପ୍ରାକୃତିକ ଶୋଭା ସମ୍ପର୍କରେ ନିଜ ଭାଷାରେ ବର୍ଣ୍ଣନା କର।",
      marks: 5,
      orText: "ସାହିତ୍ୟ ଅଧ୍ୟୟନ ଦ୍ୱାରା ଛାତ୍ରଛାତ୍ରୀଙ୍କ ଚରିତ୍ର ଗଠନ କିପରି ହୁଏ ଲେଖ।",
    },
  ]);
  const [newText, setNewText] = useState("");
  const [newSection, setNewSection] = useState<"A" | "B" | "C">("A");
  const [newMarks, setNewMarks] = useState(1);

  const addQuestion = () => {
    if (!newText.trim()) return;
    setQuestions((p) => [
      ...p,
      {
        id: String(Date.now()),
        section: newSection,
        text: newText.trim(),
        marks: newMarks,
      },
    ]);
    setNewText("");
    toast.success("ପ୍ରଶ୍ନ ଯୋଡ଼ାଗଲା");
  };

  const removeQuestion = (id: string) => {
    setQuestions((p) => p.filter((q) => q.id !== id));
  };

  // ୧. Vidya AI Question Generation
  const handleAiGenerate = async () => {
    if (!aiTopic.trim()) {
      toast.error("ଦୟାକରି ବିଷୟ ବା ଅଧ୍ୟାୟର ନାମ ଲେଖନ୍ତୁ");
      return;
    }
    setAiLoading(true);
    try {
      const res = await aiGenerate({
        data: {
          token: t,
          subject,
          className,
          topic: aiTopic,
          count: aiCount,
          mode: "mixed",
        },
      });
      const parsed = JSON.parse(res.raw);
      if (Array.isArray(parsed.questions)) {
        const mapped: OfflineQuestion[] = parsed.questions.map((q: any, i: number) => ({
          id: String(Date.now() + i),
          section: (q.section === "A" || q.section === "B" || q.section === "C" ? q.section : "A") as "A" | "B" | "C",
          text: q.text || q.question || "",
          marks: Number(q.marks || (q.section === "C" ? 5 : q.section === "B" ? 2 : 1)),
          options: Array.isArray(q.options) && q.options.length ? q.options : undefined,
          orText: q.orText || undefined,
        }));
        setQuestions(mapped);
        toast.success(`ବିଦ୍ୟା AI ${mapped.length} ଟି ପ୍ରଶ୍ନ ସଫଳତାର ସହ ପ୍ରସ୍ତୁତ କଲା (${res.provider})`);
      }
    } catch (e: any) {
      toast.error(e?.message || "ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setAiLoading(false);
    }
  };

  // ୨. Vidya AI Sunday Weekly Notes
  const handleSundayNotes = async () => {
    if (!notesTopic.trim()) {
      toast.error("ଦୟାକରି ସାପ୍ତାହିକ ପାଠର ନାମ ଲେଖନ୍ତୁ");
      return;
    }
    setNotesLoading(true);
    try {
      const res = await notesGenerate({
        data: {
          token: t,
          className,
          subject,
          topic: notesTopic,
        },
      });

      const noteHtml = `
        <div style="font-family: 'Kalinga', 'Noto Sans Oriya', sans-serif; padding: 24px; max-width: 800px; margin: 0 auto; line-height: 1.6; color: #111;">
          <div style="text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 16px;">
            <div style="font-size: 11px; font-weight: bold; color: #991b1b;">॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥</div>
            <div style="font-size: 20px; font-weight: 900; color: #1e3a8a;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</div>
            <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.07; pointer-events: none; z-index: 0;">
            <img src="/favicon.png" alt="SSVM Logo" style="width: 280px; height: 280px; border-radius: 50%; object-fit: cover;" />
          </div>
         <div style="font-size: 15px; font-weight: bold; color: #166534; margin-top: 4px;">ରବିବାର ସାପ୍ତାହିକ ଅଧ୍ୟୟନ ପତ୍ରିକା (Weekly Study Note)</div>
            <div style="font-size: 13px; font-weight: 600; margin-top: 2px;">ଶ୍ରେଣୀ: ${className} • ବିଷୟ: ${subject} • ପ୍ରସଙ୍ଗ: ${notesTopic}</div>
          </div>
          <div style="white-space: pre-wrap; font-size: 14px;">${res.note}</div>
          <div style="margin-top: 24px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px;">
            ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା • ପ୍ରତି ରବିବାର ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ
          </div>
        </div>
      `;
      printDocument(noteHtml);
      toast.success("ରବିବାର ନୋଟ୍ ପ୍ରିଣ୍ଟ ପାଇଁ ପ୍ରସ୍ତୁତ!");
    } catch (e: any) {
      toast.error(e?.message || "ନୋଟ୍ ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setNotesLoading(false);
    }
  };

  // ୩. Paste Box Parser
  const handlePasteParse = () => {
    if (!pasteText.trim()) return;
    const parsed = parsePastedQuestions(pasteText);
    if (!parsed.length) {
      toast.error("ପ୍ରଶ୍ନ ଚିହ୍ନଟ ହୋଇପାରିଲା ନାହିଁ।");
      return;
    }
    const mapped: OfflineQuestion[] = parsed.map((p, i) => ({
      id: String(Date.now() + i),
      section: p.options.length ? "A" : "B",
      text: p.question,
      marks: p.options.length ? 1 : 2,
      ...(p.options.length ? { options: p.options } : {}),
    }));
    setQuestions((prev) => [...prev, ...mapped]);
    setPasteText("");
    toast.success(`${mapped.length} ଟି ପ୍ରଶ୍ନ ଯୋଡ଼ାଗଲା`);
  };

  // ୪. Photo OCR Scan
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const compressed = await compressImage(file, 1600, 0.85);
      const res = await runOcr({
        data: {
          token: t,
          base64: compressed.base64,
          mime: compressed.mime,
          mode: "questions",
          subject,
        },
      });
      if (res.questions?.length) {
        const mapped: OfflineQuestion[] = res.questions.map((q, i) => ({
          id: String(Date.now() + i),
          section: q.options.length ? "A" : "B",
          text: q.question,
          marks: q.options.length ? 1 : 2,
          ...(q.options.length ? { options: q.options } : {}),
        }));
        setQuestions((prev) => [...prev, ...mapped]);
        toast.success(`ଫଟୋରୁ ${mapped.length} ଟି ପ୍ରଶ୍ନ ସଫଳତାର ସହ ପଢ଼ାଗଲା (${res.provider})`);
      }
    } catch (err: any) {
      toast.error(err?.message || "ଫଟୋ ପଢ଼ିବାରେ ତ୍ରୁଟି ଘଟିଲା।");
    } finally {
      setOcrLoading(false);
    }
  };

  // Print Question Paper Action
  const handlePrint = () => {
    const html = generateQuestionPaperHtml(
      {
        schoolNameOr: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
        schoolNameEn: "Sri Saraswati Sisu Vidya Mandir, Sankhula, Bhadrak",
        examTitle,
        className,
        subject,
        time,
        fullMarks,
      },
      questions,
    );
    printDocument(html);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              ଅଫଲାଇନ୍ ପ୍ରଶ୍ନପତ୍ର ପ୍ରିଣ୍ଟର ଓ ରବିବାର ନୋଟ୍ସ (A4 Watermark Print)
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              ସ୍କୁଲର ଅଫିସିଆଲ୍ ୱାଟରମାର୍କ ଲୋଗୋ ସହ A4 ସାଇଜ୍ ପ୍ରଶ୍ନପତ୍ର ଓ ରବିବାର ସାପ୍ତାହିକ ନୋଟ୍ସ ପ୍ରସ୍ତୁତ କରନ୍ତୁ।
            </p>
          </div>
          <Button onClick={handlePrint} className="font-bold gap-2">
            <Printer className="h-4 w-4" /> A4 ପ୍ରଶ୍ନପତ୍ର ପ୍ରିଣ୍ଟ / PDF
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Paper Settings */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5 bg-muted/30 p-3 rounded-lg text-xs">
            <div>
              <Label className="text-xs">ପରୀକ୍ଷା ଶୀର୍ଷକ</Label>
              <Input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} className="text-xs mt-1" />
            </div>
            <div>
              <Label className="text-xs">ଶ୍ରେଣୀ</Label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full h-9 rounded-md border bg-background px-2 text-xs mt-1"
              >
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">ବିଷୟ</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="text-xs mt-1" />
            </div>
            <div>
              <Label className="text-xs">ସମୟ</Label>
              <Input value={time} onChange={(e) => setTime(e.target.value)} className="text-xs mt-1" />
            </div>
            <div>
              <Label className="text-xs">ପୂର୍ଣ୍ଣସଂଖ୍ୟା</Label>
              <Input
                type="number"
                value={fullMarks}
                onChange={(e) => setFullMarks(Number(e.target.value) || 0)}
                className="text-xs mt-1"
              />
            </div>
          </div>

          {/* Mode Selector Tabs */}
          <div className="flex flex-wrap gap-2 border-b pb-2">
            <Button
              size="sm"
              variant={activeTab === "ai" ? "default" : "outline"}
              onClick={() => setActiveTab("ai")}
              className="text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" /> ୧. ବିଦ୍ୟା AI ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତି
            </Button>
            <Button
              size="sm"
              variant={activeTab === "notes" ? "default" : "outline"}
              onClick={() => setActiveTab("notes")}
              className="text-xs gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5" /> ୨. ରବିବାର ସାପ୍ତାହିକ ନୋଟ୍ସ (1 A4 Page)
            </Button>
            <Button
              size="sm"
              variant={activeTab === "manual" ? "default" : "outline"}
              onClick={() => setActiveTab("manual")}
              className="text-xs gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> ୩. ନିଜେ ଲେଖି ଯୋଡ଼ନ୍ତୁ
            </Button>
            <Button
              size="sm"
              variant={activeTab === "paste" ? "default" : "outline"}
              onClick={() => setActiveTab("paste")}
              className="text-xs gap-1.5"
            >
              <ClipboardPaste className="h-3.5 w-3.5" /> ୪. Paste କରନ୍ତୁ
            </Button>
            <Button
              size="sm"
              variant={activeTab === "photo" ? "default" : "outline"}
              onClick={() => setActiveTab("photo")}
              className="text-xs gap-1.5"
            >
              <ScanLine className="h-3.5 w-3.5" /> ୫. ଫଟୋ OCR
            </Button>
          </div>

          {/* Tab 1: Vidya AI Questions */}
          {activeTab === "ai" && (
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/20 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs font-bold text-primary">ଅଧ୍ୟାୟ ବା ପ୍ରସଙ୍ଗ (Topic)</Label>
                  <Input
                    placeholder="ଯଥା: ବନ୍ଦେ ଉତ୍କଳ ଜନନୀ କବିତା କିମ୍ବା ତ୍ରିକୋଣମିତି..."
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    className="text-xs mt-1 bg-background"
                  />
                </div>
                <div className="w-28">
                  <Label className="text-xs font-bold text-primary">ପ୍ରଶ୍ନ ସଂଖ୍ୟା</Label>
                  <Input
                    type="number"
                    min={2}
                    max={20}
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value) || 5)}
                    className="text-xs mt-1 bg-background"
                  />
                </div>
                <Button onClick={handleAiGenerate} disabled={aiLoading} className="text-xs font-bold gap-1.5">
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {aiLoading ? "AI ଲେଖୁଛି..." : "ପ୍ରଶ୍ନପତ୍ର ବନାନ୍ତୁ"}
                </Button>
              </div>
            </div>
          )}

          {/* Tab 2: Sunday Weekly Notes */}
          {activeTab === "notes" && (
            <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px]">
                  <Label className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    ରବିବାର ସାପ୍ତାହିକ ପାଠର ପ୍ରସଙ୍ଗ (Topic)
                  </Label>
                  <Input
                    placeholder="ଯଥା: ବୀଜଗଣିତର ମୁଖ୍ୟ ସୂତ୍ରାବଳୀ ବା ଓଡ଼ିଆ ବ୍ୟାକରଣ କାରକ..."
                    value={notesTopic}
                    onChange={(e) => setNotesTopic(e.target.value)}
                    className="text-xs mt-1 bg-background"
                  />
                </div>
                <Button
                  onClick={handleSundayNotes}
                  disabled={notesLoading}
                  className="bg-emerald-700 hover:bg-emerald-800 text-xs font-bold gap-1.5"
                >
                  {notesLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                  {notesLoading ? "ନୋଟ୍ ଲେଖୁଛି..." : "୧ ପୃଷ୍ଠା A4 ନୋଟ୍ ପ୍ରିଣ୍ଟ କରନ୍ତୁ"}
                </Button>
              </div>
            </div>
          )}

          {/* Tab 3: Manual Input */}
          {activeTab === "manual" && (
            <div className="p-3 bg-muted/20 rounded-lg border space-y-2">
              <div className="flex flex-wrap gap-2 items-end">
                <div className="flex-1 min-w-[240px]">
                  <Label className="text-xs">ପ୍ରଶ୍ନର ବିବରଣୀ</Label>
                  <Input
                    placeholder="ନୂଆ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ..."
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    className="text-xs mt-1"
                  />
                </div>
                <div className="w-28">
                  <Label className="text-xs">ବିଭାଗ</Label>
                  <select
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value as any)}
                    className="w-full h-9 rounded-md border bg-background px-2 text-xs mt-1"
                  >
                    <option value="A">ବିଭାଗ 'କ' (MCQ)</option>
                    <option value="B">ବିଭାଗ 'ଖ' (ସଂକ୍ଷିପ୍ତ)</option>
                    <option value="C">ବିଭାଗ 'ଗ' (ଦୀର୍ଘ)</option>
                  </select>
                </div>
                <div className="w-20">
                  <Label className="text-xs">ମାର୍କ</Label>
                  <Input
                    type="number"
                    value={newMarks}
                    onChange={(e) => setNewMarks(Number(e.target.value) || 1)}
                    className="text-xs mt-1"
                  />
                </div>
                <Button onClick={addQuestion} size="sm" className="text-xs">
                  ଯୋଡ଼ନ୍ତୁ
                </Button>
              </div>
            </div>
          )}

          {/* Tab 4: Paste Input */}
          {activeTab === "paste" && (
            <div className="p-3 bg-muted/20 rounded-lg border space-y-2">
              <Label className="text-xs">ପ୍ରଶ୍ନ ଟେକ୍ସଟ୍ ଏଠାରେ Paste କରନ୍ତୁ:</Label>
              <Textarea
                rows={3}
                placeholder="୧. ପ୍ରଶ୍ନ ବିବରଣୀ..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                className="text-xs font-mono"
              />
              <Button onClick={handlePasteParse} size="sm" className="text-xs">
                ପଢ଼ି ଯୋଡ଼ନ୍ତୁ
              </Button>
            </div>
          )}

          {/* Tab 5: Photo OCR */}
          {activeTab === "photo" && (
            <div className="p-3 bg-muted/20 rounded-lg border space-y-2">
              <Label className="text-xs">ପ୍ରଶ୍ନପତ୍ରର ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ (OCR):</Label>
              <Input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={ocrLoading} className="text-xs" />
              {ocrLoading && (
                <p className="text-xs text-primary flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> ବିଦ୍ୟା AI ଫଟୋ ପଢ଼ୁଛି...
                </p>
              )}
            </div>
          )}

          {/* Question List Preview */}
          <div className="space-y-2 pt-2">
            <div className="font-bold text-xs text-muted-foreground">
              ପ୍ରସ୍ତୁତ ପ୍ରଶ୍ନପତ୍ର ତାଲିକା ({questions.length} ଟି ପ୍ରଶ୍ନ):
            </div>
            {questions.map((q, i) => (
              <div key={q.id} className="flex items-start justify-between gap-3 p-2.5 rounded border bg-card text-xs">
                <div className="flex-1">
                  <span className="font-bold text-primary mr-1">
                    [{q.section}] {i + 1}.
                  </span>
                  <span>{q.text}</span>
                  {q.options && (
                    <div className="text-muted-foreground mt-1 grid grid-cols-2 gap-1 text-[11px]">
                      {q.options.map((opt, oi) => (
                        <div key={oi}>
                          ({String.fromCharCode(65 + oi)}) {opt}
                        </div>
                      ))}
                    </div>
                  )}
                  {q.orText && (
                    <div className="text-muted-foreground text-[11px] mt-1 italic">
                      କିମ୍ବା: {q.orText}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold bg-muted px-1.5 py-0.5 rounded text-[11px]">
                    {q.marks} ମାର୍କ
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeQuestion(q.id)}
                    className="h-6 w-6 p-0 text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
