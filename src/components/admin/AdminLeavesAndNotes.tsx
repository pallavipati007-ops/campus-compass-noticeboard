import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, X, Sparkles, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTeacherLeaves, adminUpdateLeaveStatus } from "@/lib/teacher-leave.functions";
import { adminListWeeklyNotes, adminGenerateWeeklyNote, adminDeleteWeeklyNote } from "@/lib/weekly-notes.functions";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";
import { errMsg } from "@/lib/files";

export function AdminLeavesPanel({ t }: { t: string }) {
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const { data: leaves = [], isPending } = useQuery({
    queryKey: ["admin-leaves", t],
    queryFn: () => getTeacherLeaves({ data: { token: t } }),
  });

  async function decide(id: string, status: "Approved" | "Rejected") {
    setBusyId(id);
    try {
      await adminUpdateLeaveStatus({ data: { token: t, id, status } });
      toast.success(status === "Approved" ? "ଛୁଟି ମଞ୍ଜୁର ହେଲା" : "ଛୁଟି ନାମଞ୍ଜୁର ହେଲା");
      qc.invalidateQueries({ queryKey: ["admin-leaves"] });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusyId(null); }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">ଶିକ୍ଷକଙ୍କ ଛୁଟି ଆବେଦନ</h2>
      {isPending && <p className="text-sm text-muted-foreground">ଲୋଡ୍ ହେଉଛି…</p>}
      {!isPending && !leaves.length && <p className="text-sm text-muted-foreground">କୌଣସି ଛୁଟି ଆବେଦନ ନାହିଁ।</p>}
      {leaves.map(lv => (
        <div key={lv.id} className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold">{lv.teacherName} · <span className="text-sm font-normal text-muted-foreground">{lv.fromDate} → {lv.toDate}</span></p>
            <p className="text-sm mt-1">{lv.reason}</p>
            <p className="text-xs mt-1 font-semibold">ସ୍ଥିତି: {lv.status}</p>
          </div>
          {lv.status === "Pending" && (
            <div className="flex gap-2">
              <Button size="sm" disabled={busyId === lv.id} onClick={() => decide(lv.id, "Approved")}><Check className="mr-1 h-4 w-4" /> ମଞ୍ଜୁର</Button>
              <Button size="sm" variant="outline" disabled={busyId === lv.id} onClick={() => decide(lv.id, "Rejected")}><X className="mr-1 h-4 w-4" /> ନାମଞ୍ଜୁର</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function AdminWeeklyNotesPanel({ t }: { t: string }) {
  const qc = useQueryClient();
  const [className, setClassName] = useState<string>(SCHOOL_CLASSES[0] ?? "");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [weekLabel, setWeekLabel] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: notes = [], isPending } = useQuery({
    queryKey: ["admin-weekly-notes", t],
    queryFn: () => adminListWeeklyNotes({ data: { token: t } }),
  });

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await adminGenerateWeeklyNote({ data: { token: t, className, subject, topic, weekLabel, publishNow: true } });
      toast.success("ନୂଆ ସାପ୍ତାହିକ ନୋଟ୍ସ ପ୍ରକାଶିତ ହେଲା ଓ ଛାତ୍ରଙ୍କୁ ନୋଟିଫିକେସନ୍ ଗଲା");
      setSubject(""); setTopic(""); setWeekLabel("");
      qc.invalidateQueries({ queryKey: ["admin-weekly-notes"] });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  }

  async function remove(id: string) {
    try {
      await adminDeleteWeeklyNote({ data: { token: t, id } });
      toast.success("ନୋଟ୍ସ ଡିଲିଟ୍ ହେଲା");
      qc.invalidateQueries({ queryKey: ["admin-weekly-notes"] });
    } catch (err) { toast.error(errMsg(err)); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={generate} className="rounded-xl border p-4 space-y-3 max-w-2xl">
        <h2 className="text-lg font-bold flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> ବିଦ୍ୟା AI ସାପ୍ତାହିକ ନୋଟ୍ସ ତିଆରି ଓ ପ୍ରକାଶନ</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">ଶ୍ରେଣୀ
            <select className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={className} onChange={e => setClassName(e.target.value)}>
              {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">ବିଷୟ<Input required value={subject} onChange={e => setSubject(e.target.value)} /></label>
          <label className="text-sm font-semibold">ଟପିକ୍ / ଅଧ୍ୟାୟ<Input required value={topic} onChange={e => setTopic(e.target.value)} /></label>
          <label className="text-sm font-semibold">ସପ୍ତାହ (ଉଦା: ଡିସେମ୍ବର ସପ୍ତାହ ୪)<Input required value={weekLabel} onChange={e => setWeekLabel(e.target.value)} /></label>
        </div>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} AI ନୋଟ୍ସ ବନାଇ ପ୍ରକାଶ କରନ୍ତୁ
        </Button>
      </form>
      <div className="space-y-2">
        {isPending && <p className="text-sm text-muted-foreground">ଲୋଡ୍ ହେଉଛି…</p>}
        {!isPending && !notes.length && <p className="text-sm text-muted-foreground">ଏବେ କୌଣସି ସାପ୍ତାହିକ ନୋଟ୍ସ ନାହିଁ।</p>}
        {notes.map(n => (
          <div key={n.id} className="rounded-lg border p-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-xs text-muted-foreground">{n.class_name} · {n.subject} · {n.week_label} · {n.status}</p>
            </div>
            <Button size="icon" variant="ghost" aria-label="Delete note" onClick={() => remove(n.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}
