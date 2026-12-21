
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
      
      <!-- School Official Watermark Logo -->
      <div style="position: absolute; top: 35%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); opacity: 0.08; pointer-events: none; text-align: center; width: 100%;">
        <div style="font-size: 42px; font-weight: 900; color: #991b1b; line-height: 1.3;">
          ॥ ସା ବିଦ୍ୟା ଯା ବିମୁକ୍ତୟେ ॥<br/>
          ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର<br/>
          ଶଙ୍ଖୁଳା, ଭଦ୍ରକ
        </div>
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
