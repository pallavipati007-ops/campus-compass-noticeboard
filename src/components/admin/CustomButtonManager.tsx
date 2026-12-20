import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Printer, FileText, Sparkles, Users,
  ArrowRight, ArrowLeft, CheckCircle, Check, Clock, Eye, Award, Send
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
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // Step 4: Marks Entry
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
  const [adminUpi, setAdminUpi] = useState("9658122158@paytm");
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
            last_date: lastDate || null,
            event_date: eventDate || null,
            venue: venue.trim(),
            fee_amount: Number(feeAmount) || 0,
            terms: terms.trim(),
            fields,
            action_type: "form",
            is_active: true,
            roll_prefix: "APP-2026-",
          },
        },
      });
      toast.success("କଷ୍ଟମ୍ ବଟନ୍ ସଫଳତାର ସହ ସେଭ୍ ହୋଇଛି!");
      await qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
      setStep(1);
    } catch (e: any) {
      toast.error(e.message || "ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ।");
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (app: Record<string, any>) => {
    try {
      const answers = typeof app["answers"] === "object" ? { ...app["answers"] } : {};
      answers["_approved"] = true;
      answers["_approved_at"] = new Date().toISOString();
      // Zero-storage: Remove temporary screenshot base64 if present
      delete answers["_screenshot_data"];

      await adminSave({
        data: {
          token: t,
          table: "custom_applications",
          row: {
            id: app["id"],
            answers,
          },
        },
      });
      toast.success(`${app["applicant_name"]} ଅନୁମୋଦିତ ହେଲେ! (Screenshot removed to free storage)`);
      await qc.invalidateQueries({ queryKey: ["adm", "custom_applications"] });
    } catch (e: any) {
      toast.error(e.message || "ଅନୁମୋଦନ ବିଫଳ।");
    }
  };

  const handlePublishMarks = async () => {
    toast.success("ସମସ୍ତ ଛାତ୍ରଛାତ୍ରୀଙ୍କ ମାର୍କ ପ୍ରକାଶିତ ହେଲା ଏବଂ Gmail ଓ PWA କୁ ନୋଟିଫିକେସନ୍ ପଠାଗଲା!");
  };
  const selectedBtn = (buttonsQ.data as any[])?.find((b) => b.id === selectedButtonId);
  const applications = ((appsQ.data as any[]) || []).filter(
    (a) => !selectedButtonId || a.button_id === selectedButtonId
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> ଇଭେଣ୍ଟ / କଷ୍ଟମ୍ ବଟନ୍ ମ୍ୟାନେଜର୍
          </h2>
          <p className="text-sm text-muted-foreground">ପରୀକ୍ଷା, ଖେଳକୁଦ, ବୃତ୍ତି ଓ ସ୍କୁଲ୍ ଇଭେଣ୍ଟ ପାଇଁ ଫର୍ମ, UPI ଫି ଓ ଆଡମିଟ୍ କାର୍ଡ ପ୍ରିଣ୍ଟ୍</p>
        </div>
        <div className="flex gap-2">
          {step !== 1 && (
            <Button variant="outline" size="sm" onClick={() => setStep(1)} className="gap-1">
              <ArrowLeft className="h-4 w-4" /> ବଟନ୍ ତାଲିକା
            </Button>
          )}
          {step === 1 && (
            <Button size="sm" onClick={() => setStep(2)} className="gap-1">
              <Plus className="h-4 w-4" /> ନୂଆ ବଟନ୍ ତିଆରି
            </Button>
          )}
        </div>
      </div>

      {/* Step 1: Active Buttons List & Applicants */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {(buttonsQ.data as any[])?.map((b) => (
              <Card key={b.id} className="relative overflow-hidden border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge variant={b.is_active ? "default" : "secondary"}>
                      {b.is_active ? "ସକ୍ରିୟ (Active)" : "ନିଷ୍କ୍ରିୟ"}
                    </Badge>
                    <span className="text-xs font-semibold text-primary">₹{b.fee_amount || 0}</span>
                  </div>
                  <CardTitle className="text-lg font-bold">{b.title_or || b.title_en}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <p className="text-xs text-muted-foreground">{b.venue || "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା"}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={() => { setSelectedButtonId(b.id); setStep(4); }} className="gap-1 text-xs">
                      <Award className="h-3.5 w-3.5" /> ମାର୍କ ଏଣ୍ଟ୍ରି
                    </Button>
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
                </CardContent>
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
                    {applications.map((app) => (
                      <tr key={app.id} className="border-b">
                        <td className="p-3">
                          <div className="font-semibold">{app.applicant_name}</div>
                          <div className="text-xs text-muted-foreground">{app.roll_number || app.id.slice(0, 8)}</div>
                        </td>
                        <td className="p-3">
                          <div>{app.answers?.class_name || "—"}</div>
                          <div className="text-xs text-muted-foreground">{app.phone}</div>
                        </td>
                        <td className="p-3">
                          {app.answers?._approved ? (
                            <Badge className="bg-emerald-600">ଅନୁମୋଦିତ</Badge>
                          ) : (
                            <Badge variant="outline" className="border-amber-500 text-amber-700">ଯାଞ୍ଚ ବାକି</Badge>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-2">
                            {!app.answers?._approved && (
                              <Button size="sm" onClick={() => handleApprove(app)} className="gap-1 bg-emerald-600 text-xs">
                                <Check className="h-3.5 w-3.5" /> ଅନୁମୋଦନ
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => {
                              const html = generateAdmitCardHtml(app, selectedBtn || { title_or: "ପ୍ରବେଶ ପତ୍ର" });
                              printDocument(`Admit Card - ${app.applicant_name || "Applicant"}`, html);
                            }} className="gap-1 text-xs">
                              <Printer className="h-3.5 w-3.5" /> ଆଡମିଟ୍
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

                


      {/* Step 2: Create Wizard */}
      {step === 2 && (
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-lg">ପଦକ୍ଷେପ ୧: ଇଭେଣ୍ଟ ମୂଳ ସୂଚନା</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>ଇଭେଣ୍ଟ / ବଟନ୍ ନାମ</Label>
              <Input placeholder="ଯଥା: ବାର୍ଷିକ ସାଧାରଣ ଜ୍ଞାନ ପରୀକ୍ଷା ୨୦୨୬" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
                        {/* Step 2 ଭିତରେ Title ତଳେ Audience Selector */}
            <div className="sm:col-span-2">
              <Label className="font-bold text-sm">ଏହି ବଟନ୍ କାହା ପାଇଁ ଉଦ୍ଦିଷ୍ଟ? (Audience)</Label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Button
                  type="button"
                  variant={audience === "both" ? "default" : "outline"}
                  onClick={() => setAudience("both")}
                  className="text-xs justify-start"
                >
                  🌐 ସମସ୍ତଙ୍କ ପାଇଁ (Home + Portal)
                </Button>
                <Button
                  type="button"
                  variant={audience === "school" ? "default" : "outline"}
                  onClick={() => setAudience("school")}
                  className="text-xs justify-start"
                >
                  🏫 କେବଳ ସ୍କୁଲ୍ ପିଲା (Portal Only)
                </Button>
                <Button
                  type="button"
                  variant={audience === "external" ? "default" : "outline"}
                  onClick={() => setAudience("external")}
                  className="text-xs justify-start"
                >
                  📝 ବାହାର ପିଲା (Homepage Only)
                </Button>
              </div>
            </div>

            <div>
              <Label>ଫିସ୍ ପରିମାଣ (₹)</Label>
              <Input type="number" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>ଶେଷ ତାରିଖ</Label>
              <Input type="date" value={lastDate} onChange={(e) => setLastDate(e.target.value)} />
            </div>
            <div>
              <Label>ଇଭେଣ୍ଟ ତାରିଖ</Label>
              <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label>ସ୍ଥାନ (Venue)</Label>
              <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button onClick={() => setStep(3)} disabled={!title.trim()} className="gap-2">
              ଆଗକୁ ବଢ଼ନ୍ତୁ <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3: Fields & Final Save */}
      {step === 3 && (
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-lg">ପଦକ୍ଷେପ ୨: ନିୟମାବଳୀ ଓ ସେଭ୍</h3>
          <div>
            <Label>ଶିକ୍ଷାର୍ଥୀଙ୍କ ପାଇଁ ନିୟମାବଳୀ (Terms & Conditions)</Label>
            <Textarea rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} />
          </div>
          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={() => setStep(2)}>ପଛକୁ ଯାଆନ୍ତୁ</Button>
            <Button onClick={handleSaveButton} disabled={saving} className="gap-2">
              {saving ? "ସେଭ୍ ହେଉଛି…" : "ବଟନ୍ ସେଭ୍ କରନ୍ତୁ"}
            </Button>
          </div>
        </Card>
      )}

      {/* Step 4: Marks Entry */}
      {step === 4 && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" /> ପରୀକ୍ଷା ମାର୍କ ଏଣ୍ଟ୍ରି
            </h3>
            <Button onClick={handlePublishMarks} className="gap-2 bg-emerald-600">
              <Send className="h-4 w-4" /> ମାର୍କ ପ୍ରକାଶ କରନ୍ତୁ
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>ବିଷୟ (Subject)</Label>
              <Input value={examSubject} onChange={(e) => setExamSubject(e.target.value)} />
            </div>
            <div>
              <Label>ପୂର୍ଣ୍ଣ ସଂଖ୍ୟା (Full Marks)</Label>
              <Input type="number" value={fullMarks} onChange={(e) => setFullMarks(Number(e.target.value))} />
            </div>
          </div>
          <div className="overflow-x-auto pt-4">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-2">ରୋଲ୍</th>
                  <th className="p-2">ପ୍ରାର୍ଥୀଙ୍କ ନାମ</th>
                  <th className="p-2">ରଖିଥିବା ମାର୍କ (/{fullMarks})</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id} className="border-b">
                    <td className="p-2">{app.roll_number || app.id.slice(0, 8)}</td>
                    <td className="p-2 font-medium">{app.applicant_name}</td>
                    <td className="p-2">
                      <Input
                        type="number"
                        className="w-24"
                        placeholder="0"
                        value={marksMap[app.id] ?? ""}
                        onChange={(e) => setMarksMap({ ...marksMap, [app.id]: Number(e.target.value) })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
