import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, MessageSquareText, Send, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/session";
import { submitComplaint, getMyComplaints } from "@/lib/public.functions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/complaints")({
  head: () => ({
    meta: [
      { title: "ଅଭିଯୋଗ ଓ ମତାମତ — SSVM Sankhula" },
      { name: "description", content: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା ଅଭିଯୋଗ ଓ ମତାମତ ବାକ୍ସ।" },
      { property: "og:title", content: "Grievance Portal — SSVM Sankhula" },
      { property: "og:description", content: "Direct suggestion and grievance box for students and parents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ComplaintsPage,
});

function ComplaintsPage() {
  const { me, token, adminToken, ready } = useSession();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("Academic");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const myQ = useQuery({
    queryKey: ["my-complaints", token],
    enabled: Boolean(token && me),
    queryFn: () => getMyComplaints({ data: { token: token ?? "" } }),
  });

  if (ready && !me && !adminToken) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mb-4 rounded-full bg-rose-100 p-4 text-rose-700"><Lock className="h-10 w-10" /></div>
        <h2 className="font-display text-2xl font-bold">ଅଭିଯୋଗ ଓ ମତାମତ ବାକ୍ସ</h2>
        <p className="mt-2 text-sm text-muted-foreground">ଅଭିଯୋଗ ଦାଖଲ କରିବା ପାଇଁ ଦୟାକରି ଆପଣଙ୍କ ଖାତାରେ ଲଗ୍‌ଇନ୍ କରନ୍ତୁ।</p>
        <Link to="/login" className="mt-6"><Button className="w-full gap-2">ଲଗ୍‌ଇନ୍ କରନ୍ତୁ</Button></Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
  toast.error("ଦୟାକରି ଆପଣଙ୍କ ଅଭିଯୋଗ ଲେଖନ୍ତୁ");
  return;
    }
    
    setSubmitting(true);
    try {
      const finalName = isAnonymous ? "ଗୋପନୀୟ (Anonymous)" : (name || me?.name || "Student");
      const finalPhone = isAnonymous ? "Confidential" : (phone || me?.phone || "");
      const res = await submitComplaint({
        data: {
          token: token ?? null,
          name: finalName,
          phone: finalPhone,
          subject: `[${category}] ${subject.trim() || "ମତାମତ"}`,
          message: message.trim(),
        },
      });
      setSubmittedRef(res.refCode);
      toast.success("ଆପଣଙ୍କ ଅଭିଯୋଗ ଆଡମିନ୍‌ଙ୍କ ପାଖକୁ ପଠାଗଲା!");
      setName(""); setPhone(""); setSubject(""); setMessage("");
      void qc.invalidateQueries({ queryKey: ["my-complaints"] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "ସବମିଟ୍ ହୋଇପାରିଲା ନାହିଁ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl space-y-6 px-4 py-8">
      <div className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-lg">
        <div className="flex items-center gap-3">
          <MessageSquareText className="h-8 w-8" />
          <div>
            <h1 className="font-display text-2xl font-bold">ଅଭିଯୋଗ ଓ ମତାମତ ବାକ୍ସ</h1>
            <p className="text-sm opacity-90">ବିଦ୍ୟାଳୟର ଉନ୍ନତି ପାଇଁ ଆପଣଙ୍କ ମତାମତ ସିଧାସଳଖ ଆଡମିନ୍‌ଙ୍କ ପାଖକୁ ଯିବ।</p>
          </div>
        </div>
      </div>

      {submittedRef ? (
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-3 text-xl font-bold">ଧନ୍ୟବାଦ! ଅଭିଯୋଗ ଗ୍ରହଣ କରାଗଲା</h2>
          <p className="mt-2 font-mono text-sm font-bold text-primary">ରେଫରେନ୍ସ ନମ୍ବର: {submittedRef}</p>
          <Button onClick={() => setSubmittedRef(null)} variant="outline" className="mt-4">ଆଉ ଏକ ଅଭିଯୋଗ ଦିଅନ୍ତୁ</Button>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">ନୂତନ ଅଭିଯୋଗ / ପରାମର୍ଶ</CardTitle>
            <CardDescription>ପାଠପଢ଼ା, ବସ୍, ଫିସ୍ କିମ୍ବା ପରିମଳ ସମ୍ପର୍କରେ ଜଣାନ୍ତୁ।</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="text-xs font-semibold">ନାମ</label><Input disabled={isAnonymous} placeholder={me?.name || "ନାମ"} value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div><label className="text-xs font-semibold">ଫୋନ୍</label><Input disabled={isAnonymous} placeholder={me?.phone || "ମୋବାଇଲ୍"} value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              </div>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/20 p-3">
                <Checkbox id="anon" checked={isAnonymous} onCheckedChange={(v) => setIsAnonymous(Boolean(v))} />
                <label htmlFor="anon" className="cursor-pointer text-xs font-medium">ମୋ ନାମ ଗୋପନ ରଖନ୍ତୁ</label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">ବିଭାଗ</label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Academic">ପାଠପଢ଼ା</option>
                    <option value="Transport">ସ୍କୁଲ୍ ଗାଡ଼ି / ବସ୍</option>
                    <option value="Fees">ଫିସ୍</option>
                    <option value="Sanitation">ସ୍ୱଚ୍ଛତା</option>
                    <option value="Other">ଅନ୍ୟାନ୍ୟ</option>
                  </select>
                </div>
                <div><label className="text-xs font-semibold">ବିଷୟ</label><Input required placeholder="ମୁଖ୍ୟ ବିଷୟ" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
              </div>
              <div><label className="text-xs font-semibold">ବିବରଣୀ *</label><Textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
              <Button type="submit" disabled={submitting} className="w-full gap-2">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} ଦାଖଲ କରନ୍ତୁ
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {(myQ.data?.length ?? 0) > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">ମୋର ପୂର୍ବ ଅଭିଯୋଗ ଓ ଆଡମିନ୍ ଉତ୍ତର</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {myQ.data?.map((c) => (
              <div key={c.id} className="rounded-xl border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{c.subject}</span>
                  <Badge variant={c.status === "resolved" ? "default" : "secondary"}>{c.status === "resolved" ? "ସମାଧାନ" : "ଖୋଲା"}</Badge>
                </div>
                {c.ref_code && <p className="font-mono text-[11px] text-muted-foreground">Ref: {c.ref_code}</p>}
                <p className="text-muted-foreground">{c.message}</p>
                {c.reply && <div className="mt-2 rounded-lg bg-primary/10 p-2 font-medium text-foreground">ଆଡମିନ୍ ଉତ୍ତର: {c.reply}</div>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
