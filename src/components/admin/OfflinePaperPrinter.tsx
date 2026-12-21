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
    fullMarks: number;
    timeDuration: string;
    instructions: string;
  },
  questions: OfflineQuestion[],
) {
  const secA = questions.filter((q) => q.section === "A");
  const secB = questions.filter((q) => q.section === "B");
  const secC = questions.filter((q) => q.section === "C");

  const totalA = secA.reduce((sum, q) => sum + q.marks, 0);
  const totalB = secB.reduce((sum, q) => sum + q.marks, 0);
  const totalC = secC.reduce((sum, q) => sum + q.marks, 0);

  return `
    <div style="font-family:'Noto Sans Odia',Arial,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#000;background:#fff;line-height:1.5;position:relative;">
      <!-- Official SSVM Sankhula Watermark on Every Printed Page -->
      <div style="position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-25deg);font-size:32px;font-weight:900;color:rgba(185,28,28,0.06);pointer-events:none;z-index:0;text-align:center;width:100%;text-transform:uppercase;line-height:1.4;">
        ॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥<br/>
        <span style="font-size:42px;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର</span><br/>
        <span style="font-size:26px;">ଶଙ୍ଖୁଳା, ଭଦ୍ରକ</span>
      </div>

      <!-- Letterhead Header -->
      <div style="text-align:center;border-bottom:2px double #b91c1c;padding-bottom:12px;margin-bottom:16px;position:relative;z-index:1;">
        <div style="font-size:13px;font-weight:bold;letter-spacing:1px;color:#b91c1c;">॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥</div>
        <div style="font-size:22px;font-weight:900;margin-top:2px;color:#111;">${meta.schoolNameOr}</div>
        <div style="font-size:14px;font-weight:700;letter-spacing:0.5px;color:#444;">${meta.schoolNameEn}</div>
        <div style="font-size:16px;font-weight:bold;margin-top:8px;text-decoration:underline;color:#b91c1c;">${meta.examTitle}</div>
      </div>

      <!-- Exam Meta Row -->
      <div style="display:flex;justify-content:space-between;border-bottom:1px solid #111;padding-bottom:8px;margin-bottom:12px;font-size:13px;font-weight:bold;position:relative;z-index:1;">
        <div>ଶ୍ରେଣୀ: ${meta.className}</div>
        <div>ବିଷୟ: ${meta.subject}</div>
        <div>ସମୟ: ${meta.timeDuration}</div>
        <div>ପୂର୍ଣ୍ଣ ସଂଖ୍ୟା: ${meta.fullMarks}</div>
      </div>

      <!-- Instructions -->
      ${
        meta.instructions
          ? `
        <div style="font-size:11px;font-style:italic;margin-bottom:16px;background:#fef2f2;padding:6px 10px;border-left:3px solid #b91c1c;position:relative;z-index:1;">
          <strong>ସାଧାରଣ ନିର୍ଦ୍ଦେଶାବଳୀ:</strong> ${meta.instructions}
        </div>
      `
          : ""
      }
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

  // Section A (MCQ)
  if (secA.length > 0) {
    body += `
      <div style="margin-top:16px;position:relative;z-index:1;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;color:#b91c1c;">
          <span>'କ' ବିଭାଗ (ବହୁବିକଳ୍ପ ପ୍ରଶ୍ନ / Objective Questions)</span>
          <span>[${totalA} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:13px;">
          ${secA
            .map(
              (q) => `
            <li style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
              ${
                q.options && q.options.length > 0
                  ? `
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px;font-size:12px;">
                  ${q.options.map((opt, i) => `<div>(${String.fromCharCode(97 + i)}) ${opt}</div>`).join("")}
                </div>
              `
                  : ""
              }
            </li>
          `,
            )
            .join("")}
        </ol>
      </div>
    `;
  }

  // Section B (Short)
  if (secB.length > 0) {
    body += `
      <div style="margin-top:18px;position:relative;z-index:1;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;color:#b91c1c;">
          <span>'ଖ' ବିଭାଗ (ସଂକ୍ଷିପ୍ତ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ / Short Questions)</span>
          <span>[${totalB} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:13px;" start="${secA.length + 1}">
          ${secB
            .map(
              (q) => `
            <li style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
            </li>
          `,
            )
            .join("")}
        </ol>
      </div>
    `;
  }

  // Section C (Long)
  if (secC.length > 0) {
    body += `
      <div style="margin-top:18px;position:relative;z-index:1;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;color:#b91c1c;">
          <span>'ଗ' ବିଭାଗ (ଦୀର୍ଘ ଉତ୍ତରମୂଳକ ପ୍ରଶ୍ନ / Long Questions)</span>
          <span>[${totalC} ନମ୍ବର]</span>
        </div>
        <ol style="margin:0;padding-left:22px;font-size:13px;" start="${secA.length + secB.length + 1}">
          ${secC
            .map(
              (q) => `
            <li style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;">
                <span>${q.text}</span>
                <span style="font-weight:bold;font-size:12px;white-space:nowrap;">[${q.marks}]</span>
              </div>
              ${
                q.orText
                  ? `
                <div style="text-align:center;font-weight:bold;margin:4px 0;font-size:11px;color:#555;">-- କିମ୍ବା (OR) --</div>
                <div>${q.orText}</div>
              `
                  : ""
              }
            </li>
          `,
            )
            .join("")}
        </ol>
      </div>
    `;
  }

  body += `
      <div style="text-align:center;margin-top:28px;font-size:12px;color:#666;border-top:1px dashed #aaa;padding-top:8px;position:relative;z-index:1;">
        ॥ ଶୁଭମ୍ଭୂୟାତ୍ ॥
      </div>
    </div>
  `;
  return body;
}

export function OfflinePaperPrinter({ t }: { t: string }) {
  const [activeMode, setActiveMode] = useState<"manual" | "paste" | "ai" | "photo" | "notes">("ai");
  const [pastedText, setPastedText] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [scanning, setScanning] = useState(false);

  // Sunday Notes State
  const [notesTopic, setNotesTopic] = useState("");
  const [generatedNote, setGeneratedNote] = useState("");
  const [notesBusy, setNotesBusy] = useState(false);

  const scanFn = useServerFn(ocrScan);
  const aiQuestionsFn = useServerFn(staffAiGenerateQuestions);
  const aiNotesFn = useServerFn(staffGenerateWeeklyNotes);

  const [meta, setMeta] = useState({
    schoolNameOr: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
    schoolNameEn: "SRI SARASWATI SISU VIDYA MANDIR, SANKHULA",
    examTitle: "ବାର୍ଷିକ ପରୀକ୍ଷା ୨୦୨୬",
    className: "ଦଶମ",
    subject: "ସାହିତ୍ୟ",
    fullMarks: 50,
    timeDuration: "୨ ଘଣ୍ଟା",
    instructions: "ସମସ୍ତ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେବା ବାଧ୍ୟତାମୂଳକ। ଦକ୍ଷିଣ ପାର୍ଶ୍ୱରେ ଥିବା ସଂଖ୍ୟା ପ୍ରଶ୍ନର ମୂଲ୍ୟ ସୂଚାଉଛି।",
  });

  const [questions, setQuestions] = useState<OfflineQuestion[]>([
    {
      id: "1",
      section: "A",
      text: "ବନ୍ଦେ ଉତ୍କଳ ଜନନୀ କାହାର ରଚନା?",
      marks: 1,
      options: ["କାନ୍ତକବି ଲକ୍ଷ୍ମୀକାନ୍ତ ମହାପାତ୍ର", "ଭକ୍ତକବି ମଧୁସୂଦନ ରାଓ", "କବିବର ରାଧାନାଥ ରାୟ", "କବିସମ୍ରାଟ ଉପେନ୍ଦ୍ର ଭଞ୍ଜ"],
    },
    {
      id: "2",
      section: "A",
      text: "ଉତ୍କଳର କେଉଁ ନଦୀ ପବିତ୍ର ଜଳଧାରା ପାଇଁ କବିତାରେ ବର୍ଣ୍ଣିତ?",
      marks: 1,
      options: ["ମହାନଦୀ", "ବୈତରଣୀ", "ଶାଳନ୍ଦୀ", "ବ୍ରାହ୍ମଣୀ"],
    },
    { id: "3", section: "B", text: "ମାତୃଭାଷା ଶିକ୍ଷାର ମହତ୍ତ୍ୱ ଦୁଇଟି ବାକ୍ୟରେ ବୁଝାଅ।", marks: 2 },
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
        marks: Number(newMarks) || 1,
      },
    ]);
    setNewText("");
  };

  const deleteQuestion = (id: string) => {
    setQuestions((p) => p.filter((q) => q.id !== id));
  };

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

  const handleAiGenerateMixed = async () => {
    if (!aiTopic.trim()) {
      toast.error("ଦୟାକରି ବିଷୟ ବା ପାଠ୍ୟକ୍ରମର ନାମ ଲେଖନ୍ତୁ।");
      return;
    }
    setAiBusy(true);
    try {
      const res = await aiQuestionsFn({
        data: {
          token: t,
          subject: meta.subject,
          className: meta.className,
          topic: aiTopic.trim(),
          count: 6,
          mode: "mixed",
        },
      });

      let parsed: { questions?: OfflineQuestion[] } = {};
      try {
        const clean = res.raw.replace(/```json/gi, "").replace(/```/g, "").trim();
        parsed = JSON.parse(clean);
      } catch {
        toast.error("AI ପ୍ରଶ୍ନ ପ୍ରସ୍ତୁତିରେ ସମସ୍ୟା ହେଲା, ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।");
        return;
      }

      const generated = (parsed.questions ?? []).map((q, i) => ({
        id: String(Date.now() + i),
        section: (q.section === "B" || q.section === "C" ? q.section : "A") as "A" | "B" | "C",
        text: q.text,
        marks: q.marks || (q.section === "C" ? 5 : q.section === "B" ? 2 : 1),
        ...(q.options ? { options: q.options } : {}),
        ...(q.orText ? { orText: q.orText } : {}),
      }));

      if (!generated.length) throw new Error("ପ୍ରଶ୍ନ ଉତ୍ପନ୍ନ ହୋଇପାରିଲା ନାହିଁ।");

      setQuestions((prev) => [...prev, ...generated]);
      toast.success(`${generated.length} ଟି ପ୍ରଶ୍ନ ବିଦ୍ୟା AI ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ହୋଇ ଯୋଡ଼ାଗଲା!`);
      setAiTopic("");
    } catch (err: any) {
      toast.error(err.message || "ବିଦ୍ୟା AI ବ୍ୟସ୍ତ ଅଛି। କିଛି ସମୟ ପରେ ଚେଷ୍ଟା କରନ୍ତୁ।");
    } finally {
      setAiBusy(false);
    }
  };

  const handleGenerateSundayNotes = async () => {
    if (!notesTopic.trim()) {
      toast.error("ଦୟାକରି ରବିବାର ନୋଟ୍ସ ପାଇଁ ଅଧ୍ୟାୟର ନାମ ଲେଖନ୍ତୁ।");
      return;
    }
    setNotesBusy(true);
    try {
      const res = await aiNotesFn({
        data: {
          token: t,
          className: meta.className,
          subject: meta.subject,
          topic: notesTopic.trim(),
        },
      });
      setGeneratedNote(res.note);
      toast.success("୧-ପୃଷ୍ଠା ବିଶିଷ୍ଟ ସାପ୍ତାହିକ ନୋଟ୍ସ ପ୍ରସ୍ତୁତ ହେଲା!");
    } catch (err: any) {
      toast.error(err.message || "ନୋଟ୍ସ ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setNotesBusy(false);
    }
  };

  const handlePrint = () => {
    const rawMetaHtml = generateQuestionPaperHtml(meta, questions);
    const fullHtml = renderSectionsToHtml(rawMetaHtml, questions);
    printDocument(`${meta.className}_${meta.subject}_Paper`, fullHtml);
  };

  const handlePrintNotes = () => {
    if (!generatedNote) return;
    const html = `
      <div style="font-family:'Noto Sans Odia',Arial,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#000;background:#fff;line-height:1.6;position:relative;">
        <div style="position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-25deg);font-size:32px;font-weight:900;color:rgba(185,28,28,0.06);pointer-events:none;z-index:0;text-align:center;width:100%;text-transform:uppercase;">
          ॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥<br/>
          <span style="font-size:42px;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର</span><br/>
          <span style="font-size:26px;">ଶଙ୍ଖୁଳା, ଭଦ୍ରକ</span>
        </div>
        <div style="text-align:center;border-bottom:2px double #b91c1c;padding-bottom:10px;margin-bottom:16px;">
          <div style="font-size:12px;font-weight:bold;color:#b91c1c;">॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥</div>
          <div style="font-size:20px;font-weight:900;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</div>
          <div style="font-size:16px;font-weight:bold;color:#b91c1c;margin-top:6px;text-decoration:underline;">ସାପ୍ତାହିକ ଅଧ୍ୟୟନ ଓ ପୁନରାବୃତ୍ତି ପତ୍ରିକା (Weekly Study Notes)</div>
          <div style="font-size:13px;margin-top:4px;font-weight:bold;">ଶ୍ରେଣୀ: ${meta.className} | ବିଷୟ: ${meta.subject} | ଅଧ୍ୟାୟ: ${notesTopic}</div>
        </div>
        <div style="font-size:13px;white-space:pre-wrap;line-height:1.7;position:relative;z-index:1;">
          ${generatedNote.replace(/\n/g, "<br/>")}
        </div>
        <div style="text-align:center;margin-top:30px;border-top:1px dashed #aaa;padding-top:8px;font-size:12px;color:#666;">
          ॥ ଶୁଭମ୍ଭୂୟାତ୍ - ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା, ଭଦ୍ରକ ॥
        </div>
      </div>
    `;
    printDocument(`${meta.className}_${meta.subject}_Sunday_Notes`, html);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="bg-primary/5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
              <BookOpen className="h-4 w-4" />
              <span>ଅଫଲାଇନ୍ ପ୍ରଶ୍ନପତ୍ର ଓ ସାପ୍ତାହିକ ନୋଟ୍ସ (A4 PDF Generator)</span>
            </CardTitle>
            <div className="flex gap-2">
              <Button onClick={handlePrint} className="gap-1.5 text-xs font-bold">
                <Printer className="h-4 w-4" />
                <span>A4 ପ୍ରଶ୍ନପତ୍ର ପ୍ରିଣ୍ଟ୍</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4 text-xs">
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <Label className="text-xs">ପରୀକ୍ଷା ଶୀର୍ଷକ</Label>
              <Input
                value={meta.examTitle}
                onChange={(e) => setMeta({ ...meta, examTitle: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">ଶ୍ରେଣୀ (Class)</Label>
              <select
                value={meta.className}
                onChange={(e) => setMeta({ ...meta, className: e.target.value })}
                className="mt-1 w-full rounded-md border bg-background p-2 text-xs"
              >
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">ବିଷୟ (Subject)</Label>
              <select
                value={meta.subject}
                onChange={(e) => setMeta({ ...meta, subject: e.target.value })}
                className="mt-1 w-full rounded-md border bg-background p-2 text-xs"
              >
                <option value="ସାହିତ୍ୟ">ସାହିତ୍ୟ (MIL)</option>
                <option value="ଗଣିତ">ଗଣିତ (Maths)</option>
                <option value="ବିଜ୍ଞାନ">ବିଜ୍ଞାନ (Science)</option>
                <option value="ଇଂରାଜୀ">ଇଂରାଜୀ (English)</option>
                <option value="ସାମାଜିକ ବିଜ୍ଞାନ">ଇତିହାସ ଓ ଭୂଗୋଳ</option>
                <option value="ସଂସ୍କୃତ">ସଂସ୍କୃତ (Sanskrit)</option>
                <option value="ହିନ୍ଦୀ">ହିନ୍ଦୀ (Hindi)</option>
                <option value="ସାଧାରଣ ଜ୍ଞାନ">ସାଧାରଣ ଜ୍ଞାନ (GK)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:col-span-3">
              <div>
                <Label className="text-xs">ପୂର୍ଣ୍ଣ ସଂଖ୍ୟା (Full Marks)</Label>
                <Input
                  type="number"
                  value={meta.fullMarks}
                  onChange={(e) => setMeta({ ...meta, fullMarks: Number(e.target.value) })}
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">ସମୟ (Duration)</Label>
                <Input
                  value={meta.timeDuration}
                  onChange={(e) => setMeta({ ...meta, timeDuration: e.target.value })}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Mode Selector Tabs */}
     
