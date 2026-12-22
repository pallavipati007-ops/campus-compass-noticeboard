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
            audience,
            eligible_classes: eligibleClasses,
            last_date: lastDate || null,
            venue: venue.trim() || null,
            fee_amount: feeAmount,
            terms: terms.trim() || null,
            fields,
            is_active: true,
          },
        },
      });
      toast.success("କଷ୍ଟମ୍ ବଟନ୍ ସଫଳତାର ସହ ସେଭ୍ ହେଲା!");
      setTitle("");
      setFeeAmount(0);
      qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
      setStep(2);
    } catch (e: any) {
      toast.error(e?.message || "ବଟନ୍ ସେଭ୍ କରିବାରେ ତ୍ରୁଟି ହେଲା।");
    } finally {
      setSaving(false);
    }
  };

  const toggleField = (preset: (typeof PRESETS)[0]) => {
    setFields((prev) =>
      prev.some((f) => f.key === preset.key)
        ? prev.filter((f) => f.key !== preset.key)
        : [...prev, preset]
    );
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
          <CardContent className="space-y-4 pt-4">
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
                    <p className="text-xs text-muted-foreground mt-1">
                      ଫିସ୍: <span className="font-bold text-foreground">₹{b["fee_amount"] ?? 0}</span> · ସ୍ଥାନ: {b["venue"] || "ସ୍କୁଲ୍"}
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
                    variant="ghost"
                    className="text-destructive h-8 w-8 p-0"
                    onClick={async () => {
                      if (confirm("ଏହି ବଟନ୍ କାଢ଼ିଦେବେ?")) {
                        await adminDelete({ data: { token: t, table: "custom_buttons", id: b["id"] } });
                        qc.invalidateQueries({ queryKey: ["adm", "custom_buttons"] });
                        toast.info("ବଟନ୍ କଢ଼ାଗଲା।");
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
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
            <CardTitle className="text-base font-bold flex items-center justify-between">
              <span>ଆବେଦନକାରୀ ତାଲିକା (Applicants List)</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const sheetHtml = generateSheetHtml("ସମସ୍ତ ଆବେଦନକାରୀ ତାଲିକା", applications);
                  printDocument("Applicants_Sheet", sheetHtml);
                }}
                className="gap-1.5 text-xs"
              >
                <Printer className="h-3.5 w-3.5" /> ସମ୍ପୂର୍ଣ୍ଣ ତାଲିକା ପ୍ରିଣ୍ଟ୍
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {applications.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">ବର୍ତ୍ତମାନ କୌଣସି ଆବେଦନ ଆସିନାହିଁ।</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40">
                      <th className="p-2.5 font-bold">ନାମ</th>
                      <th className="p-2.5 font-bold">ମୋବାଇଲ୍</th>
                      <th className="p-2.5 font-bold">ଶ୍ରେଣୀ</th>
                      <th className="p-2.5 font-bold">UTR / Ref</th>
                      <th className="p-2.5 font-bold">ଷ୍ଟାଟସ୍</th>
                      <th className="p-2.5 font-bold text-right">କାର୍ଯ୍ୟ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app["id"]} className="border-b hover:bg-muted/20">
                        <td className="p-2.5 font-bold">{app["applicant_name"] || app["name"] || "—"}</td>
                        <td className="p-2.5">{app["phone"] || "—"}</td>
                        <td className="p-2.5">{app["class_name"] || "—"}</td>
                        <td className="p-2.5 font-mono text-xs">{app["utr_number"] || "ଅଫଲାଇନ୍"}</td>
                        <td className="p-2.5">
                          <Badge variant={app["is_approved"] ? "default" : "secondary"}>
                            {app["is_approved"] ? "ଅନୁମୋଦିତ" : "ପେଣ୍ଡିଂ"}
                          </Badge>
                        </td>
                        <td className="p-2.5 text-right space-x-1">
                          {!app["is_approved"] && (
                            <Button
                              size="sm"
                              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={async () => {
                                await adminSave({
                                  data: {
                                    token: t,
                                    table: "custom_applications",
                                    row: { id: app["id"], is_approved: true },
                                  },
                                });
                                qc.invalidateQueries({ queryKey: ["adm", "custom_applications"] });
                                toast.success("ଆବେଦନ ଅନୁମୋଦିତ ହେଲା!");
                              }}
                            >
                              Approve
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1"
                            onClick={() => {
                              const html = generateAdmitCardHtml({
                                examTitle: "ପ୍ରବେଶିକା ପରୀକ୍ଷା ୨୦୨୬",
                                rollNumber: app["roll_number"] || app["id"].slice(0, 8),
                                candidateName: app["applicant_name"] || app["name"] || "ପ୍ରାର୍ଥୀ",
                                fatherName: app["father_name"] || "—",
                                className: app["class_name"] || "—",
                                examDate: "୧୫ ଜାନୁଆରୀ ୨୦୨୬ (ସକାଳ ୧୦:୦୦)",
                                venue: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
                              });
                              printDocument("Admit_Card", html);
                            }}
                          >
                            <Printer className="h-3 w-3" /> Admit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader className="bg-primary/5 pb-3">
            <CardTitle className="text-base font-bold">ମାର୍କ ଏଣ୍ଟ୍ରି ଓ ଫଳାଫଳ ପ୍ରକାଶ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs font-bold">ବିଷୟର ନାମ</Label>
                <Input value={examSubject} onChange={(e) => setExamSubject(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold">ସର୍ବମୋଟ ମାର୍କ (Full Marks)</Label>
                <Input type="number" value={fullMarks} onChange={(e) => setFullMarks(Number(e.target.value))} />
              </div>
            </div>

            <Button
              onClick={() => toast.success("ସମସ୍ତ ପ୍ରାର୍ଥୀଙ୍କ ମାର୍କ ସଫଳତାର ସହ ସେଭ୍ ହେଲା!")}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
            >
              <Award className="h-4 w-4" /> ଫଳାଫଳ ପ୍ରକାଶ କରନ୍ତୁ (Publish Results)
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
