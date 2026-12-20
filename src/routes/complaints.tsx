import { useSession } from "@/lib/session";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { submitComplaint } from "@/lib/public.functions";
import { MessageSquareText, Send, ShieldCheck, CheckCircle2, User, Phone, Tag, AlertCircle, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

export const Route = createFileRoute("/complaints")({
  head: () => ({
    meta: [
      { title: "ଅଭିଯୋଗ ଓ ମତାମତ (Grievance Portal) — SSVM Sankhula" },
      { name: "description", content: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର ଶଙ୍ଖୁଳା (ଭଦ୍ରକ) ପରିଚାଳନା କମିଟି ପାଇଁ ଅଭିଭାବକ ଓ ଛାତ୍ରଛାତ୍ରୀଙ୍କ ସିଧାସଳଖ ଅଭିଯୋଗ ଓ ସୁଚିନ୍ତିତ ମତାମତ ବାକ୍ସ।" },
      { name: "keywords", content: "SSVM Sankhula grievance, SSVM Sankhula contact, Saraswati Shishu Mandir complaints, Bhadrak school helpline" },
      { property: "og:title", content: "Grievance & Feedback Portal — SSVM Sankhula" },
      { property: "og:description", content: "Direct suggestion and grievance box for parents and students to reach the Secretary and Admin of SSVM Sankhula." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ComplaintsPage,
});

function ComplaintsPage() {
  const { me, adminToken, ready } = useSession();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("Academic");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  if (ready && !me && !adminToken) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mb-4 rounded-full bg-rose-100 p-4 text-rose-700">
          <Lock className="h-10 w-10" />
        </div>
        <h2 className="font-display text-2xl font-bold">ଅଭିଯୋଗ ଓ ମତାମତ ବାକ୍ସ</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          ଅଭିଯୋଗ ବା ମତାମତ ଦାଖଲ କରିବା ପାଇଁ ଦୟାକରି ଆପଣଙ୍କ ଛାତ୍ର/ଆଚାର୍ଯ୍ୟ ଖାତାରେ ଲଗ୍‌ଇନ୍ କରନ୍ତୁ।
        </p>
        <Link to="/login" className="mt-6">
          <Button className="w-full gap-2">ଲଗ୍‌ଇନ୍ କରନ୍ତୁ</Button>
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("ଦୟାକରି ଆପଣଙ୍କ ଅଭିଯୋଗ କିମ୍ବା ମତାମତ ଲେଖନ୍ତୁ");
      return;
    }
    setSubmitting(true);
    try {
      const finalName = isAnonymous ? "ଗୋପନୀୟ (Anonymous Parent/Student)" : (name || "Guest");
      const finalPhone = isAnonymous ? "Confidential" : phone;
      const fullSubject = `[${category}] ${subject.trim() || "ମତାମତ"}`;
      await submitComplaint({ data: { name: finalName, phone: finalPhone, subject: fullSubject, message: message.trim() } });
      const ref = `SSVM-G${Math.floor(100000 + Math.random() * 900000)}`;
      setSubmittedRef(ref);
      toast.success("ଆପଣଙ୍କ ଅଭିଯୋଗ ଆଡମିନ୍‌ଙ୍କ ପାଖକୁ ସଫଳତାର ସହ ପ୍ରେରିତ ହେଲା!");
      setName("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "ସବମିଟ୍ ହୋଇପାରିଲା ନାହିଁ";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-red-700 via-rose-700 to-red-900 p-6 text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-md">
            <MessageSquareText className="h-8 w-8 text-rose-200" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">ଅଭିଯୋଗ ଓ ମତାମତ (Grievance Portal)</h1>
            <p className="text-sm text-rose-100">ବିଦ୍ୟାଳୟର ଉନ୍ନତି ପାଇଁ ଆପଣଙ୍କ ମତାମତ ଆମ ପାଇଁ ଅମୂଲ୍ୟ — SSVM ଶଙ୍ଖୁଳା</p>
          </div>
        </div>
      </div>

      {submittedRef ? (
        <Card className="border-emerald-300 bg-emerald-50/50 p-8 text-center dark:bg-emerald-950/20">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-3 font-display text-2xl font-bold text-emerald-900 dark:text-emerald-100">ଧନ୍ୟବାଦ! ଆପଣଙ୍କ ମତାମତ ସୁରକ୍ଷିତ ଭାବେ ଗ୍ରହଣ କରାଗଲା</h2>
          <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
            ଆଡମିନ୍ (ପ୍ରମୋଦ କୁମାର ପତି ସାର୍) ଏହି ଅଭିଯୋଗ ଯାଞ୍ଚ କରି ଖୁବ୍ ଶୀଘ୍ର ଆବଶ୍ୟକୀୟ ପଦକ୍ଷେପ ଗ୍ରହଣ କରିବେ।
          </p>
          <div className="my-4 inline-block rounded-xl border border-emerald-300 bg-white px-4 py-2 font-mono text-sm font-bold text-emerald-800 shadow-sm">
            ରେଫରେନ୍ସ ନମ୍ବର: {submittedRef}
          </div>
          <div>
            <Button onClick={() => setSubmittedRef(null)} variant="outline" className="mt-2">
              ଆଉ ଏକ ଅଭିଯୋଗ ଦାଖଲ କରନ୍ତୁ
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">ନୂତନ ଅଭିଯୋଗ / ପରାମର୍ଶ ଫର୍ମ</CardTitle>
            <CardDescription>କୌଣସି ଅସୁବିଧା, ଗାଡ଼ି ସମସ୍ୟା, ପାଠପଢ଼ା କିମ୍ବା ପରିମଳ ସମ୍ପର୍କରେ ଜଣାନ୍ତୁ।</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">ଆପଣଙ୍କ ନାମ (Name)</label>
                  <Input disabled={isAnonymous} placeholder="ନାମ ଲେଖନ୍ତୁ" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">ଫୋନ୍ / WhatsApp</label>
                  <Input disabled={isAnonymous} placeholder="ମୋବାଇଲ୍ ନମ୍ବର" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>

              <div className="flex items-center space-x-2 rounded-lg border p-3 bg-muted/20">
                <Checkbox id="anon" checked={isAnonymous} onCheckedChange={(v) => setIsAnonymous(!!v)} />
                <label htmlFor="anon" className="cursor-pointer text-xs font-medium text-foreground">
                  ମୋ ନାମ ଗୋପନ ରଖନ୍ତୁ (Keep my identity anonymous / confidential)
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">ବିଭାଗ (Category)</label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Academic">ପାଠପଢ଼ା (Academic)</option>
                    <option value="Transport">ସ୍କୁଲ୍ ଗାଡ଼ି / ଭ୍ୟାନ୍ (Transport/Bus)</option>
                    <option value="Fees">ଫିସ୍ ସମ୍ବନ୍ଧୀୟ (Fees/Accounts)</option>
                    <option value="Sanitation">ସ୍ୱଚ୍ଛତା ଓ ପରିବେଶ (Sanitation)</option>
                    <option value="Discipline">ଅନ୍ୟାନ୍ୟ ଅଭିଯୋଗ (Other)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">ଅଭିଯୋଗର ବିଷୟ (Subject)</label>
                  <Input required placeholder="ମୁଖ୍ୟ ବିଷୟ" value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">ବିସ୍ତୃତ ବିବରଣୀ (Detailed Message) *</label>
                <Textarea required rows={4} placeholder="ଆପଣଙ୍କ ସମସ୍ୟା ବା ପ୍ରସ୍ତାବ ସ୍ପଷ୍ଟ ଭାବରେ ଲେଖନ୍ତୁ..." value={message} onChange={(e) => setMessage(e.target.value)} />
              </div>

              <Button type="submit" disabled={submitting} className="w-full gap-2 bg-red-700 hover:bg-red-800">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>ଦାଖଲ କରନ୍ତୁ (Submit Grievance)</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
