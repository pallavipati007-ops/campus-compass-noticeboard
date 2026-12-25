import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Printer, Sparkles, Users, CheckCircle, Award, ClipboardCheck,
} from "lucide-react";
import { adminList, adminSave, adminDelete } from "@/lib/admin.functions";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { printDocument, generateSheetHtml } from "./admit-print";

export const AVAILABLE_FIELDS = [
  { key: "applicant_name", label: "ଛାତ୍ରଛାତ୍ରୀଙ୍କ ନାମ (Student Name)", type: "text", required: true },
  { key: "father_name", label: "ପିତାଙ୍କ ନାମ (Father's Name)", type: "text", required: false },
  { key: "mother_name", label: "ମାତାଙ୍କ ନାମ (Mother's Name)", type: "text", required: false },
  { key: "village", label: "ଗ୍ରାମ / ଠିକଣା (Village)", type: "text", required: false },
  { key: "current_school", label: "ବିଦ୍ୟାଳୟ ନାମ (School Name)", type: "text", required: false },
  { key: "class_name", label: "ଶ୍ରେଣୀ (Class Dropdown)", type: "class", required: false },
  { key: "phone", label: "ମୋବାଇଲ୍ ନମ୍ବର (Phone No)", type: "tel", required: true },
  { key: "email", label: "ଜିମେଲ୍ ଆଇଡି (Gmail)", type: "email", required: false },
  { key: "whatsapp", label: "WhatsApp ନମ୍ବର", type: "tel", required: false },
  { key: "dob", label: "ଜନ୍ମ ତାରିଖ (Date of Birth)", type: "date", required: false },
] as const;

type Row = Record<string, any>;

function logoWatermarkHtml() {
  const logoUrl = `${window.location.origin}/favicon.png`;
  return `<img src="${logoUrl}" alt="logo" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:260px;height:260px;border-radius:9999px;object-fit:cover;opacity:0.08;pointer-events:none;z-index:0;" />`;
}

export function CustomButtonManager({ t }: { t: string }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedButtonId, setSelectedButtonId] = useState("");
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<"school" | "external" | "both">("school");
  const [eligibleClasses, setEligibleClasses] = useState<string[]>([...SCHOOL_CLASSES]);
  const [lastDate, setLastDate] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା");
  const [feeAmount, setFeeAmount] = useState(0);
  const [adminUpi, setAdminUpi] = useState("pramodkumarpati594@okaxis");
  const [isExam, setIsExam] = useState(true);
  const [terms, setTerms] = useState("ମୁଁ ଏହି ପ୍ରତିଯୋଗିତା/କାର୍ଯ୍ୟକ୍ରମର ସମସ୍ତ ନିୟମାବଳୀ ମାନିବାକୁ ପ୍ରସ୍ତୁତ ଅଛି।");
  const [selectedFieldKeys, setSelectedFieldKeys] = useState<string[]>([
    "applicant_name", "father_name", "mother_name", "village", "current_school", "class_name", "phone", "email",
  ]);

  const [newSubject, setNewSubject] = useState("");
  const [newFullMarks, setNewFullMarks] = useState(100);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});

  const buttonsQ = useQuery({
    queryKey: ["adm", "custom_buttons"],
    queryFn: () => adminList({ data: { token: t, table: "custom_buttons" } }),
  });
  const appsQ = useQuery({
    queryKey: ["adm", "custom_applications"],
    queryFn: () => adminList({ data: { token: t, table: "custom_applications" } }),
  });
  const subjectsQ = useQuery({
    queryKey: ["adm", "custom_exam_subjects"],
    queryFn: () => adminList({ data: { token: t, table: "custom_exam_subjects" } }),
  });
  const marksQ = useQuery({
    queryKey: ["adm", "custom_exam_marks"],
    queryFn: () => adminList({ data: { token: t, table: "custom_exam_marks" } }),
  });
  const attendanceQ = useQuery({
    queryKey: ["adm", "custom_exam_attendance"],
    queryFn: () => adminList({ data: { token: t, table: "custom_exam_attendance" } }),
  });

  const buttons = (buttonsQ.data ?? []) as Row[];
  const allApps = (appsQ.data ?? []) as Row[];
  const allSubjects = (subjectsQ.data ?? []) as Row[];
  const allMarks = (marksQ.data ?? []) as Row[];
  const allAttendance = (attendanceQ.data ?? []) as Row[];

  const activeButton = useMemo(
    () => buttons.find((b) => b["id"] === selectedButtonId) ?? buttons[0] ?? null,
    [buttons, selectedButtonId],
  );
  const activeButtonId = activeButton?.["id"] ?? "";
  const filteredApps = useMemo(
    () => (activeButtonId ? allApps.filter((a) => a["button_id"] === activeButtonId) : allApps),
    [allApps, activeButtonId],
  );
  const buttonSubjects = useMemo(
    () => allSubjects.filter((s) => s["button_id"] === activeButtonId),
    [allSubjects, activeButtonId],
  );

  const toggleClass = (c: string) =>
    setEligibleClasses((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  const toggleField = (key: string) => {
    if (key === "applicant_name" || key === "phone") return;
    setSelectedFieldKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSaveButton = async () => {
    if (!title.trim()) {
      toast.error("ବଟନ୍ ଶୀର୍ଷକ ଲେଖନ୍ତୁ।");
      return;
    }
    if (audience !== "external" && !eligibleClasses.length) {
      toast.error("ସ୍କୁଲ୍ ପିଲାଙ୍କ ପାଇଁ ଅତିକମରେ ଗୋଟିଏ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।");
      return;
    }
    setSaving(true);
    try {
      const fieldsConfig = AVAILABLE_FIELDS.filter((f) => selectedFieldKeys.includes(f.key)).map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        required: f.key === "applicant_name" || f.key === "phone" || (audience !== "external" && f.key === "class_name"),
      }));
      await adminSave({
        data: {
          token: t,
          table: "custom_buttons",
          row: {
            title: title.trim(),
            title_or: title.trim(),
            title_en: title.trim(),
            action_type: "form",
            audience,
            eligible_classes: audience === "external" ? [] : eligibleClasses,
            last_date: lastDate || null,
            event_date: eventDate || null,
            venue: venue.trim() || null,
            fee_amount: Number(feeAmount) || 0,
            admin_upi: adminUpi.trim() || null,
            is_exam: isExam,
            terms: terms.trim() || null,
            fields: fieldsConfig,
            is_active: true,
          },
        },
      });
      toast.success("କଷ୍ଟମ୍ ବଟନ୍ ସଫଳତାର ସହ ସେଭ୍ ହେଲା!");
      setTitle("");
      setFeeAmount(0);
      await qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
      await qc.invalidateQueries({ queryKey: ["customButtons"] });
      setStep(2);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "ବଟନ୍ ସେଭ୍ କରିବାରେ ତ୍ରୁଟି।");
    } finally {
      setSaving(false);
    }
  };
  const handleApproveApp = async (app: Row) => {
    try {
      await adminSave({
        data: {
          token: t,
          table: "custom_applications",
          row: {
            id: app["id"],
            status: "approved",
            payment_status: "verified",
            approved_at: new Date().toISOString(),
          },
        },
      });
      toast.success(`${app["applicant_name"]} ଅନୁମୋଦିତ ହେଲେ!`);
      await qc.invalidateQueries({ queryKey: ["adm", "custom_applications"] });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "ଅନୁମୋଦନ ବିଫଳ।");
    }
  };

  const handleToggleAttendance = async (appId: string, status: "present" | "absent") => {
    const existing = allAttendance.find(
      (r) => r["button_id"] === activeButtonId && r["application_id"] === appId,
    );
    await adminSave({
      data: {
        token: t,
        table: "custom_exam_attendance",
        row: {
          ...(existing?.["id"] ? { id: existing["id"] } : {}),
          button_id: activeButtonId,
          application_id: appId,
          attendance_status: status,
          updated_at: new Date().toISOString(),
        },
      },
    });
    await qc.invalidateQueries({ queryKey: ["adm", "custom_exam_attendance"] });
  };

  const handleAddSubject = async () => {
    if (!activeButtonId || !newSubject.trim() || newFullMarks <= 0) {
      toast.error("ବିଷୟ ନାମ ଓ ପୂର୍ଣ୍ଣ ମାର୍କ ଦିଅନ୍ତୁ।");
      return;
    }
    try {
      await adminSave({
        data: {
          token: t,
          table: "custom_exam_subjects",
          row: { button_id: activeButtonId, subject: newSubject.trim(), full_marks: Number(newFullMarks) },
        },
      });
      setNewSubject("");
      setNewFullMarks(100);
      toast.success("ବିଷୟ ଯୋଡ଼ାଗଲା!");
      await qc.invalidateQueries({ queryKey: ["adm", "custom_exam_subjects"] });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "ବିଷୟ ଯୋଡ଼ିବା ବିଫଳ।");
    }
  };

  const handleSaveMark = async (appId: string, subjectId: string, val: string) => {
    const obtained = Number(val);
    if (Number.isNaN(obtained) || obtained < 0) {
      toast.error("ସଠିକ୍ ମାର୍କ ଲେଖନ୍ତୁ।");
      return;
    }
    const existing = allMarks.find((m) => m["application_id"] === appId && m["subject_id"] === subjectId);
    await adminSave({
      data: {
        token: t,
        table: "custom_exam_marks",
        row: {
          ...(existing?.["id"] ? { id: existing["id"] } : {}),
          application_id: appId,
          subject_id: subjectId,
          obtained,
          updated_at: new Date().toISOString(),
        },
      },
    });
    toast.success("ମାର୍କ ସେଭ୍ ହେଲା!");
    await qc.invalidateQueries({ queryKey: ["adm", "custom_exam_marks"] });
  };

  const printWatermarkAdmit = (app: Row) => {
    const btnTitle = activeButton?.["title_or"] || activeButton?.["title"] || "ପ୍ରବେଶିକା ପରୀକ୍ଷା";
    const venueText = activeButton?.["venue"] || "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା";
    const dateText = activeButton?.["event_date"] || "ନିର୍ଦ୍ଧାରିତ ସମୟରେ";
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Admit Card</title></head>
      <body style="font-family:'Segoe UI',sans-serif;padding:24px;color:#111;">
        ${logoWatermarkHtml()}
        <div style="position:relative;z-index:1;border:2px solid #b91c1c;border-radius:10px;padding:20px;">
          <h2 style="text-align:center;color:#b91c1c;margin:0;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h2>
          <p style="text-align:center;margin:4px 0 14px;font-weight:700;">ADMIT CARD / ପ୍ରବେଶ ପତ୍ର — ${btnTitle}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">Roll No</td><td style="border:1px solid #ccc;padding:7px;font-weight:700;color:#b91c1c;">${app["roll_number"] || "—"}</td></tr>
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">ନାମ</td><td style="border:1px solid #ccc;padding:7px;">${app["applicant_name"] || "—"}</td></tr>
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">ପିତାଙ୍କ ନାମ</td><td style="border:1px solid #ccc;padding:7px;">${app["answers"]?.["father_name"] || "—"}</td></tr>
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">ଶ୍ରେଣୀ</td><td style="border:1px solid #ccc;padding:7px;">${app["class_name"] || "—"}</td></tr>
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">ମୋବାଇଲ୍</td><td style="border:1px solid #ccc;padding:7px;">${app["phone"] || "—"}</td></tr>
            <tr><td style="border:1px solid #ccc;padding:7px;font-weight:700;">ତାରିଖ / ସ୍ଥାନ</td><td style="border:1px solid #ccc;padding:7px;">${dateText} | ${venueText}</td></tr>
          </table>
        </div>
      </body></html>`;
    printDocument("ପ୍ରବେଶ ପତ୍ର", html);
  };

  const printMarksheet = (app: Row) => {
    const rows = buttonSubjects.map((s) => {
      const m = allMarks.find((x) => x["application_id"] === app["id"] && x["subject_id"] === s["id"]);
      return { subject: s["subject"], full: Number(s["full_marks"]), obt: Number(m?.["obtained"] ?? 0) };
    });
    const totalFull = rows.reduce((a, b) => a + b.full, 0);
    const totalObt = rows.reduce((a, b) => a + b.obt, 0);
    const pct = totalFull > 0 ? ((totalObt / totalFull) * 100).toFixed(1) : "0.0";
    const bodyRows = rows.map((r) =>
      `<tr><td style="border:1px solid #333;padding:7px;">${r.subject}</td><td style="border:1px solid #333;padding:7px;text-align:center;">${r.full}</td><td style="border:1px solid #333;padding:7px;text-align:center;font-weight:700;">${r.obt}</td></tr>`
    ).join("");
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Marksheet</title></head>
      <body style="font-family:'Segoe UI',sans-serif;padding:24px;color:#111;">
        ${logoWatermarkHtml()}
        <div style="position:relative;z-index:1;border:2px solid #1e293b;border-radius:10px;padding:20px;">
          <h2 style="text-align:center;color:#b91c1c;margin:0;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h2>
          <p style="text-align:center;font-weight:700;margin:4px 0 12px;">ମାର୍କସିଟ୍ — ${activeButton?.["title_or"] || activeButton?.["title"] || ""}</p>
          <p style="font-size:13px;"><strong>ନାମ:</strong> ${app["applicant_name"]} | <strong>Roll:</strong> ${app["roll_number"]} | <strong>ଶ୍ରେଣୀ:</strong> ${app["class_name"] || "—"}</p>
          <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px;">
            <thead><tr style="background:#f1f5f9;"><th style="border:1px solid #333;padding:7px;">ବିଷୟ</th><th style="border:1px solid #333;padding:7px;">ପୂର୍ଣ୍ଣ ମାର୍କ</th><th style="border:1px solid #333;padding:7px;">ପ୍ରାପ୍ତ ମାର୍କ</th></tr></thead>
            <tbody>${bodyRows}
              <tr style="font-weight:700;background:#fef3c7;"><td style="border:1px solid #333;padding:7px;">ମୋଟ</td><td style="border:1px solid #333;padding:7px;text-align:center;">${totalFull}</td><td style="border:1px solid #333;padding:7px;text-align:center;">${totalObt} (${pct}%)</td></tr>
            </tbody>
          </table>
        </div>
      </body></html>`;
    printDocument("ମାର୍କସିଟ୍", html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> କଷ୍ଟମ୍ ବଟନ୍ ଓ ପରୀକ୍ଷା ପରିଚାଳନା
          </h2>
          <p className="text-xs text-muted-foreground">ସ୍କୁଲ୍ ପିଲା / ବାହାର ପିଲା / ଉଭୟଙ୍କ ପାଇଁ ଫର୍ମ, ଉପସ୍ଥାନ ଓ ମାର୍କସିଟ୍।</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={step === 1 ? "default" : "outline"} onClick={() => setStep(1)}>୧. ନୂଆ ବଟନ୍</Button>
          <Button size="sm" variant={step === 2 ? "default" : "outline"} onClick={() => setStep(2)}>୨. ସକ୍ରିୟ ବଟନ୍ ({buttons.length})</Button>
          <Button size="sm" variant={step === 3 ? "default" : "outline"} onClick={() => setStep(3)}>୩. ଆବେଦନ ଓ ଉପସ୍ଥାନ ({filteredApps.length})</Button>
          <Button size="sm" variant={step === 4 ? "default" : "outline"} onClick={() => setStep(4)}>୪. ମାର୍କ ଓ ଫଳାଫଳ</Button>
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader className="bg-primary/5 pb-3">
            <CardTitle className="text-base font-bold">ନୂଆ ବଟନ୍ ସୃଷ୍ଟି କରନ୍ତୁ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label className="text-xs font-bold">ବଟନ୍ ଶୀର୍ଷକ *</Label>
                <Input placeholder="ଯଥା: ମେଧାବୃତ୍ତି ପରୀକ୍ଷା ୨୦୨୬" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">କାହା ପାଇଁ (Audience)</Label>
                <select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-xs" value={audience} onChange={(e) => setAudience(e.target.value as "school" | "external" | "both")}>
                  <option value="school">କେବଳ ସ୍କୁଲ୍ ପିଲା (School)</option>
                  <option value="external">କେବଳ ବାହାର ପିଲା (External)</option>
                  <option value="both">ଉଭୟ (Both)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 rounded-md border p-2.5 cursor-pointer">
                <input type="checkbox" checked={isExam} onChange={(e) => setIsExam(e.target.checked)} className="h-4 w-4" />
                <span className="font-bold">ଏହା ଏକ ପରୀକ୍ଷା ବଟନ୍ (Attendance + Marks)</span>
              </label>
              <div><Label className="text-xs font-bold">ପ୍ରବେଶ ଫିସ୍ (₹)</Label><Input type="number" min="0" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} /></div>
              <div><Label className="text-xs font-bold">ଆଡମିନ୍ UPI ID</Label><Input value={adminUpi} onChange={(e) => setAdminUpi(e.target.value)} /></div>
              <div><Label className="text-xs font-bold">ପରୀକ୍ଷା ତାରିଖ</Label><Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} /></div>
              <div><Label className="text-xs font-bold">ଆବେଦନ ଶେଷ ତାରିଖ</Label><Input type="date" value={lastDate} onChange={(e) => setLastDate(e.target.value)} /></div>
              <div className="sm:col-span-2"><Label className="text-xs font-bold">ସ୍ଥାନ (Venue)</Label><Input value={venue} onChange={(e) => setVenue(e.target.value)} /></div>
                         <div className="sm:col-span-2">
                <Label className="text-xs font-bold">ସ୍ଥାନ (Venue)</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs font-bold">ନିୟମାବଳୀ (Terms &amp; Conditions)</Label>
                <textarea
                  rows={3}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-xs"
                  placeholder="ଏହି ଫର୍ମ / ପରୀକ୍ଷାର ନିୟମାବଳୀ ଏଠାରେ ଲେଖନ୍ତୁ..."
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                />
              </div>

            </div>
            {audience !== "external" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-primary">Target Classes (ସ୍କୁଲ୍ ପିଲାଙ୍କ ପାଇଁ):</Label>
                  <Button type="button" size="sm" variant="ghost" className="h-6 text-[11px]" onClick={() => setEligibleClasses((prev) => (prev.length === SCHOOL_CLASSES.length ? [] : [...SCHOOL_CLASSES]))}>
                    {eligibleClasses.length === SCHOOL_CLASSES.length ? "ସବୁ ବାତିଲ୍" : "ସମସ୍ତ ଶ୍ରେଣୀ"}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SCHOOL_CLASSES.map((cls) => (
                    <button key={cls} type="button" onClick={() => toggleClass(cls)} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${eligibleClasses.includes(cls) ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground"}`}>
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <Label className="text-xs font-bold text-primary">ଫର୍ମରେ କେଉଁ ତଥ୍ୟ ନେବେ (ଠିକ୍ ମାରନ୍ତୁ):</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {AVAILABLE_FIELDS.map((f) => {
                  const checked = selectedFieldKeys.includes(f.key);
                  return (
                    <label key={f.key} className="flex items-center gap-2 text-xs p-1 rounded cursor-pointer">
                      <input type="checkbox" checked={checked} disabled={f.key === "applicant_name" || f.key === "phone"} onChange={() => toggleField(f.key)} className="h-4 w-4" />
                      <span className={checked ? "font-bold" : "text-muted-foreground"}>{f.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <Button onClick={handleSaveButton} disabled={saving} className="w-full gap-2 font-bold">
              <Plus className="h-4 w-4" /> {saving ? "ସେଭ୍ ହେଉଛି..." : "ବଟନ୍ ପ୍ରକାଶ କରନ୍ତୁ"}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {buttons.map((b) => (
            <Card key={b["id"]} className="p-4 border shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-base">{b["title_or"] || b["title"]}</h4>
                  <p className="text-xs text-muted-foreground mt-1">ଫିସ୍: ₹{b["fee_amount"] ?? 0} · {b["audience"]} · {b["is_exam"] ? "ପରୀକ୍ଷା" : "ସାଧାରଣ"}</p>
                  {b["audience"] !== "external" && (
                    <p className="text-[11px] text-primary mt-1 font-semibold">ଶ୍ରେଣୀ: {(b["eligible_classes"] ?? []).join(", ") || "ସମସ୍ତ"}</p>
                  )}
                </div>
                <Badge variant={b["is_active"] ? "default" : "secondary"}>{b["is_active"] ? "ସକ୍ରିୟ" : "ବନ୍ଦ"}</Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => { setSelectedButtonId(b["id"]); setStep(3); }} className="gap-1.5 text-xs"><Users className="h-3.5 w-3.5" /> ଆବେଦନକାରୀ</Button>
                {b["is_exam"] && (
                  <Button size="sm" variant="outline" onClick={() => { setSelectedButtonId(b["id"]); setStep(4); }} className="gap-1.5 text-xs"><Award className="h-3.5 w-3.5" /> ମାର୍କ ଏଣ୍ଟ୍ରି</Button>
                )}
                <Button size="sm" variant="destructive" className="h-8 w-8 p-0" onClick={async () => {
                  if (!window.confirm("ଏହି ବଟନ୍ ଡିଲିଟ୍ କରିବେ କି?")) return;
                  await adminDelete({ data: { token: t, table: "custom_buttons", id: b["id"] } });
                  toast.success("ବଟନ୍ ଡିଲିଟ୍ ହେଲା");
                  await qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
                }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {step === 3 && (
        <Card>
          <CardHeader className="bg-primary/5 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                {activeButton ? `${activeButton["title_or"] || activeButton["title"]} (${filteredApps.length})` : `ଆବେଦନକାରୀ (${filteredApps.length})`}
              </CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => printDocument("Attendance Sheet", generateSheetHtml(activeButton?.["title_or"] || "Exam", activeButton?.["event_date"] || "—", filteredApps))}>
                  <Printer className="h-3.5 w-3.5 mr-1" /> ଉପସ୍ଥାନ ତାଲିକା
                </Button>
                <Button size="sm" variant="outline" onClick={() => setStep(2)}>ଫେରନ୍ତୁ</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b">
                <tr><th className="p-3">Roll</th><th className="p-3">ନାମ</th><th className="p-3">ଶ୍ରେଣୀ</th><th className="p-3">ଫୋନ୍</th><th className="p-3">ସ୍ଥିତି</th><th className="p-3">ଉପସ୍ଥାନ</th><th className="p-3 text-right">କାର୍ଯ୍ୟ</th></tr>
              </thead>
              <tbody className="divide-y">
                {filteredApps.map((a) => {
                  const att = allAttendance.find((r) => r["button_id"] === activeButtonId && r["application_id"] === a["id"]);
                  return (
                    <tr key={a["id"]}>
                      <td className="p-3 font-mono font-bold text-primary">{a["roll_number"]}</td>
                      <td className="p-3 font-semibold">{a["applicant_name"]}</td>
                      <td className="p-3">{a["class_name"] || "—"}</td>
                      <td className="p-3">{a["phone"]}</td>
                      <td className="p-3"><Badge variant={a["status"] === "approved" ? "default" : "secondary"}>{a["status"] === "approved" ? "ଅନୁମୋଦିତ" : "ପେଣ୍ଡିଂ"}</Badge></td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          <Button size="sm" variant={att?.["attendance_status"] === "present" ? "default" : "outline"} className="h-6 px-2 text-[10px]" onClick={() => handleToggleAttendance(a["id"], "present")}>P</Button>
                          <Button size="sm" variant={att?.["attendance_status"] === "absent" ? "destructive" : "outline"} className="h-6 px-2 text-[10px]" onClick={() => handleToggleAttendance(a["id"], "absent")}>A</Button>
                        </div>
                      </td>
                      <td className="p-3 text-right space-x-1">
                        {a["status"] !== "approved" && (
                          <Button size="sm" className="h-7 text-[11px] gap-1" onClick={() => handleApproveApp(a)}><CheckCircle className="h-3 w-3" /> Approve</Button>
                        )}
                        <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => printWatermarkAdmit(a)}><Printer className="h-3 w-3" /> Admit</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="font-bold text-sm">୧. ବିଷୟ ଓ ପୂର୍ଣ୍ଣ ମାର୍କ ସେଟ୍ କରନ୍ତୁ</h3>
            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-[160px]"><Label className="text-xs">ବିଷୟ ନାମ</Label><Input placeholder="ଯଥା: ଗଣିତ" value={newSubject} onChange={(e) => setNewSubject(e.target.value)} /></div>
              <div className="w-28"><Label className="text-xs">ପୂର୍ଣ୍ଣ ମାର୍କ</Label><Input type="number" min="1" value={newFullMarks} onChange={(e) => setNewFullMarks(Number(e.target.value))} /></div>
              <Button size="sm" onClick={handleAddSubject}>+ ବିଷୟ ଯୋଡ଼ନ୍ତୁ</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {buttonSubjects.map((s) => (
                <Badge key={s["id"]} variant="outline" className="gap-1.5 py-1">
                  {s["subject"]} ({s["full_marks"]})
                  <button type="button" className="text-destructive font-bold" onClick={async () => {
                    await adminDelete({ data: { token: t, table: "custom_exam_subjects", id: s["id"] } });
                    await qc.invalidateQueries({ queryKey: ["adm", "custom_exam_subjects"] });
                  }}>×</button>
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="p-3">Roll / ନାମ</th>
                  {buttonSubjects.map((s) => (<th key={s["id"]} className="p-3">{s["subject"]} ({s["full_marks"]})</th>))}
                  <th className="p-3 text-right">ମାର୍କସିଟ୍</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredApps.map((a) => (
                  <tr key={a["id"]}>
                    <td className="p-3 font-semibold">{a["roll_number"]} — {a["applicant_name"]}</td>
                    {buttonSubjects.map((s) => {
                      const key = `${a["id"]}:${s["id"]}`;
                      const saved = allMarks.find((m) => m["application_id"] === a["id"] && m["subject_id"] === s["id"]);
                      const val = marksDraft[key] ?? String(saved?.["obtained"] ?? "");
                      return (
                        <td key={s["id"]} className="p-2">
                          <div className="flex gap-1 items-center">
                            <Input type="number" min="0" max={Number(s["full_marks"])} className="h-7 w-16 text-xs" value={val} onChange={(e) => setMarksDraft((p) => ({ ...p, [key]: e.target.value }))} />
                            <Button size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={() => handleSaveMark(a["id"], s["id"], val)}>Save</Button>
                          </div>
                        </td>
                      );
                    })}
                    <td className="p-3 text-right">
                      <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => printMarksheet(a)}><Printer className="h-3 w-3" /> Print PDF</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
