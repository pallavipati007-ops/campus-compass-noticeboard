import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Printer, FileText, Sparkles, Users,
  ArrowRight, ArrowLeft, CheckCircle, Check, Clock, Eye, Award, Send, QrCode
} from "lucide-react";
import { adminList, adminSave, adminDelete } from "@/lib/admin.functions";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { printDocument, generateAdmitCardHtml, generateSheetHtml } from "./admit-print";

const PRESETS = [
  { key: "applicant_name", label: "ପ୍ରାର୍ଥୀଙ୍କ ନାମ", type: "text", required: true },
  { key: "phone", label: "ମୋବାଇଲ୍ (Phone)", type: "tel", required: true },
  { key: "class_name", label: "ଶ୍ରେଣୀ (Class)", type: "class", required: true },
  { key: "whatsapp", label: "WhatsApp", type: "tel", required: false },
  { key: "email", label: "ଇମେଲ୍ (Gmail)", type: "email", required: false },
  { key: "father_name", label: "ପିତାଙ୍କ ନାମ", type: "text", required: false },
  { key: "mother_name", label: "ମାତାଙ୍କ ନାମ", type: "text", required: false },
  { key: "dob", label: "ଜନ୍ମ ତାରିଖ", type: "date", required: false },
  { key: "current_school", label: "ବିଦ୍ୟାଳୟ", type: "text", required: false },
  { key: "address", label: "ଠିକଣା", type: "textarea", required: false },
];

export function CustomButtonManager({ t }: { t: string }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedButtonId, setSelectedButtonId] = useState("");
  const [saving, setSaving] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<"both" | "school" | "external">("both");
  const [eligibleClasses, setEligibleClasses] = useState<string[]>([...SCHOOL_CLASSES]);
  const [lastDate, setLastDate] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା");
  const [feeAmount, setFeeAmount] = useState(0);
  const [adminUpi, setAdminUpi] = useState("pramodkumarpati594@okaxis");
  const [isExam, setIsExam] = useState(false);
  const [terms, setTerms] = useState("ମୁଁ ଏହି ପ୍ରତିଯୋଗିତା/କାର୍ଯ୍ୟକ୍ରମର ସମସ୍ତ ନିୟମାବଳୀ ମାନିବାକୁ ପ୍ରସ୍ତୁତ ଅଛି।");
  const [fields, setFields] = useState<typeof PRESETS>(PRESETS.slice(0, 5));

  // Marks Entry State
  const [examSubject, setExamSubject] = useState("ସାଧାରଣ ଜ୍ଞାନ (GK)");
  const [fullMarks, setFullMarks] = useState(100);
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});

  const buttonsQ = useQuery({
    queryKey: ["adm", "custom_buttons"],
    queryFn: () => adminList({ data: { token: t, table: "custom_buttons" } }),
  });

  const appsQ = useQuery({
    queryKey: ["adm", "custom_applications"],
    queryFn: () => adminList({ data: { token: t, table: "custom_applications" } }),
  });

  const buttons = (buttonsQ.data ?? []) as Record<string, any>[];
  const applications = (appsQ.data ?? []) as Record<string, any>[];

  const handleSaveButton = async () => {
    if (!title.trim()) {
      toast.error("ଦୟାକରି ବଟନ୍‌ର ଶୀର୍ଷକ (Title) ଲେଖନ୍ତୁ।");
      return;
    }
    setSaving(true);
    try {
      await adminSave({
        data: {
          token: t,
          table: "custom_buttons",
          row: {
            title: title.trim(),
            title_en: title.trim(),
            title_or: title.trim(),
            audience,
            eligible_classes: eligibleClasses,
            last_date: lastDate ? new Date(lastDate).toISOString() : null,
            event_date: eventDate ? new Date(eventDate).toISOString() : null,
            venue: venue.trim(),
            fee_amount: Number(feeAmount) || 0,
            upi_id: adminUpi.trim() || "pramodkumarpati594@okaxis",
            is_exam: isExam,
            terms_and_conditions: terms.trim(),
            fields: fields.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required })),
            action_type: "form",
            is_active: true,
          },
        },
      });
      toast.success("କଷ୍ଟମ୍ ବଟନ୍ ସଫଳତାର ସହ ସେଭ୍ ହୋଇଛି!");
      setTitle("");
      setFeeAmount(0);
      qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
    } catch (e: any) {
      toast.error(e?.message || "ବଟନ୍ ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" /> କଷ୍ଟମ୍ ବଟନ୍, ପ୍ରତିଯୋଗିତା ଓ PhonePe ପେମେଣ୍ଟ
          </h2>
          <p className="text-xs text-muted-foreground">
            ଆଡମିଟ୍ କାର୍ଡ, PhonePe/GPay ଅନଲାଇନ୍ ଫିସ୍ ଏବଂ ମାର୍କ ଏଣ୍ଟ୍ରି ପରିଚାଳନା
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant={step === 1 ? "default" : "outline"} size="sm" onClick={() => setStep(1)}>
            ୧. ନୂଆ ବଟନ୍ ତିଆରି
          </Button>
          <Button variant={step === 2 ? "default" : "outline"} size="sm" onClick={() => setStep(2)}>
            ୨. ଆବେଦନ ତାଲିକା ({applications.length})
          </Button>
          <Button variant={step === 4 ? "default" : "outline"} size="sm" onClick={() => setStep(4)}>
            ୩. ମାର୍କ ଓ ରେଜଲ୍ଟ
          </Button>
        </div>
      </div>

      {step === 1 && (
        <Card className="border-amber-500/30">
          <CardHeader className="bg-amber-500/5 pb-3">
            <CardTitle className="text-base font-bold">ନୂଆ ଇଭେଣ୍ଟ / ଫର୍ମ ବଟନ୍ ଯୋଡ଼ନ୍ତୁ</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs font-bold">କାର୍ଯ୍ୟକ୍ରମର ନାମ (Title) *</Label>
                <Input placeholder="ଯଥା: ବାର୍ଷିକ ସାଧାରଣ ଜ୍ଞାନ ପରୀକ୍ଷା ୨୦୨୬" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">କାହା ପାଇଁ (Audience)</Label>
                <select className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" value={audience} onChange={(e: any) => setAudience(e.target.value)}>
                  <option value="both">📢 ଉଭୟ ବିଦ୍ୟାଳୟ ଓ ବାହାର ଛାତ୍ରଛାତ୍ରୀ</option>
                  <option value="school">🏫 କେବଳ ଏହି ବିଦ୍ୟାଳୟର ଛାତ୍ରଛାତ୍ରୀ (Portal)</option>
                  <option value="external">🌐 କେବଳ ବାହାର ପିଲା (Home Page)</option>
                </select>
              </div>
              <div>
                <Label className="text-xs font-bold">ପ୍ରବେଶ ଫିସ୍ (₹ Amount, 0 ହେଲେ ମାଗଣା)</Label>
                <Input type="number" min="0" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs font-bold">ଆଡମିନ୍ UPI ID (PhonePe/GPay ପାଇଁ)</Label>
                <Input placeholder="pramodkumarpati594@okaxis କିମ୍ବା 9658122158@paytm" value={adminUpi} onChange={(e) => setAdminUpi(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">ପରୀକ୍ଷା / କାର୍ଯ୍ୟକ୍ରମ ତାରିଖ</Label>
                <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">ସ୍ଥାନ (Venue)</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" id="examMode" checked={isExam} onChange={(e) => setIsExam(e.target.checked)} className="h-4 w-4 rounded" />
              <Label htmlFor="examMode" className="text-xs font-bold cursor-pointer">
                ଏହା ଏକ ପରୀକ୍ଷା (ଆବେଦନକାରୀଙ୍କୁ ସ୍ୱୟଂଚାଳିତ ଭାବେ Roll No ଓ Admit Card ମିଳିବ)
              </Label>
            </div>

            <Button onClick={handleSaveButton} disabled={saving} className="w-full gap-2">
              <Plus className="h-4 w-4" /> {saving ? "ସେଭ୍ ହେଉଛି..." : "ବଟନ୍ ସେଭ୍ କରନ୍ତୁ (Publish Button)"}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {buttons.map((b) => (
              <Card key={b.id} className="p-4 border shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-base">{b.title_or || b.title}</h4>
                    <p className="text-xs text-muted-foreground">ଫିସ୍: ₹{b.fee_amount || 0} • ସ୍ଥାନ: {b.venue || "SSVM"}</p>
                  </div>
                  <Badge variant={b.is_active ? "default" : "secondary"}>{b.is_active ? "Active" : "Inactive"}</Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    const list = applications.filter((a) => a.button_id === b.id);
                    const html = generateSheetHtml(b.title_or, new Date().toLocaleDateString("or-IN"), list);
                    printDocument(`${b.title_or} - Attendance Sheet`, html);
                  }} className="gap-1 text-xs">
                    <Printer className="h-3.5 w-3.5" /> ଉପସ୍ଥାନ ଶିଟ୍
                  </Button>
                  <Button size="sm" variant="ghost" onClick={async () => {
                    if (confirm("ଏହି ବଟନ୍ ଡିଲିଟ୍ କରିବେ?")) {
                      await adminDelete({ data: { token: t, table: "custom_buttons", id: b.id } });
                      qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
                    }
                  }} className="text-destructive hover:bg-destructive/10 text-xs">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
