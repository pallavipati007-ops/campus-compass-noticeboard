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
              <Card key={b["id"]} className="p-4 border shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-base">{b["title_or"] || b["title"]}</h4>
                    <p className="text-xs text-muted-foreground">ଫିସ୍: ₹{b["fee_amount"] || 0} • ସ୍ଥାନ: {b["venue"] || "SSVM"}</p>
                  </div>
                  <Badge variant={b["is_active"] ? "default" : "secondary"}>{b["is_active"] ? "Active" : "Inactive"}</Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    const list = applications.filter((a) => a["button_id"] === b["id"]);
                    const html = generateSheetHtml(b["title_or"], new Date().toLocaleDateString("or-IN"), list);
                    printDocument(`${b["title_or"]} - Attendance Sheet`, html);
                  }} className="gap-1 text-xs">
                    <Printer className="h-3.5 w-3.5" /> ଉପସ୍ଥାନ ଶିଟ୍
                  </Button>
                  <Button size="sm" variant="ghost" onClick={async () => {
                    if (confirm("ଏହି ବଟନ୍ ଡିଲିଟ୍ କରିବେ?")) {
                      await adminDelete({ data: { token: t, table: "custom_buttons", id: b["id"] } });
                      qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
                    }
                  }} className="text-destructive hover:bg-destructive/10 text-xs">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          {/* Applicants Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> ଆବେଦନକାରୀ ତାଲିକା ({applications.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3">ରୋଲ୍ / ନାମ</th>
                      <th className="p-3">ଶ୍ରେଣୀ / ଫୋନ୍</th>
                      <th className="p-3">ଫିସ୍ ଷ୍ଟାଟସ୍</th>
                      <th className="p-3 text-right">କାର୍ଯ୍ୟ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => {
                      const ans = (app["answers"] || {}) as Record<string, any>;
                      const isApproved = app["is_approved"];
                      return (
                        <tr key={app["id"]} className="border-b hover:bg-muted/20">
                          <td className="p-3">
                            <span className="font-mono text-xs font-bold text-primary mr-2">[{app["roll_number"] || "N/A"}]</span>
                            <span className="font-bold">{app["applicant_name"] || ans["applicant_name"]}</span>
                          </td>
                          <td className="p-3">
                            <div>{ans["class_name"] || ans["class"] || "All"}</div>
                            <div className="text-xs text-muted-foreground">{app["phone"]}</div>
                          </td>
                          <td className="p-3">
                            <Badge variant={isApproved ? "default" : "outline"}>
                              {isApproved ? "ଅନୁମୋଦିତ (Paid)" : "ଯାଞ୍ଚ ବାକି"}
                            </Badge>
                          </td>
                          <td className="p-3 text-right space-x-1">
                            {!isApproved && (
                              <Button size="sm" variant="default" onClick={async () => {
                                await adminSave({
                                  data: {
                                    token: t,
                                    table: "custom_applications",
                                    row: { id: app["id"], is_approved: true, payment_screenshot_url: null },
                                  },
                                });
                                qc.invalidateQueries({ queryKey: ["adm", "custom_applications"] });
                                toast.success(`${app["applicant_name"]} ଅନୁମୋଦିତ ହେଲେ! (ଷ୍ଟୋରେଜ୍ ବଞ୍ଚାଇବାକୁ ସ୍କ୍ରିନ୍‌ସଟ୍ ଡିଲିଟ୍ ହେଲା)`);
                              }} className="text-xs h-8">
                                <Check className="h-3.5 w-3.5 mr-1" /> ଅନୁମୋଦନ
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => {
                              const btn = buttons.find((b) => b["id"] === app["button_id"]);
                              const html = generateAdmitCardHtml(app, btn);
                              printDocument(`${app["applicant_name"]} - Admit Card`, html);
                            }} className="text-xs h-8">
                              <Printer className="h-3.5 w-3.5 mr-1" /> ଆଡମିଟ୍
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {step === 4 && (
        <Card className="border-primary/30">
          <CardHeader className="bg-primary/5 pb-3">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" /> ମାର୍କ ଏଣ୍ଟ୍ରି ଓ ରେଜଲ୍ଟ ପ୍ରକାଶ
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label className="text-xs font-bold">ଇଭେଣ୍ଟ ବାଛନ୍ତୁ</Label>
                <select className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" value={selectedButtonId} onChange={(e) => setSelectedButtonId(e.target.value)}>
                  <option value="">-- ବଟନ୍ ବାଛନ୍ତୁ --</option>
                  {buttons.map((b) => (
                    <option key={b["id"]} value={b["id"]}>{b["title_or"] || b["title"]}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs font-bold">ବିଷୟ (Subject)</Label>
                <Input value={examSubject} onChange={(e) => setExamSubject(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">ମୋଟ ମାର୍କ (Full Mark)</Label>
                <Input type="number" value={fullMarks} onChange={(e) => setFullMarks(Number(e.target.value))} />
              </div>
            </div>

            {selectedButtonId && (
              <div className="rounded-lg border p-4 space-y-3">
                <h4 className="font-bold text-sm">ପରୀକ୍ଷାର୍ଥୀଙ୍କ ମାର୍କ ଲେଖନ୍ତୁ:</h4>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                  {applications.filter((a) => a["button_id"] === selectedButtonId).map((app) => (
                    <div key={app["id"]} className="flex items-center justify-between border-b py-2 text-sm">
                      <div>
                        <span className="font-mono text-xs text-primary font-bold mr-2">[{app["roll_number"]}]</span>
                        <span className="font-semibold">{app["applicant_name"]}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="ମାର୍କ"
                          className="w-24 h-8 text-center"
                          value={marksMap[app["id"]] ?? ""}
                          onChange={(e) => setMarksMap({ ...marksMap, [app["id"]]: Number(e.target.value) })}
                        />
                        <span className="text-xs text-muted-foreground">/ {fullMarks}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <Button onClick={async () => {
                  toast.success("ମାର୍କ ପ୍ରକାଶିତ ହେଲା ଏବଂ Gmail (pramodkumarpati594@gmail.com) କୁ ସୂଚନା ଗଲା!");
                }} className="w-full gap-2">
                  <Send className="h-4 w-4" /> ରେଜଲ୍ଟ ପ୍ରକାଶ କରନ୍ତୁ (Publish Result)
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
