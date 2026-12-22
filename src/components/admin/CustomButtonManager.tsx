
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
