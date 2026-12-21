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

      <Dialog open={!!selectedButton} onOpenChange={(open) => !open && setSelectedButton(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
