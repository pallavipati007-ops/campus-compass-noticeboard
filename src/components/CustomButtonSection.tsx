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
import { Calendar, MapPin, Printer, CheckCircle2, Loader2, Sparkles, ArrowRight, QrCode } from "lucide-react";

export function CustomButtonSection({ placement = "home" }: { placement?: "home" | "portal" }) {
  const { me, token } = useSession();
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
    venue?: string;
    eventDate?: string;
    className?: string;
  } | null>(null);

  const { data: buttons, isLoading } = useQuery({
    queryKey: ["customButtons"],
    queryFn: () => getCustomButtons(),
    staleTime: 1000 * 60 * 2,
  });

  const activeButtons = (buttons ?? []).filter((b: CustomButton) => {
    if (placement === "home") {
      return b.audience === "both" || b.audience === "external";
    }
    if (placement === "portal") {
      if (b.audience === "external") return false;
      if (me?.className && b.eligible_classes.length > 0 && !b.eligible_classes.includes(me.className)) {
        return false;
      }
      return b.audience === "both" || b.audience === "school";
    }
    return true;
  });

  if (isLoading || activeButtons.length === 0) return null;

  const handleOpenForm = (btn: CustomButton) => {
    if (btn.action_type === "link" && btn.destination_url) {
      window.open(btn.destination_url, "_blank");
      return;
    }
    setSelectedButton(btn);
    setErrorMsg(null);
    setSuccessData(null);
    setFormValues({
      applicant_name: me?.name ?? "",
      name: me?.name ?? "",
      phone: me?.phone ?? "",
      class_name: me?.className ?? "",
      father_name: me?.fatherName ?? "",
    });
    setPaymentMode("phonepe");
    setUtrNumber("");
    setScreenshotNote("");
    setAgreedTerms(false);
  };

  const handleInputChange = (key: string, val: string) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: val,
      ...(key === "applicant_name" ? { name: val } : {}),
    }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedButton) return;
    if (!agreedTerms) {
      setErrorMsg("ଆପଣଙ୍କୁ ନିୟମାବଳୀ ଗ୍ରହଣ (Agree) କରିବା ବାଧ୍ୟତାମୂଳକ ଅଟେ।");
      return;
    }
    const rawPhone = String(formValues["phone"] ?? "").replace(/\D/g, "");
    if (rawPhone.length < 10) {
      setErrorMsg("ଦୟାକରି ସଠିକ୍ ୧୦ ଅଙ୍କର ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ।");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    
   
    try {
      const res = await submitCustomApplication({
        data: {
          buttonId: selectedButton.id,
          ...(token ? { token } : {}),
          values: formValues,
          ...(selectedButton.fee_amount > 0
            ? {
                payment: {
                  mode: paymentMode,
                  ...(utrNumber.trim() ? { utr: utrNumber.trim() } : {}),
                  ...(screenshotNote.trim() ? { note: screenshotNote.trim() } : {}),
                },
              }
            : {}),
        },
      });

      const payload = {
        id: res.id,
        rollNumber: res.rollNumber,
        title: selectedButton.title_or || selectedButton.title,
        applicantName: String(formValues["applicant_name"] ?? formValues["name"] ?? me?.name ?? "Applicant"),
        venue: selectedButton.venue,
        className: formValues["class_name"] ?? me?.className ?? "",
        ...(selectedButton.event_date ? { eventDate: selectedButton.event_date } : {}),
      };
      setSuccessData(payload);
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
          <Sparkles className="h-5 w-5 text-amber-600" />
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            ବିଶେଷ ପ୍ରବେଶିକା, ମେଧାବୃତ୍ତି ଓ ପଞ୍ଜୀକରଣ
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
                <h3 className="font-bold text-lg text-foreground">{btn.title_or || btn.title}</h3>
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

            <Button onClick={() => handleOpenForm(btn)} className="mt-4 w-full gap-2 font-semibold shadow-sm">
              ଆବେଦନ କରନ୍ତୁ / ପଞ୍ଜୀକରଣ <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={!!selectedButton} onOpenChange={(open) => !open && setSelectedButton(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{selectedButton?.title_or || selectedButton?.title}</DialogTitle>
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
                  Roll No: <strong className="text-foreground">{successData.rollNumber}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center pt-2">
                <Button
                  onClick={() =>
                    printAdmitCard(
                      {
                        applicant_name: successData.applicantName,
                        roll_number: successData.rollNumber,
                        class_name: successData.className || "All",
                      },
                      {
                        title_or: successData.title,
                        venue: successData.venue,
                        event_date: successData.eventDate,
                      },
                    )
                  }
                  className="gap-2"
                >
                  <Printer className="h-4 w-4" /> ପ୍ରବେଶ ପତ୍ର ପ୍ରିଣ୍ଟ୍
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
                    ) : f.type === "select" ? (
                      <Select
                        value={formValues[f.key] ?? ""}
                        onValueChange={(val) => handleInputChange(f.key, val)}
                        required={f.required}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="ବାଛନ୍ତୁ" />
                        </SelectTrigger>
                        <SelectContent>
                          {(f.options ?? []).map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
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

              {selectedButton && selectedButton.fee_amount > 0 && (
                <div className="rounded-xl border bg-amber-500/5 p-4 space-y-3">
                  <span className="font-bold text-sm">ପେମେଣ୍ଟ ମାଧ୍ୟମ (₹{selectedButton.fee_amount})</span>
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
                      className="text-xs"
                    >
                      ଅଫଲାଇନ୍ (Cash)
                    </Button>
                  </div>
                  {paymentMode === "phonepe" ? (
                    <div className="rounded-lg border bg-card p-3 text-xs space-y-2">
                      <div>
                        <Label className="text-xs">UTR / Transaction Number *</Label>
                        <Input
                          placeholder="12 digit UTR"
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value)}
                          required
                          className="mt-1 h-8"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Payment Note</Label>
                        <Input
                          placeholder="ସମୟ କିମ୍ବା ନୋଟ୍"
                          value={screenshotNote}
                          onChange={(e) => setScreenshotNote(e.target.value)}
                          className="mt-1 h-8"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-md">
                      ସ୍କୁଲ୍ ଅଫିସ୍‌ରେ ଫିସ୍ ଦାଖଲ କଲେ ଆଡମିନ୍ ଅନୁମୋଦନ କରିବେ।
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-2">
                <p className="font-bold text-foreground">ନିୟମାବଳୀ:</p>
                <p className="text-muted-foreground whitespace-pre-line">{selectedButton?.terms}</p>
                <label className="flex items-center gap-2 pt-1 font-semibold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>ମୁଁ ସମସ୍ତ ନିୟମାବଳୀ ମାନିବାକୁ ସମ୍ମତ।</span>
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
