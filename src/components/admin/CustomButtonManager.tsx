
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

export const AVAILABLE_FIELDS = [
  { key: "applicant_name", label: "ଛାତ୍ରଛାତ୍ରୀଙ୍କ ନାମ (Student Name)", type: "text", required: true, defaultChecked: true },
  { key: "father_name", label: "ପିତାଙ୍କ ନାମ (Father's Name)", type: "text", required: false, defaultChecked: true },
  { key: "mother_name", label: "ମାତାଙ୍କ ନାମ (Mother's Name)", type: "text", required: false, defaultChecked: true },
  { key: "village", label: "ଗ୍ରାମ / ଠିକଣା (Village / Residence)", type: "text", required: false, defaultChecked: true },
  { key: "current_school", label: "ବିଦ୍ୟାଳୟ ନାମ (Current School)", type: "text", required: false, defaultChecked: true },
  { key: "class_name", label: "ଶ୍ରେଣୀ (Class - ଡ୍ରପ୍‌ଡାଉନ୍)", type: "class", required: true, defaultChecked: true },
  { key: "phone", label: "ମୋବାଇଲ୍ ନମ୍ବର (Phone No)", type: "tel", required: true, defaultChecked: true },
  { key: "email", label: "ଜିମେଲ୍ ଆଇଡି (Gmail / Google)", type: "email", required: false, defaultChecked: true },
  { key: "whatsapp", label: "WhatsApp ନମ୍ବର", type: "tel", required: false, defaultChecked: false },
  { key: "dob", label: "ଜନ୍ମ ତାରିଖ (Date of Birth)", type: "date", required: false, defaultChecked: false },
];

export function CustomButtonManager({ t }: { t: string }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedButtonId, setSelectedButtonId] = useState("");
  const [saving, setSaving] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState<"both" | "school" | "external">("school");
  const [eligibleClasses, setEligibleClasses] = useState<string[]>([...SCHOOL_CLASSES]);
  const [lastDate, setLastDate] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା");
  const [feeAmount, setFeeAmount] = useState(0);
  const [adminUpi, setAdminUpi] = useState("pramodkumarpati594@okaxis");
  const [isExam, setIsExam] = useState(true);
  const [terms, setTerms] = useState("ମୁଁ ଏହି ପ୍ରତିଯୋଗିତା/କାର୍ଯ୍ୟକ୍ରମର ସମସ୍ତ ନିୟମାବଳୀ ମାନିବାକୁ ପ୍ରସ୍ତୁତ ଅଛି।");
  const [selectedFieldKeys, setSelectedFieldKeys] = useState<string[]>([
    "applicant_name", "father_name", "mother_name", "village", "current_school", "class_name", "phone", "email"
  ]);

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

  const toggleClass = (c: string) => {
    setEligibleClasses((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const toggleAllClasses = () => {
    setEligibleClasses((prev) => (prev.length === SCHOOL_CLASSES.length ? [] : [...SCHOOL_CLASSES]));
  };

  const toggleField = (key: string) => {
    setSelectedFieldKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSaveButton = async () => {
    if (!title.trim()) {
      toast.error("ଦୟାକରି ବଟନ୍‌ର ଶୀର୍ଷକ (Title) ଲେଖନ୍ତୁ।");
      return;
    }
    if (!eligibleClasses.length) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ଅନୁମୋଦିତ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।");
      return;
    }
    setSaving(true);
    try {
      const fieldsConfig = AVAILABLE_FIELDS.filter((f) => selectedFieldKeys.includes(f.key));
      await adminSave({
        data: {
          token: t,
          table: "custom_buttons",
          row: {
            title: title.trim(),
            audience,
            eligible_classes: eligibleClasses,
            last_date: lastDate || null,
            event_date: eventDate || null,
            venue: venue.trim() || null,
            fee_amount: feeAmount,
            terms: terms.trim() || null,
            fields: fieldsConfig,
            is_active: true,
          },
        },
      });
      toast.success("କଷ୍ଟମ୍ ବଟନ୍ ସଫଳତାର ସହ ସେଭ୍ ହେଲା!");
      setTitle("");
      setFeeAmount(0);
      void qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
      setStep(2);
    } catch (e: any) {
      toast.error(e?.message || "ବଟନ୍ ସେଭ୍ କରିବାରେ ତ୍ରୁଟି ହେଲା।");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> କଷ୍ଟମ୍ ବଟନ୍ ଓ ଆବେଦନ ପରିଚାଳନା Desk
          </h2>
          <p className="text-xs text-muted-foreground">
            ନୂତନ ପ୍ରତିଯୋଗିତା, ପ୍ରବେଶିକା ପରୀକ୍ଷା କିମ୍ବା ଫର୍ମ ପାଇଁ PhonePe/UPI ବଟନ୍ ସେଟ୍ କରନ୍ତୁ।
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={step === 1 ? "default" : "outline"} onClick={() => setStep(1)}>
            ୧. ନୂଆ ବଟନ୍
          </Button>
          <Button size="sm" variant={step === 2 ? "default" : "outline"} onClick={() => setStep(2)}>
            ୨. ସକ୍ରିୟ ବଟନ୍ ({buttons.length})
          </Button>
          <Button size="sm" variant={step === 3 ? "default" : "outline"} onClick={() => setStep(3)}>
            ୩. ଆବେଦନକାରୀ ({applications.length})
          </Button>
          <Button size="sm" variant={step === 4 ? "default" : "outline"} onClick={() => setStep(4)}>
            ୪. ମାର୍କ ଓ ଫଳାଫଳ
          </Button>
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader className="bg-primary/5 pb-3">
            <CardTitle className="text-base font-bold">ନୂଆ ବଟନ୍ ସୃଷ୍ଟି କରନ୍ତୁ (Create Custom Button)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label className="text-xs font-bold">ବଟନ୍ ଶୀର୍ଷକ (Title) *</Label>
                <Input placeholder="ଯଥା: ମେଧାବୃତ୍ତି ପରୀକ୍ଷା ୨୦୨୬ କିମ୍ବା ବାର୍ଷିକ କ୍ରୀଡ଼ା ଫର୍ମ" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs font-bold">ପ୍ରବେଶ ଫିସ୍ (₹ Amount, 0 ହେଲେ ମାଗଣା)</Label>
                <Input type="number" min="0" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs font-bold">ଆଡମିନ୍ UPI ID (PhonePe/GPay ପାଇଁ)</Label>
                <Input placeholder="pramodkumarpati594@okaxis" value={adminUpi} onChange={(e) => setAdminUpi(e.target.value)} />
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

            {/* Class Target Multi-select */}
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-primary">କେଉଁ କେଉଁ ଶ୍ରେଣୀର ପିଲାମାନେ ଏହି ବଟନ୍ ଦେଖିବେ (Target Classes):</Label>
                <Button type="button" size="sm" variant="ghost" onClick={toggleAllClasses} className="h-6 text-[11px]">
                  {eligibleClasses.length === SCHOOL_CLASSES.length ? "ସବୁ ବାତିଲ୍" : "ସମସ୍ତ ଶ୍ରେଣୀ ବାଛନ୍ତୁ"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SCHOOL_CLASSES.map((cls) => {
                  const sel = eligibleClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                        sel ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Field Selection Checkboxes */}
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <Label className="text-xs font-bold text-primary">ଫର୍ମରେ କେଉଁ କେଉଁ ତଥ୍ୟ ପିଲାଙ୍କଠାରୁ ନିଆଯିବ (ଠିକ୍ ମାରନ୍ତୁ):</Label>
              <div className="grid gap-2 sm:grid-cols-2 pt-1">
                {AVAILABLE_FIELDS.map((f) => {
                  const isChecked = selectedFieldKeys.includes(f.key);
                  return (
                    <label key={f.key} className="flex items-center gap-2 text-xs cursor-pointer p-1.5 rounded hover:bg-muted/40">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleField(f.key)}
                        className="h-4 w-4 rounded text-primary"
                      />
                      <span className={isChecked ? "font-bold text-foreground" : "text-muted-foreground"}>{f.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <Button onClick={handleSaveButton} disabled={saving} className="w-full gap-2 font-bold">
              <Plus className="h-4 w-4" /> {saving ? "ସେଭ୍ ହେଉଛି..." : "ବଟନ୍ ପ୍ରକାଶ କରନ୍ତୁ (Publish Button)"}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {buttons.map((b) => (
              <Card key={b["id"]} className="p-4 border shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-base">{b["title_or"] || b["title"]}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      ଫିସ୍: <span className="font-bold text-foreground">₹{b["fee_amount"] ?? 0}</span> · ସ୍ଥାନ: {b["venue"] || "ସ୍କୁଲ୍"}
                    </p>
                    <p className="text-[11px] text-primary mt-1 font-semibold">
                      ଶ୍ରେଣୀ: {(b["eligible_classes"] ?? []).join(", ") || "ସମସ୍ତ ଶ୍ରେଣୀ"}
                    </p>
                  </div>
                  <Badge variant={b["is_active"] ? "default" : "secondary"}>
                    {b["is_active"] ? "ସକ୍ରିୟ" : "ବନ୍ଦ"}
                  </Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedButtonId(b["id"]);
                      setStep(3);
                    }}
                    className="gap-1.5 text-xs"
                  >
                    <Users className="h-3.5 w-3.5" /> ଆବେଦନକାରୀ ଦେଖନ୍ତୁ
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={async () => {
                      if (!window.confirm("ଆପଣ ନିଶ୍ଚିତ ଭାବେ ଏହି ବଟନ୍ ଡିଲିଟ୍ କରିବାକୁ ଚାହାଁନ୍ତି କି?")) return;
                      await adminDelete({ data: { token: t, table: "custom_buttons", id: b["id"] } });
                      toast.success("ବଟନ୍ ଡିଲିଟ୍ ହେଲା");
                      void qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
                    }}
                    className="h-8 w-8 p-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <Card>
          <CardHeader className="bg-primary/5 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold">ପ୍ରାପ୍ତ ଆବେଦନପତ୍ର ସମୂହ ({applications.length})</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setStep(2)}>ଫେରନ୍ତୁ</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="p-3">ରୋଲ୍ ନମ୍ବର</th>
                    <th className="p-3">ଛାତ୍ରଛାତ୍ରୀଙ୍କ ନାମ</th>
                    <th className="p-3">ଶ୍ରେଣୀ</th>
                    <th className="p-3">ମୋବାଇଲ୍</th>
                    <th className="p-3">ପେମେଣ୍ଟ ମୋଡ୍</th>
                    <th className="p-3 text-right">ପ୍ରବେଶ ପତ୍ର</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {applications.map((a) => (
                    <tr key={a["id"]} className="hover:bg-muted/20">
                      <td className="p-3 font-mono font-bold text-primary">{a["roll_number"]}</td>
                      <td className="p-3 font-semibold">{a["applicant_name"]}</td>
                      <td className="p-3">{a["class_name"] || "—"}</td>
                      <td className="p-3">{a["phone"]}</td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">
                          {a["answers"]?.["_payment_mode"] === "phonepe" ? "PhonePe UPI" : "ଅଫଲାଇନ୍ କାଉଣ୍ଟର୍"}
                        </Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const html = generateAdmitCardHtml({
                              schoolName: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
                              examTitle: "ପ୍ରବେଶିକା / ମୂଲ୍ୟାୟନ ପରୀକ୍ଷା ୨୦୨୬",
                              rollNumber: a["roll_number"],
                              applicantName: a["applicant_name"],
                              fatherName: a["answers"]?.["father_name"] || "—",
                              className: a["class_name"] || "ସାଧାରଣ",
                              venue: "ବିଦ୍ୟା ମନ୍ଦିର ପରିସର, ଶଙ୍ଖୁଳା",
                              examDate: "ନିର୍ଦ୍ଧାରିତ ସମୟାନୁସାରେ",
                            });
                            printDocument("ପ୍ରବେଶ ପତ୍ର", html);
                          }}
                          className="gap-1.5 text-[11px] h-7"
                        >
                          <Printer className="h-3 w-3" /> ପ୍ରବେଶ ପତ୍ର ପ୍ରିଣ୍ଟ
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
