import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCustomButtons, submitCustomApplication } from "@/lib/custom-buttons.functions";
import type { CustomButton } from "@/lib/custom-buttons.server";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";
import { useSession } from "@/lib/session";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { playNotificationChime } from "@/lib/sound";
import { printAdmitCard } from "@/components/admin/admit-print";
import { 
  Calendar, MapPin, Printer, CheckCircle2, Loader2, Sparkles, 
  ArrowRight, ShieldCheck, QrCode, FileText, CheckSquare 
} from "lucide-react";

export function CustomButtonSection({ placement = "home" }: { placement?: "home" | "portal" }) {
  const { me } = useSession();
  const [selectedButton, setSelectedButton] = useState<CustomButton | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [paymentMode, setPaymentMode] = useState<"phonepe" | "offline">("phonepe");
  const [utrNumber, setUtrNumber] = useState("");
  const [screenshotNote, setScreenshotNote] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{ 
    id: string; 
    rollNumber: string; 
    title: string; 
    applicantName: string; 
    isApproved?: boolean;
    venue?: string;
    eventDate?: string;
  } | null>(null);

  const { data: buttons, isLoading } = useQuery({
    queryKey: ["customButtons"],
    queryFn: () => getCustomButtons(),
    staleTime: 1000 * 60 * 2,
  });

    const activeButtons = (buttons ?? []).filter((b: CustomButton) => {
    if (placement === "home") {
      return b.audience === "both" || b.audience === "external" || b.audience === "home";
    }
    if (placement === "portal") {
      return b.audience === "both" || b.audience === "school" || b.audience === "internal" || b.audience === "portal";
    }
    return true;
  });
  

  if (isLoading || activeButtons.length === 0) return null;

  const handleOpenForm = (btn: CustomButton) => {
    if (btn.action_type === "link" && btn.destination_url) {
      window.open(btn.destination_url, "_blank");
      return;
    }
    const cached = localStorage.getItem(`ssvm_app_${btn.id}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setSuccessData(parsed);
        setSelectedButton(btn);
        return;
      } catch {}
    }
    setSelectedButton(btn);
    setErrorMsg(null);
    setSuccessData(null);
    setFormValues({
      applicant_name: me?.name ?? "",
      phone: me?.phone ?? "",
      class_name: me?.className ?? "",
      father_name: me?.fatherName ?? "",
    });
    setUtrNumber("");
    setScreenshotNote("");
    setAgreedTerms(false);
  };


  const handleInputChange = (key: string, val: string) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedButton) return;
    if (!agreedTerms) {
      setErrorMsg("ଆପଣଙ୍କୁ ନିୟମାବଳୀ ଗ୍ରହଣ (Agree) କରିବା ବାଧ୍ୟତାମୂଳକ ଅଟେ।");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const answers: Record<string, unknown> = { ...formValues };
      if (selectedButton.fee_amount > 0) {
        answers["_payment_mode"] = paymentMode;
        answers["_utr"] = utrNumber.trim();
        answers["_payment_screenshot_note"] = screenshotNote.trim();
        answers["_admin_email_alert"] = "pramodkumarpati594@gmail.com";
      }

      const res = await submitCustomApplication({
        data: {
          button_id: selectedButton.id,
          answers,
        },
      });

      const resultPayload = {
        id: res.id,
        rollNumber: res.rollNumber,
        title: selectedButton.title,
        applicantName: String(formValues["applicant_name"] ?? formValues["name"] ?? me?.name ?? "Applicant"),
        isApproved: false,
        venue: selectedButton.venue,
        ...(selectedButton.event_date ? { eventDate: selectedButton.event_date } : {}),
      };

      localStorage.setItem(`ssvm_app_${selectedButton.id}`, JSON.stringify(resultPayload));
      setSuccessData(resultPayload);
      playNotificationChime();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "ଆବେଦନ ସଫଳ ହେଲା ନାହିଁ; ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="my-8 rounded-2xl border-2 border-primary/20 bg-gradient-to-r from-amber-500/10 via-primary/5 to-orange-500/10 p-6 shadow-md">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-primary/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-600 animate-pulse" />
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            ବିଶେଷ ପ୍ରବେଶିକା, ମେଧାବୃତ୍ତି ଓ ପଞ୍ଜୀକରଣ (Online Registration)
          </h2>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          Active Events
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeButtons.map((btn) => (
          <div
            key={btn.id}
            className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-lg text-foreground">{btn.title}</h3>
                {btn.fee_amount > 0 ? (
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600">
                    ₹{btn.fee_amount}
                  </span>
                ) : (
                  <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-xs font-bold text-blue-600">
                    Free
                  </span>
                )}
              </div>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                {btn.event_date && (
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" /> ତାରିଖ: {btn.event_date}
                  </p>
                )}
                {btn.venue && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" /> ସ୍ଥାନ: {btn.venue}
                  </p>
                )}
              </div>
            </div>

            <Button
              onClick={() => handleOpenForm(btn)}
              className="mt-4 w-full gap-2 font-semibold shadow-sm"
            >
              ଆବେଦନ କରନ୍ତୁ / ପଞ୍ଜୀକରଣ <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      {/* Registration & Admit Card Dialog */}
      <Dialog open={!!selectedButton} onOpenChange={(open) => !open && setSelectedButton(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{selectedButton?.title}</DialogTitle>
            <DialogDescription>
              {selectedButton?.venue && `ସ୍ଥାନ: ${selectedButton.venue} | `}
              {selectedButton?.fee_amount ? `ଫିସ୍: ₹${selectedButton.fee_amount}` : "ନିଶୁଳ୍କ (Free)"}
            </DialogDescription>
          </DialogHeader>

          {successData ? (
            <div className="space-y-4 py-3 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-emerald-700">ଆବେଦନ ସଫଳତାର ସହ ଦାଖଲ ହୋଇଛି!</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  ଆପଣଙ୍କ Roll No: <strong className="text-foreground">{successData.rollNumber}</strong>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  ଆଡମିନ୍ ଯାଞ୍ଚ କରି ଅନୁମୋଦନ କଲାପରେ ଆପଣଙ୍କ Gmail କୁ ନୋଟିଫିକେସନ୍ ଯିବ।
                </p>
              </div>

              <div className="rounded-lg border bg-muted/40 p-4 text-left text-sm space-y-1">
                <p><strong>ନାମ:</strong> {successData.applicantName}</p>
                <p><strong>କାର୍ଯ୍ୟକ୍ରମ:</strong> {successData.title}</p>
                {successData.venue && <p><strong>ପରୀକ୍ଷା କେନ୍ଦ୍ର:</strong> {successData.venue}</p>}
                {successData.eventDate && <p><strong>ତାରିଖ:</strong> {successData.eventDate}</p>}
              </div>

              <div className="flex gap-2 justify-center pt-2">
                <Button
                  onClick={() =>
                    printAdmitCard({
                      title: successData.title,
                      applicantName: successData.applicantName,
                      rollNumber: successData.rollNumber,
                      className: formValues["class_name"] || formValues["class"] || "All",
                      venue: successData.venue || "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା",
                      eventDate: successData.eventDate || "2026",
                      instructions: [
                        "ପରୀକ୍ଷା ଆରମ୍ଭ ହେବାର ୩୦ ମିନିଟ୍ ପୂର୍ବରୁ ପରୀକ୍ଷା କେନ୍ଦ୍ରରେ ପହଞ୍ଚିବା ବାଧ୍ୟତାମୂଳକ।",
                        "ଏହି ପ୍ରବେଶ ପତ୍ର (Admit Card) ସାଙ୍ଗରେ ଆଣିବା ଆବଶ୍ୟକ।",
                        "ମୋବାଇଲ୍ ବା ଇଲେକ୍ଟ୍ରୋନିକ୍ ସାମଗ୍ରୀ ସମ୍ପୂର୍ଣ୍ଣ ନିଷେଧ।"
                      ],
                    })
                  }
                  className="gap-2"
                >
                  <Printer className="h-4 w-4" /> ପ୍ରବେଶ ପତ୍ର (Admit Card) ପ୍ରିଣ୍ଟ୍ କରନ୍ତୁ
                </Button>
                <Button variant="outline" onClick={() => setSelectedButton(null)}>
                  ବନ୍ଦ କରନ୍ତୁ
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              {errorMsg && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Dynamic Fields */}
              <div className="grid gap-3 sm:grid-cols-2">
                {selectedButton?.fields.map((f) => (
                  <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                    <Label className="text-xs font-semibold">
                      {f.label} {f.required && <span className="text-destructive">*</span>}
                    </Label>
                    {f.type === "class" ? (
                      <Select
                        value={formValues[f.key] ?? ""}
                        onValueChange={(val) => handleInputChange(f.key, val)}
                        required={f.required}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="ଶ୍ରେଣୀ ବାଛନ୍ତୁ" />
                        </SelectTrigger>
                        <SelectContent>
                          {SCHOOL_CLASSES.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : f.type === "textarea" ? (
                      <Textarea
                        value={formValues[f.key] ?? ""}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        required={f.required}
                        className="mt-1"
                        rows={2}
                      />
                    ) : (
                      <Input
                        type={f.type}
                        value={formValues[f.key] ?? ""}
                        onChange={(e) => handleInputChange(f.key, e.target.value)}
                        required={f.required}
                        className="mt-1"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Payment Section if fee > 0 */}
              {selectedButton && selectedButton.fee_amount > 0 && (
                <div className="rounded-xl border bg-amber-500/5 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">ପେମେଣ୍ଟ ମାଧ୍ୟମ (Fee: ₹{selectedButton.fee_amount})</span>
                    <span className="text-xs font-semibold text-primary">Pramod Kumar Pati</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={paymentMode === "phonepe" ? "default" : "outline"}
                      onClick={() => setPaymentMode("phonepe")}
                      className="gap-2 text-xs"
                    >
                      <QrCode className="h-4 w-4" /> PhonePe / GPay
                    </Button>
                    <Button
                      type="button"
                      variant={paymentMode === "offline" ? "default" : "outline"}
                      onClick={() => setPaymentMode("offline")}
                      className="gap-2 text-xs"
                    >
                      ଅଫଲାଇନ୍ (Cash)
                    </Button>
                  </div>

                  {paymentMode === "phonepe" ? (
                    <div className="rounded-lg border bg-card p-3 text-xs space-y-2">
                      <p className="font-semibold text-foreground">
                        PhonePe / Google Pay Number: <strong className="text-primary">+91 94370 00000</strong>
                      </p>
                      <p className="text-muted-foreground">
                        UPI ID: <strong className="text-foreground">pramodkumarpati594@okaxis</strong>
                      </p>
                      <div>
                        <Label className="text-xs">Transaction / UTR Number *</Label>
                        <Input
                          placeholder="୧୨ ଡିଜିଟ୍ UTR / Ref No."
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value)}
                          required
                          className="mt-1 h-8"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Payment Screenshot ବିବରଣୀ / File Link</Label>
                        <Input
                          placeholder="Screenshot ନୋଟ୍ କିମ୍ବା ଡ୍ରାଇଭ୍ ଲିଙ୍କ୍"
                          value={screenshotNote}
                          onChange={(e) => setScreenshotNote(e.target.value)}
                          className="mt-1 h-8"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-md">
                      * ଅଫଲାଇନ୍ ମାଧ୍ୟମରେ ସ୍କୁଲ୍ ଅଫିସ୍‌ରେ ଶ୍ରୀ ପ୍ରମୋଦ କୁମାର ପତିଙ୍କୁ ଫିସ୍ ଦେବା ପରେ ଆଡମିନ୍ ଆପଣଙ୍କୁ Approve କରିବେ।
                    </p>
                  )}
                </div>
              )}

              {/* Terms and Conditions */}
              <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-2">
                <p className="font-bold text-foreground">ନିୟମାବଳୀ (Terms & Guidelines):</p>
                <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                  {selectedButton?.terms || "ମୁଁ ଏହି କାର୍ଯ୍ୟକ୍ରମର ସମସ୍ତ ନିୟମାବଳୀ ମାନିବାକୁ ପ୍ରସ୍ତୁତ ଅଛି ଏବଂ ସମସ୍ତ ପ୍ରଦତ୍ତ ତଥ୍ୟ ସଠିକ୍ ଅଟେ।"}
                </p>
                <label className="flex items-center gap-2 pt-1 font-semibold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                  />
                  <span>ମୁଁ ସମସ୍ତ ନିୟମାବଳୀ ପଢ଼ିଲି ଏବଂ ସମ୍ମତି ଜଣାଉଛି (I Agree)</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setSelectedButton(null)} className="w-1/2">
                  ବାତିଲ୍
                </Button>
                <Button type="submit" disabled={submitting || !agreedTerms} className="w-1/2 gap-2">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  ଦାଖଲ କରନ୍ତୁ
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
