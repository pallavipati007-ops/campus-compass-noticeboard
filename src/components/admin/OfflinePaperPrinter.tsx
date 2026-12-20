import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer, FileText, Plus, Trash2, Sparkles, BookOpen, ClipboardPaste, ScanLine, Loader2 } from "lucide-react";
import { adminList } from "@/lib/admin.functions";
import { ocrScan } from "@/lib/staff.functions";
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

export function generateQuestionPaperHtml(meta: {
  schoolNameOr: string;
  schoolNameEn: string;
  examTitle: string;
  className: string;
  subject: string;
  fullMarks: number;
  timeDuration: string;
  instructions: string;
}, questions: OfflineQuestion[]) {
  const secA = questions.filter((q) => q.section === "A");
  const secB = questions.filter((q) => q.section === "B");
  const secC = questions.filter((q) => q.section === "C");

  const totalA = secA.reduce((sum, q) => sum + q.marks, 0);
  const totalB = secB.reduce((sum, q) => sum + q.marks, 0);
  const totalC = secC.reduce((sum, q) => sum + q.marks, 0);

    return `
    <div style="font-family:'Noto Sans Odia',Arial,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#000;background:#fff;line-height:1.5;position:relative;">
      <!-- School Logo Watermark on Every Printed Page -->
      <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:44px;font-weight:900;color:rgba(185,28,28,0.06);pointer-events:none;z-index:0;text-align:center;width:100%;text-transform:uppercase;line-height:1.4;">
        ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର<br/><span style="font-size:28px;">ଶଙ୍ଖୁଳା, ଭଦ୍ରକ</span>
      </div>

      <!-- Letterhead Header -->

      <div style="text-align:center;border-bottom:2px double #000;padding-bottom:12px;margin-bottom:16px;">
        <div style="font-size:14px;font-weight:bold;letter-spacing:1px;color:#555;">॥ ସର୍ବେ ଭବନ୍ତୁ ସୁଖିନଃ ॥</div>
        <div style="font-size:22px;font-weight:900;margin-top:2px;">${meta.schoolNameOr}</div>
        <div style="font-size:15px;font-weight:700;letter-spacing:0.5px;">${meta.schoolNameEn}</div>
        <div style="font-size:17px;font-weight:bold;margin-top:8px;text-decoration:underline;">${meta.examTitle}</div>
      </div>

      <!-- Exam Meta Row -->
      <div style="display:flex;justify-content:space-between;border-bottom:1px solid #000;padding-bottom:8px;margin-bottom:12px;font-size:14px;font-weight:bold;">
        <div>ଶ୍ରେଣୀ: ${meta.className}</div>
        <div>ବିଷୟ: ${meta.subject}</div>
        <div>ସମୟ: ${meta.timeDuration}</div>
        <div>ପୂର୍ଣ୍ଣ ସଂଖ୍ୟା: ${meta.fullMarks}</div>
      </div>

      <!-- Instructions -->
      ${meta.instructions ? `
        <div style="font-size:12px;font-style:italic;margin-bottom:16px;background:#f8f8f8;padding:6px 10px;border-left:3px solid #333;">
          <strong>ସାଧାରଣ ନିର୍ଦ୍ଦେଶାବଳୀ:</strong> ${meta.instructions}
        </div>
      ` : ""}
  `;
}
export function renderSectionsToHtml(metaHtml: string, questions: OfflineQuestion[]) {
  const secA = questions.filter((q) => q.section === "A");
  const secB = questions.filter((q) => q.section === "B");
  const secC = questions.filter((q) => q.section === "C");

  const totalA = secA.reduce((sum, q) => sum + q.marks, 0);
  const totalB = secB.reduce((sum, q) => sum + q.marks, 0);
  const totalC = secC.reduce((sum, q) => sum + q.marks, 0);

  let body = metaHtml;

  // Section A
  if (secA.length > 0) {
    body += `
      <div style="margin-top:16px;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:15px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;">
          <span>'କ' ବିଭାଗ (ବହୁବିକଳ୍ପ ପ୍ରଶ୍ନ / Objective Questions)</span>
          <span>[${totalA} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:14px;">
          ${secA.map((q) => `
            <li style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
              ${q.options && q.options.length > 0 ? `
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px;font-size:13px;">
                  ${q.options.map((opt, i) => `<div>(${String.fromCharCode(97 + i)}) ${opt}</div>`).join("")}
                </div>
              ` : ""}
            </li>
          `).join("")}
        </ol>
      </div>
    `;
  }

  // Section B
  if (secB.length > 0) {
    body += `
      <div style="margin-top:20px;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:15px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;">
          <span>'ଖ' ବିଭାଗ (ସଂକ୍ଷିପ୍ତ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ / Short Questions)</span>
          <span>[${totalB} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:14px;" start="${secA.length + 1}">
          ${secB.map((q) => `
            <li style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
            </li>
          `).join("")}
        </ol>
      </div>
    `;
  }

  // Section C
  if (secC.length > 0) {
    body += `
      <div style="margin-top:20px;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:15px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;">
          <span>'ଗ' ବିଭାଗ (ଦୀର୍ଘ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ / Long Questions)</span>
          <span>[${totalC} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:14px;" start="${secA.length + secB.length + 1}">
          ${secC.map((q) => `
            <li style="margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
              ${q.orText ? `
                <div style="text-align:center;font-weight:bold;margin:6px 0;font-size:12px;">-- କିମ୍ବା (OR) --</div>
                <div>${q.orText}</div>
              ` : ""}
            </li>
          `).join("")}
        </ol>
      </div>
    `;
  }

  body += `
      <div style="text-align:center;margin-top:32px;font-size:12px;color:#777;border-top:1px dashed #aaa;padding-top:8px;">
        ॥ ଶୁଭମ୍ଭୂୟାତ୍ ॥
      </div>
    </div>
  `;
  return body;
}
export function OfflinePaperPrinter({ t }: { t: string }) {
    const [activeMode, setActiveMode] = useState<"manual" | "paste" | "ai" | "photo">("manual");
  const [pastedText, setPastedText] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [scanning, setScanning] = useState(false);
  const scanFn = useServerFn(ocrScan);

  const handleReadPaste = () => {
    const cards = parsePastedQuestions(pastedText);
    if (!cards.length) {
      toast.error("କୌଣସି ପ୍ରଶ୍ନ ଚିହ୍ନଟ ହେଲା ନାହିଁ। ପ୍ରତ୍ୟେକ ପ୍ରଶ୍ନକୁ ନମ୍ବର ସହ ଆରମ୍ଭ କରନ୍ତୁ।");
      return;
    }
    const converted = cards.map((c, i) => ({
      id: String(Date.now() + i),
      section: (c.options.length >= 2 ? "A" : "B") as "A" | "B" | "C",
      text: c.question,
      marks: c.options.length >= 2 ? 1 : 2,
      ...(c.options.length >= 2 ? { options: c.options } : {}),
    }));
    setQuestions((prev) => [...prev, ...converted]);
    setPastedText("");
    toast.success(`${converted.length} ଟି ପ୍ରଶ୍ନ ସଫଳତାର ସହ ଯୋଡ଼ାଗଲା।`);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const img = await compressImage(file);
      const res = await scanFn({ data: { token: t, ...img, mode: "questions", subject: meta.subject } });
      if (!res.questions?.length) throw new Error("ଫଟୋରୁ ପ୍ରଶ୍ନ ପଢ଼ିହେଲା ନାହିଁ। ସଫା ଫଟୋ ଦିଅନ୍ତୁ।");
      const converted = res.questions.map((q, i) => ({
        id: String(Date.now() + i),
        section: (q.options?.length >= 2 ? "A" : "B") as "A" | "B" | "C",
        text: q.question,
        marks: q.options?.length >= 2 ? 1 : 2,
        ...(q.options?.length && q.options.length >= 2 ? { options: q.options } : {}),
      }));
      setQuestions((prev) => [...prev, ...converted]);
      toast.success(`${converted.length} ଟି ପ୍ରଶ୍ନ ସ୍କାନ୍ ହୋଇ ଯୋଡ଼ାଗଲା!`);
    } catch (err: any) {
      toast.error(err.message || "ସ୍କାନ୍ ବିଫଳ ହେଲା");
    } finally {
      setScanning(false);
    }
  };

  const [meta, setMeta] = useState({
    schoolNameOr: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
    schoolNameEn: "SRI SARASWATI SISU VIDYA MANDIR, SANKHULA",
    examTitle: "ବାର୍ଷିକ ପରୀକ୍ଷା ୨୦୨୬",
    className: "ଦଶମ (Class 10)",
    subject: "ସାହିତ୍ୟ (MIL)",
    fullMarks: 50,
    timeDuration: "୨ ଘଣ୍ଟା",
    instructions: "ସମସ୍ତ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେବା ବାଧ୍ୟତାମୂଳକ। ଦକ୍ଷିଣ ପାର୍ଶ୍ୱରେ ଥିବା ସଂଖ୍ୟା ପ୍ରଶ୍ନର ମୂଲ୍ୟ ସୂଚାଉଛି।",
  });

  const [questions, setQuestions] = useState<OfflineQuestion[]>([
    { id: "1", section: "A", text: "ବନ୍ଦେ ଉତ୍କଳ ଜନନୀ କାହାର ରଚନା?", marks: 1, options: ["କାନ୍ତକବି ଲକ୍ଷ୍ମୀକାନ୍ତ", "ଉପେନ୍ଦ୍ର ଭଞ୍ଜ", "ରାଧାନାଥ ରାୟ", "ମଧୁସୂଦନ ରାଓ"] },
    { id: "2", section: "A", text: "ଉତ୍କଳର କେଉଁ ନଦୀ ପବିତ୍ର ବୋଲି ବର୍ଣ୍ଣିତ?", marks: 1, options: ["ମହାନଦୀ", "ବୈତରଣୀ", "ଶାଳନ୍ଦୀ", "ବ୍ରାହ୍ମଣୀ"] },
    { id: "3", section: "B", text: "ମାତୃଭାଷା ଶିକ୍ଷାର ମହତ୍ତ୍ୱ ଦୁଇଟି ବାକ୍ୟରେ ବୁଝାଅ।", marks: 2 },
    { id: "4", section: "C", text: "ଉତ୍କଳ ଜନନୀଙ୍କ ପ୍ରାକୃତିକ ଶୋଭା ସମ୍ପର୍କରେ ବର୍ଣ୍ଣନା କର।", marks: 5, orText: "ସାହିତ୍ୟ ଚର୍ଚ୍ଚା ଦ୍ୱାରା ମାନସିକ ବିକାଶ କିପରି ହୁଏ ଲେଖ।" }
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
        marks: Number(newMarks) || 1,
      },
    ]);
    setNewText("");
  };

  const deleteQuestion = (id: string) => {
    setQuestions((p) => p.filter((q) => q.id !== id));
  };

  const handlePrint = () => {
    const rawMetaHtml = generateQuestionPaperHtml(meta, questions);
    const fullHtml = renderSectionsToHtml(rawMetaHtml, questions);
    printDocument(`${meta.className}_${meta.subject}_Paper`, fullHtml);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="bg-primary/5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
              <BookOpen className="h-4 w-4" />
              <span>ଅଫଲାଇନ୍ ପ୍ରଶ୍ନପତ୍ର ନିର୍ମାତା (A4 Question Paper Generator)</span>
            </CardTitle>
            <Button onClick={handlePrint} className="gap-1.5 text-xs font-bold">
              <Printer className="h-4 w-4" />
              <span>A4 PDF ପ୍ରିଣ୍ଟ କରନ୍ତୁ</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4 text-xs">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-xs">ପରୀକ୍ଷା ଶୀର୍ଷକ (Exam Title)</Label>
              <Input value={meta.examTitle} onChange={(e) => setMeta({ ...meta, examTitle: e.target.value })} className="mt-1 text-xs" />
            </div>
            <div>
              <Label className="text-xs">ଶ୍ରେଣୀ (Class)</Label>
              <Input value={meta.className} onChange={(e) => setMeta({ ...meta, className: e.target.value })} className="mt-1 text-xs" />
            </div>
            <div>
              <Label className="text-xs">ବିଷୟ (Subject)</Label>
              <Input value={meta.subject} onChange={(e) => setMeta({ ...meta, subject: e.target.value })} className="mt-1 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">ପୂର୍ଣ୍ଣ ସଂଖ୍ୟା (Marks)</Label>
                <Input type="number" value={meta.fullMarks} onChange={(e) => setMeta({ ...meta, fullMarks: Number(e.target.value) })} className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">ସମୟ (Duration)</Label>
                <Input value={meta.timeDuration} onChange={(e) => setMeta({ ...meta, timeDuration: e.target.value })} className="mt-1 text-xs" />
              </div>
            </div>
          </div>

                    {/* 4 Mode Selector Tabs */}
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            <Button size="sm" variant={activeMode === "manual" ? "default" : "outline"} onClick={() => setActiveMode("manual")} className="gap-1 text-xs">
              <Plus className="h-3.5 w-3.5" /> ୧. ନିଜେ ଲେଖି
            </Button>
            <Button size="sm" variant={activeMode === "paste" ? "default" : "outline"} onClick={() => setActiveMode("paste")} className="gap-1 text-xs">
              <ClipboardPaste className="h-3.5 w-3.5" /> ୨. ବାକ୍ସରେ Paste
            </Button>
            <Button size="sm" variant={activeMode === "ai" ? "default" : "outline"} onClick={() => setActiveMode("ai")} className="gap-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> ୩. ବିଦ୍ୟା AI
            </Button>
            <Button size="sm" variant={activeMode === "photo" ? "default" : "outline"} onClick={() => setActiveMode("photo")} className="gap-1 text-xs">
              <ScanLine className="h-3.5 w-3.5" /> ୪. ଫଟୋ ଅପଲୋଡ୍ (OCR)
            </Button>
          </div>

          {activeMode === "paste" && (
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <Label className="text-xs font-bold">ପ୍ରଶ୍ନପତ୍ରର ଲେଖା ଏଠାରେ Paste କରନ୍ତୁ:</Label>
              <Textarea value={pastedText} onChange={(e) => setPastedText(e.target.value)} placeholder="୧. ଉତ୍କଳ ଜନନୀ କାହାର ରଚନା?&#10;A. ଲକ୍ଷ୍ମୀକାନ୍ତ ମହାପାତ୍ର&#10;B. ଉପେନ୍ଦ୍ର ଭଞ୍ଜ..." className="font-mono text-xs min-h-24" />
              <Button size="sm" onClick={handleReadPaste} disabled={!pastedText.trim()} className="text-xs">ପ୍ରଶ୍ନପତ୍ର ପଢ଼ି ଯୋଡ଼ନ୍ତୁ</Button>
            </div>
          )}

          {activeMode === "photo" && (
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <Label className="text-xs font-bold">ଗ୍ୟାଲେରୀରୁ ପ୍ରଶ୍ନପତ୍ରର ଫଟୋ ବାଛନ୍ତୁ (OCR Scan):</Label>
              <Input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={scanning} className="text-xs" />
              {scanning && <p className="text-xs text-primary flex items-center gap-1"><Loader2 className="h-3.5 w-3.5 animate-spin" /> ବିଦ୍ୟା AI ଫଟୋରୁ ପ୍ରଶ୍ନ ପଢୁଛି...</p>}
            </div>
          )}

          {/* Add Question Box */}
          <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
            <div className="font-bold text-primary flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              <span>ନୂଆ ପ୍ରଶ୍ନ ଯୋଡ଼ନ୍ତୁ</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <div>
                <Label className="text-xs">ବିଭାଗ (Section)</Label>
                <select value={newSection} onChange={(e) => setNewSection(e.target.value as any)} className="mt-1 w-full rounded border bg-background p-1.5 text-xs">
                  <option value="A">'କ' ବିଭାଗ (MCQ - 1 Mark)</option>
                  <option value="B">'ଖ' ବିଭାଗ (Short - 2/3 Marks)</option>
                  <option value="C">'ଗ' ବିଭାଗ (Long - 5 Marks)</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">ନମ୍ବର (Marks)</Label>
                <Input type="number" value={newMarks} onChange={(e) => setNewMarks(Number(e.target.value))} className="mt-1 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ</Label>
                <Input value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="ପ୍ରଶ୍ନର ବିବରଣୀ..." className="mt-1 text-xs" />
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <Button size="sm" onClick={addQuestion} className="gap-1 text-xs">
                <Plus className="h-3.5 w-3.5" /> ଯୋଡ଼ନ୍ତୁ
              </Button>
            </div>
          </div>
                  

          {/* Questions List */}
          <div className="space-y-2">
            <div className="font-bold text-xs text-foreground">ପ୍ରଶ୍ନପତ୍ରର ବର୍ତ୍ତମାନର ପ୍ରଶ୍ନସମୂହ ({questions.length}):</div>
            <div className="space-y-1.5">
              {questions.map((q, idx) => (
                <div key={q.id} className="flex items-center justify-between gap-2 rounded border bg-card p-2 text-xs">
                  <div className="space-x-1.5">
                    <span className="font-bold text-primary">[{q.section}]</span>
                    <span>{idx + 1}. {q.text}</span>
                    <span className="text-muted-foreground font-semibold">({q.marks} ମାର୍କ)</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteQuestion(q.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
