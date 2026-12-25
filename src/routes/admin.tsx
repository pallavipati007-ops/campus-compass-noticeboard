
import { DriverManager } from "@/components/admin/DriverManager";
import { OnlineExamBuilder } from "@/components/admin/OnlineExamBuilder";
import { StaffChat } from "@/components/portal/StaffChat";
import { WhatsAppNoticeBroadcaster } from "@/components/admin/WhatsAppNoticeBroadcaster";
import { createFileRoute, Link, useNavigate, useHydrated } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  LayoutDashboard, Smartphone, Users, GraduationCap, ClipboardList, IndianRupee, Palette, Bell, Bus,
  Image as ImageIcon, LayoutGrid, KeyRound, Lock, LogOut, Check, X, Plus, Trash2, Save, Search, Pencil, Sparkles, MessageSquare, Trophy, BookOpen, AlertCircle
} from "lucide-react";

import { CustomButtonManager } from "@/components/admin/CustomButtonManager";
import { OfflinePaperPrinter } from "@/components/admin/OfflinePaperPrinter";
import { AdminLeavesPanel, AdminWeeklyNotesPanel } from "@/components/admin/AdminLeavesAndNotes";

import { useSession } from "@/lib/session";
import {
  adminDashboard, adminSessions, adminResetSessions, adminList, adminSave, adminDelete, adminSaveContent,
  adminUploadImage, adminUploadFile, adminGetKeys, adminSaveKeys, adminTestAI, adminChangePassword, adminVerifyPayment, type AdminTable,
} from "@/lib/admin.functions";

import { staffStudents, staffSaveMarks } from "@/lib/staff.functions";
import { CONTENT_GROUPS } from "@/lib/site-content";
import { compressImage, errMsg } from "@/lib/files";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/components/site/useSite";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel — Saraswati Shishu Vidya Mandir, Sankhula" },
      { name: "description", content: "Admin panel to manage students, teachers, marks, fees and website content." },
      { property: "og:title", content: "Admin Panel — SSVM Sankhula" },
      { property: "og:description", content: "Manage students, teachers, marks, fees and website content." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const TABS = [
  { id: "dash", label: "ଡ୍ୟାସବୋର୍ଡ", icon: LayoutDashboard },
  { id: "sessions", label: "ଡିଭାଇସ୍ ରିସେଟ୍", icon: Smartphone },
  { id: "students", label: "ଛାତ୍ରଛାତ୍ରୀ", icon: Users },
  { id: "teachers", label: "ଆଚାର୍ଯ୍ୟ", icon: GraduationCap },
  { id: "complaints", label: "ଅଭିଯୋଗ ବକ୍ସ", icon: AlertCircle },
  { id: "drivers", label: "ଡ୍ରାଇଭର୍ ପରିଚାଳନା", icon: Bus },
  { id: "marks", label: "ମାର୍କ ଏଣ୍ଟ୍ରି", icon: ClipboardList },
  { id: "payments", label: "ଫି ଯାଞ୍ଚ", icon: IndianRupee },
  { id: "online_exams", label: "ଅନଲାଇନ୍ ପରୀକ୍ଷା", icon: GraduationCap },
  { id: "content", label: "ୱେବସାଇଟ୍ ଲେଖା/ଫଟୋ", icon: Palette },
  { id: "boxes", label: "ବକ୍ସ / ପରିସଂଖ୍ୟାନ", icon: LayoutGrid },
  { id: "custom_buttons", label: "ଇଭେଣ୍ଟ / କଷ୍ଟମ୍ ବଟନ୍", icon: Sparkles },
  { id: "offline_papers", label: "A4 ପ୍ରଶ୍ନପତ୍ର (PDF)", icon: BookOpen },
  { id: "broadcast", label: "WhatsApp ନୋଟିସ୍", icon: Bell },
  { id: "staff_chat", label: "ଷ୍ଟାଫ୍ ଚାଟ୍", icon: MessageSquare },
  { id: "notices", label: "ନୋଟିସ୍ ଓ ସୂଚନା", icon: Bell },
  { id: "gallery", label: "ଫଟୋ ଗ୍ୟାଲେରୀ", icon: ImageIcon },
  { id: "achievements", label: "ଆମ ସଫଳତା", icon: Trophy },
  { id: "leaves", label: "ଶିକ୍ଷକ ଛୁଟି", icon: ClipboardList },
  { id: "weekly_notes", label: "AI ସାପ୍ତାହିକ ନୋଟ୍ସ", icon: Sparkles },
  { id: "repository", label: "ପ୍ରଶ୍ନ ଭଣ୍ଡାର / ବିଜ୍ଞପ୍ତି", icon: BookOpen },
  { id: "keys", label: "AI Keys", icon: KeyRound },
  { id: "password", label: "ପାସୱାର୍ଡ", icon: Lock },
] as const;

type Tab = (typeof TABS)[number]["id"];

function AdminPage() {
  const { ready, adminToken, setAdminToken } = useSession();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<Tab>("dash");
  const nav = useNavigate();

  if (!hydrated || !ready) return <div className="min-h-[60vh]" />;
  if (!adminToken)
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <p className="mb-4 text-muted-foreground">Admin login required</p>
        <Button asChild><Link to="/login" search={{ as: "admin" }}>Go to login</Link></Button>
      </div>
    );

  const t = adminToken;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର ଶଙ୍ଖୁଳା</h1>
          <p className="text-xs text-muted-foreground">ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ / ଆଡମିନ୍ ପ୍ୟାନେଲ୍ (Master Control)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild><Link to="/">Home</Link></Button>
          <Button variant="ghost" size="sm" onClick={() => { setAdminToken(null); nav({ to: "/" }); }}>
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </div>

      <nav aria-label="Admin tabs" className="mb-6 flex gap-1 overflow-x-auto border-b pb-2">
        {TABS.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.id;
          return (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" /> {tb.label}
            </button>
          );
        })}
      </nav>

      <section className="space-y-6">
        {tab === "dash" && <Dashboard t={t} />}
        {tab === "sessions" && <DeviceSessions t={t} />}
        {tab === "students" && <Students t={t} />}
        {tab === "teachers" && (
          <TableEditor t={t} table="teachers" title="ଆଚାର୍ଯ୍ୟ ତାଲିକା" fields={[
            { k: "name", l: "Name (ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ)" },
            { k: "phone", l: "Phone (ଫୋନ୍ ନମ୍ବର)" },
            { k: "designation", l: "Designation (ପଦବୀ)" },
            { k: "class_teacher_of", l: "Class Teacher Of (ଶ୍ରେଣୀ ଶିକ୍ଷକ)", type: "select", options: ["", ...SCHOOL_CLASSES] },
            { k: "classes", l: "Assigned Classes & Subjects (ଯଥା: ପ୍ରଥମ:ଗଣିତ, ଦ୍ୱିତୀୟ:ଇଂରାଜୀ)" },
            { k: "subject", l: "Main Subject (ମୁଖ୍ୟ ବିଷୟ)" },
            { k: "photo_url", l: "Photo / ଫଟୋ", type: "image" },
            { k: "password", l: "New login password (ନୂଆ ପାସୱାର୍ଡ)", type: "password" },
            { k: "is_leader", l: "Leader (show on top)", type: "bool" },
            { k: "sort_order", l: "Order / କ୍ରମ", type: "number" },
          ]} />
        )}
        {tab === "complaints" && (
          <TableEditor
            t={t}
            table="complaints"
            title="ଅଭିଯୋଗ ବକ୍ସ (Parent & Student Grievances)"
            fields={[
              { k: "from_name", l: "ଅଭିଯୋଗକାରୀଙ୍କ ନାମ (Name)" },
              { k: "from_phone", l: "ଫୋନ୍ ନମ୍ବର (Phone)" },
              { k: "from_role", l: "ଭୂମିକା (Role: student / parent / guest)" },
              { k: "subject", l: "ବିଷୟ (Subject)" },
              { k: "message", l: "ଅଭିଯୋଗର ବିବରଣୀ (Message)", type: "textarea" },
              { k: "status", l: "ସ୍ଥିତି (Status: open / resolved)", type: "select", options: ["open", "resolved"] },
              { k: "reply", l: "ଆଡମିନ୍ ଉତ୍ତର / ସମାଧାନ (Admin Reply)", type: "textarea" },
            ]}
          />
        )}
        {tab === "marks" && <Marks t={t} />}
        {tab === "payments" && <Payments t={t} />}
        {tab === "content" && <Content t={t} />}
        {tab === "boxes" && (
          <div className="space-y-8">
            <TableEditor t={t} table="site_boxes" title="ହୋମପେଜ୍ ବକ୍ସ" fields={[
              { k: "title_or", l: "Title (ଓଡ଼ିଆ)" }, { k: "title_en", l: "Title (English)" },
              { k: "body_or", l: "Text (ଓଡ଼ିଆ)", type: "textarea" }, { k: "body_en", l: "Text (English)", type: "textarea" },
              { k: "icon", l: "Icon name" }, { k: "image_url", l: "Photo", type: "image" }, { k: "sort_order", l: "Order", type: "number" },
            ]} />
            <TableEditor t={t} table="site_stats" title="ପରିସଂଖ୍ୟାନ" fields={[
              { k: "label_or", l: "Label (ଓଡ଼ିଆ)" }, { k: "label_en", l: "Label (English)" }, { k: "value", l: "Value" },
              { k: "icon", l: "Icon name" }, { k: "sort_order", l: "Order", type: "number" },
            ]} />
          </div>
        )}
        {tab === "custom_buttons" && <CustomButtonManager t={t} />}
        {tab === "offline_papers" && <OfflinePaperPrinter t={t} />}
        {tab === "online_exams" && <OnlineExamBuilder t={t} />}
        {tab === "drivers" && <DriverManager t={t} />}
        {tab === "broadcast" && <WhatsAppNoticeBroadcaster t={t} />}
        {tab === "staff_chat" && <StaffChat token={t} role="admin" userName="ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ (Admin)" />}
        {tab === "notices" && <WhatsAppNoticeBroadcaster t={t} />}
        {tab === "gallery" && (
          <TableEditor
            t={t}
            table="gallery"
            title="ଫଟୋ ଗ୍ୟାଲେରୀ (School Photos)"
            filter={(r) => r["category"] !== "achievement"}
            defaults={{ category: "general" }}
            fields={[
              { k: "image_url", l: "Photo / ଫଟୋ", type: "image" },
              { k: "caption", l: "Caption / ବିବରଣୀ" },
              { k: "category", l: "Category" },
            ]}
          />
        )}
        {tab === "achievements" && (
          <TableEditor
            t={t}
            table="gallery"
            title="ଆମ ସଫଳତା (Student Achievements & Awards)"
            filter={(r) => r["category"] === "achievement"}
            defaults={{ category: "achievement" }}
            fields={[
              { k: "image_url", l: "Achiever Photo / ଫଟୋ", type: "image" },
              { k: "caption", l: "Student Name & Award / ଛାତ୍ରଛାତ୍ରୀଙ୍କ ନାମ ଓ ସଫଳତା" },
              { k: "category", l: "Category (achievement)" },
            ]}
          />
        )}
                {tab === "repository" && (
          <TableEditor
            t={t}
            table="repository"
            title="ପ୍ରଶ୍ନ ଭଣ୍ଡାର ଓ ବିଜ୍ଞପ୍ତି (Question Bank & Documents)"
            fields={[
              { k: "title", l: "ଶୀର୍ଷକ (Title)" },
              { k: "class_name", l: "ଶ୍ରେଣୀ (Class)", type: "select", options: ["ସମସ୍ତ", ...SCHOOL_CLASSES] },
              { k: "subject", l: "ବିଷୟ (Subject)" },
              { k: "file_url", l: "PDF / ପ୍ରଶ୍ନପତ୍ର ଫାଇଲ୍", type: "file" },
            ]}
          />
        )}
        
        {tab === "leaves" && <AdminLeavesPanel t={t} />}
        {tab === "weekly_notes" && <AdminWeeklyNotesPanel t={t} />}
        
        {tab === "keys" && <Keys t={t} />}
        {tab === "password" && <Password t={t} />}
      </section>
    </div>
  );
}
function Card({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

function Dashboard({ t }: { t: string }) {
  const q = useQuery({ queryKey: ["adm-dash"], queryFn: () => adminDashboard({ data: { token: t } }) });
  const d = q.data;
  const items = d
    ? [
        ["ଛାତ୍ରଛାତ୍ରୀ", d.students], ["ଆଚାର୍ଯ୍ୟ", d.teachers], ["ଅପେକ୍ଷାରତ ଫି", d.pending],
        ["ଅଭିଯୋଗ", d.complaints], ["ପରୀକ୍ଷା", d.exams], ["ପରୀକ୍ଷା ଦେଇଛନ୍ତି", d.attempts], ["ସଂଗ୍ରହ ₹", d.collected],
      ]
    : [];
  return (
    <Card title="ଡ୍ୟାସବୋର୍ଡ">
      {q.isError && <p className="text-destructive">{errMsg(q.error)}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map(([l, v]) => (
          <div key={String(l)} className="rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 p-4">
            <div className="text-2xl font-bold text-primary">{String(v)}</div>
            <div className="text-sm text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DeviceSessions({ t }: { t: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["adm-sessions"], queryFn: () => adminSessions({ data: { token: t } }) });
  const reset = async (scope: "all" | "student" | "teacher" | "one", subjectId?: string) => {
    if (!confirm("Are you sure? This logs them out.")) return;
    try {
         await adminResetSessions({ data: { token: t, scope, ...(subjectId ? { subjectId } : {}) } });
      
      qc.invalidateQueries({ queryKey: ["adm-sessions"] });
      toast.success("Device reset");
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Card
      title="ଲଗଇନ୍ ହୋଇଥିବା ଡିଭାଇସ୍"
      right={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => reset("student")}>Reset all students</Button>
          <Button size="sm" variant="outline" onClick={() => reset("teacher")}>Reset all teachers</Button>
          <Button size="sm" variant="destructive" onClick={() => reset("all")}>Reset all</Button>
        </div>
      }
    >
      <p className="mb-4 text-xs text-muted-foreground">
        ଏଠାରୁ ଆପଣ ଯେକୌଣସି ଛାତ୍ରଛାତ୍ରୀ, ଆଚାର୍ଯ୍ୟ କିମ୍ବା ଡ୍ରାଇଭର୍‌ଙ୍କ ଡିଭାଇସ୍ ଲଗଆଉଟ୍ / ରିସେଟ୍ କରିପାରିବେ।
      </p>
      <div className="space-y-2">
        {q.data?.map((s) => (
          <div key={s.id} className="flex items-center justify-between rounded-xl border p-3">
            <div>
              <div className="font-semibold">{s.name} <span className="text-xs uppercase text-muted-foreground">({s.role})</span></div>
              <div className="text-xs text-muted-foreground">Last seen: {new Date(s.lastSeen).toLocaleString()}</div>
            </div>
            <Button size="sm" variant="outline" onClick={() => reset("one", s.subjectId)}>Reset device</Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

type Field = {
  k: string;
  l: string;
  type?: "text" | "textarea" | "image" | "file" | "bool" | "number" | "date" | "password" | "select";
  optional?: boolean;
  options?: readonly string[] | string[];
};

async function uploadPick(t: string, folder: string, isPdf = false): Promise<string | null> {
  return new Promise((resolve) => {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = isPdf ? "application/pdf,image/*" : "image/*";
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      try {
        toast.info("ଫାଇଲ୍ ଅପଲୋଡ୍ ହେଉଛି, ଦୟାକରି ଅପେକ୍ଷା କରନ୍ତୁ...");
        const reader = new FileReader();
        reader.onload = async () => {
          const b64 = (reader.result as string) || "";
          const mime = f.type || (f.name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream");
          const r = await adminUploadFile({ data: { token: t, base64: b64, mime, folder } });
          toast.success("ଫାଇଲ୍ ସଫଳତାର ସହ ଅପଲୋଡ୍ ହେଲା!");
          resolve(r.url || r.path);
        };
        reader.readAsDataURL(f);
      } catch (e: any) {
        toast.error(e?.message || "ଅପଲୋଡ୍ ବିଫଳ ହେଲା");
        resolve(null);
      }
    };
    inp.click();
  });
}

function RowForm({ t, table, fields, row, onDone }: { t: string; table: AdminTable; fields: Field[]; row: Row; onDone: () => void }) {
  const [v, setV] = useState<Row>({ ...row });
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  const save = async () => {
    setBusy(true);
    try {
      await adminSave({ data: { token: t, table, row: v } });
      toast.success("ସଫଳତାର ସହ ସେଭ୍ ହେଲା!");
      void qc.invalidateQueries({ queryKey: ["adm", table] });
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-2 text-xs">
      {fields.map((f) => (
        <label key={f.k} className="block space-y-1">
          <span className="font-semibold text-muted-foreground">{f.l}</span>
          {f.type === "bool" ? (
            <div className="pt-2">
              <input type="checkbox" checked={!!v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.checked })} className="h-4 w-4 rounded" />
            </div>
          ) : f.type === "textarea" ? (
            <Textarea rows={3} value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className="text-xs" />
          ) : f.type === "select" ? (
            <select
              value={v[f.k] ?? ""}
              onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
              className="h-9 w-full rounded-md border bg-background px-3 text-xs"
            >
              <option value="">-- ବାଛନ୍ତୁ --</option>
              {(f.options ?? SCHOOL_CLASSES).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : f.type === "image" ? (
            <div className="flex items-center gap-3">
              {(v[f.k + "_preview"] || v[f.k + "_signed"] || v[f.k]) && (
                <img src={v[f.k + "_preview"] || v[f.k + "_signed"] || v[f.k]} alt="" className="h-14 w-14 rounded object-cover border" />
              )}
              <Button type="button" size="sm" variant="outline" onClick={async () => {
                const p = await uploadPick(t, table, false);
                if (p) setV({ ...v, [f.k]: p });
              }}>{v[f.k] ? "ଫଟୋ ବଦଳାନ୍ତୁ" : "ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ"}</Button>
            </div>
          ) : f.type === "file" ? (
            <div className="flex items-center gap-2">
              <Input value={v[f.k] ?? ""} readOnly placeholder="କୌଣସି ଫାଇଲ୍ ନାହିଁ" className="text-xs bg-muted/20" />
              <Button type="button" size="sm" variant="secondary" onClick={async () => {
                const p = await uploadPick(t, "repository", true);
                if (p) setV({ ...v, [f.k]: p });
              }}>
                ଫାଇଲ୍ / PDF ବାଛନ୍ତୁ
              </Button>
            </div>
          ) : (
            <Input
              type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "password" ? "password" : "text"}
              value={v[f.k] ?? ""}
              onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
              className="text-xs"
            />
          )}
        </label>
      ))}
      <div className="flex gap-2 md:col-span-2 pt-2">
        <Button onClick={save} disabled={busy} size="sm"><Save className="h-4 w-4" /> ସେଭ୍ କରନ୍ତୁ</Button>
        <Button variant="outline" onClick={onDone} size="sm">ବାତିଲ୍</Button>
      </div>
    </div>
  );
}


function cleanRow(r: Row) {
  const o: Row = {};
  for (const [k, val] of Object.entries(r)) if (!k.endsWith("_preview")) o[k] = val;
  return o;
}

function TableEditor({ t, table, title, fields, eq, defaults, filter }: {
  t: string; table: AdminTable; title: string; fields: Field[]; eq?: Record<string, string>; defaults?: Row; filter?: (r: Row) => boolean;
}) {
  const qc = useQueryClient();
  const key = ["adm", table, eq];
  const q = useQuery({ queryKey: key, queryFn: () => adminList({ data: eq ? { token: t, table, eq } : { token: t, table } }) });
  const [edit, setEdit] = useState<Row | null>(null);
  const done = () => { setEdit(null); qc.invalidateQueries({ queryKey: ["adm", table] }); qc.invalidateQueries({ queryKey: ["site"] }); qc.invalidateQueries({ queryKey: ["home"] }); };
  const del = async (r: Row) => {
    if (!confirm("Delete?")) return;
    try { await adminDelete({ data: { token: t, table, id: r["id"] } }); done(); } catch (e) { toast.error(errMsg(e)); }
  };
  const rows = (q.data ?? []).filter(filter ?? (() => true));
  const imgField = fields.find((f) => f.type === "image");
  return (
    <Card title={`${title} (${rows.length})`} right={<Button size="sm" onClick={() => setEdit({ ...defaults })}><Plus className="h-4 w-4" /> Add</Button>}>
      {edit && !edit["id"] && <div className="mb-4"><RowForm t={t} table={table} fields={fields} row={edit} onDone={done} /></div>}
      {q.isError && <p className="text-destructive">{errMsg(q.error)}</p>}
      <div className="space-y-2">
        {rows.map((r) =>
          edit && edit["id"] === r["id"] ? (
            <RowForm key={r["id"]} t={t} table={table} fields={fields} row={cleanRow(edit)} onDone={done} />
          ) : (
            <div key={r["id"]} className="flex items-center gap-3 rounded-xl border p-3">
              {imgField && r[imgField.k + "_signed"] && <img src={r[imgField.k + "_signed"]} alt="" className="h-12 w-12 rounded object-cover" />}
              <div className="min-w-0 flex-1 text-sm">
                <div className="truncate font-semibold">{String(r[fields[0]!.type === "image" ? fields[1]!.k : fields[0]!.k] ?? "")}</div>
                <div className="truncate text-muted-foreground">
                  {fields.slice(1, 5).filter((f) => !f.type || f.type === "text" || f.type === "date" || f.type === "number").map((f) => r[f.k]).filter(Boolean).join(" · ")}
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => del(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          ),
        )}
      </div>
    </Card>
  );
}

const STUDENT_FIELDS: Field[] = [
  { k: "name", l: "Name (ଛାତ୍ରଛାତ୍ରୀଙ୍କ ନାମ)" },
  { k: "class_name", l: "Class (ଶ୍ରେଣୀ)", type: "select", options: SCHOOL_CLASSES },
  { k: "roll_no", l: "Roll no (ରୋଲ୍ ନମ୍ବର)" },
  { k: "phone", l: "Phone (ଫୋନ୍ ନମ୍ବର)" },
  { k: "father_name", l: "Father name (ବାପାଙ୍କ ନାମ)" },
  { k: "mother_name", l: "Mother name (ମା'ଙ୍କ ନାମ)" },
  { k: "dob", l: "Date of birth (ଜନ୍ମ ତାରିଖ)", type: "date" },
  { k: "blood_group", l: "Blood group" },
  { k: "photo_url", l: "Photo", type: "image" },
  { k: "school_fee", l: "Individual school fee (blank = class fee)", type: "number", optional: true },
  { k: "vehicle_fee", l: "Individual vehicle fee (blank = class fee)", type: "number", optional: true },
  { k: "tuition_fee", l: "Individual tuition fee (blank = class fee)", type: "number", optional: true },
  { k: "monthly_increment", l: "Monthly increment for this student", type: "number" },
  { k: "takes_tuition", l: "Takes tuition", type: "bool" },
  { k: "uses_vehicle", l: "Uses vehicle", type: "bool" },
];
function useClasses(t: string) {
  const q = useQuery({ queryKey: ["adm", "students", undefined], queryFn: () => adminList({ data: { token: t, table: "students" } }) });
  return useMemo(() => Array.from(new Set((q.data ?? []).map((s) => String(s["class_name"])))).sort(), [q.data]);
}

function Students({ t }: { t: string }) {
  const classes = useClasses(t);
  const [cls, setCls] = useState("");
  const [s, setS] = useState("");
  const filter = (r: Row) =>
    (!cls || r["class_name"] === cls) &&
    (!s || `${r["name"]} ${r["phone"]} ${r["father_name"]}`.toLowerCase().includes(s.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="">ସବୁ ଶ୍ରେଣୀ</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Name / phone / father" value={s} onChange={(e) => setS(e.target.value)} />
        </div>
      </div>
      <TableEditor t={t} table="students" title="ଛାତ୍ରଛାତ୍ରୀ" fields={STUDENT_FIELDS} filter={filter} defaults={{ class_name: cls }} />
    </div>
  );
}

function Marks({ t }: { t: string }) {
  const classes = useClasses(t);
  const [cls, setCls] = useState("");
  const [exam, setExam] = useState("");
  const [subject, setSubject] = useState("");
  const [full, setFull] = useState(100);
  const [got, setGot] = useState<Record<string, string>>({});
  const q = useQuery({ queryKey: ["adm-marks-st", cls], queryFn: () => staffStudents({ data: { token: t, className: cls } }), enabled: !!cls });
  const save = async () => {
    try {
      const rows = (q.data ?? []).filter((s) => got[s.id] !== undefined && got[s.id] !== "").map((s) => ({ studentId: s.id, obtained: Number(got[s.id]) }));
      const r = await staffSaveMarks({ data: { token: t, examName: exam, subject, maxMarks: full, rows } });
      toast.success(`${r.saved} students saved`);
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Card title="ଅଫଲାଇନ୍ ପରୀକ୍ଷା ମାର୍କ">
      <div className="grid gap-3 md:grid-cols-4">
        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={cls} onChange={(e) => { setCls(e.target.value); setGot({}); }}>
          <option value="">ଶ୍ରେଣୀ ବାଛନ୍ତୁ</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Input placeholder="Exam name (e.g. Half Yearly)" value={exam} onChange={(e) => setExam(e.target.value)} />
        <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Input type="number" placeholder="Full mark" value={full} onChange={(e) => setFull(Number(e.target.value))} />
      </div>
      {cls && (
        <div className="mt-4 space-y-1">
          {q.data?.map((s, i) => (
            <div key={s.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
              <span className="w-6 text-sm text-muted-foreground">{i + 1}</span>
              <span className="flex-1 text-sm font-medium">{s.name}</span>
              <Input className="w-24" type="number" min={0} max={full} placeholder="Secured" value={got[s.id] ?? ""} onChange={(e) => setGot({ ...got, [s.id]: e.target.value })} />
              <span className="w-14 text-sm text-muted-foreground">/ {full}</span>
            </div>
          ))}
          <Button className="mt-3" onClick={save} disabled={!exam || !subject}><Save className="h-4 w-4" /> Save marks</Button>
        </div>
      )}
    </Card>
  );
}

function Payments({ t }: { t: string }) {
  const q = useQuery({ queryKey: ["adm", "payments"], queryFn: () => adminList({ data: { token: t, table: "payments" } }) });
  const set = async (id: string, status: "approved" | "rejected") => {
    try { const result = await adminVerifyPayment({ data: { token: t, id, status } }); q.refetch(); toast.success(result.purgePending ? "Approved; screenshot cleanup needs retry" : status); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Card title="ଫି ପେମେଣ୍ଟ ଯାଞ୍ଚ">
      {q.data?.length === 0 && <p className="text-muted-foreground">କୌଣସି ପେମେଣ୍ଟ ନାହିଁ।</p>}
      <div className="space-y-2">
        {q.data?.map((p) => (
          <div key={p["id"]} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            {p["screenshot_path_signed"] && <a href={p["screenshot_path_signed"]} target="_blank" rel="noreferrer"><img src={p["screenshot_path_signed"]} alt="" className="h-16 w-16 rounded object-cover" /></a>}
            <div className="flex-1 text-sm">
              <div className="font-semibold">{p["student_name"]} · {p["class_name"]} · ₹{p["amount"]}</div>
              <div className="text-muted-foreground">{p["month_label"]} · UTR {p["utr"] || "—"} · AI: {p["ai_verdict"]}</div>
              <div className="text-xs font-medium">{p["status"]}</div>
            </div>
            {p["status"] === "approved" && p["screenshot_path"] && <Button variant="outline" size="sm" onClick={() => set(p["id"], "approved")}>Retry screenshot cleanup</Button>}
            {p["status"] === "pending" && (
              <div className="flex gap-2">
                <Button size="sm" aria-label="Approve payment" onClick={() => set(p["id"], "approved")}><Check className="h-4 w-4" /></Button>
                <Button size="sm" variant="outline" aria-label="Reject payment" onClick={() => set(p["id"], "rejected")}><X className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

function Content({ t }: { t: string }) {
  const site = useSite();
  const q = useQuery({ queryKey: ["adm", "site_content"], queryFn: () => adminList({ data: { token: t, table: "site_content" } }) });
  const saved = useMemo(() => Object.fromEntries((q.data ?? []).map((r) => [r["key"], r["value"]])), [q.data]);
  const [v, setV] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Record<string, string>>({});
  const [group, setGroup] = useState(CONTENT_GROUPS[0]!.id);
  const g = CONTENT_GROUPS.find((x) => x.id === group)!;
  const val = (k: string) => v[k] ?? saved[k] ?? "";
  const save = async () => {
    try {
      const r = await adminSaveContent({ data: { token: t, values: v } });
      toast.success(`Saved ${r.saved}`);
      setV({});
      q.refetch();
      site.refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Card title="ୱେବସାଇଟ୍ ଲେଖା ଓ ଫଟୋ" right={<Button onClick={save} disabled={!Object.keys(v).length}><Save className="h-4 w-4" /> Save</Button>}>
      <div className="mb-4 flex flex-wrap gap-2">
        {CONTENT_GROUPS.map((x) => (
          <button key={x.id} onClick={() => setGroup(x.id)} className={`rounded-full px-3 py-1 text-sm ${group === x.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{x.title}</button>
        ))}
      </div>
      <p className="mb-3 text-xs text-muted-foreground">ଖାଲି ରଖିଲେ ମୂଳ ଲେଖା ଦେଖାଯିବ।</p>
      <div className="space-y-4">
        {g.fields.map((f) => {
          const keys = f.bilingual ? [[`${f.key}_or`, "ଓଡ଼ିଆ"], [`${f.key}_en`, "English"]] : [[f.key, ""]];
          const def = (lang: string) => (typeof f.def === "string" ? f.def : f.def ? (lang === "English" ? f.def.en : f.def.or) : "");
          return (
            <div key={f.key} className="rounded-xl border p-3">
              <div className="mb-2 text-sm font-semibold">{f.label}</div>
              {f.kind === "image" ? (
                <div className="flex items-center gap-3">
                  {(preview[f.key] || site.images[f.key]) && <img src={preview[f.key] || site.images[f.key]} alt="" className="h-16 w-16 rounded object-cover" />}
                  <Button size="sm" variant="outline" onClick={async () => {
                    const p = await uploadPick(t, "site");
                    if (p) { setV({ ...v, [f.key]: p }); setPreview({ ...preview, [f.key]: "" }); toast.info("Press Save"); }
                  }}>Upload</Button>
                  {val(f.key) && <Button size="sm" variant="ghost" onClick={() => setV({ ...v, [f.key]: "" })}>Reset</Button>}
                </div>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {keys.map(([k, lang]) => (
                    <div key={k}>
                      {lang && <span className="text-xs text-muted-foreground">{lang}</span>}
                      {f.kind === "textarea" ? (
                        <Textarea placeholder={def(lang!)} value={val(k!)} onChange={(e) => setV({ ...v, [k!]: e.target.value })} />
                      ) : (
                        <Input placeholder={def(lang!)} value={val(k!)} onChange={(e) => setV({ ...v, [k!]: e.target.value })} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Keys({ t }: { t: string }) {
  const q = useQuery({ queryKey: ["adm-keys"], queryFn: () => adminGetKeys({ data: { token: t } }) });
  const [g, setG] = useState(["", "", ""]);
  const [r, setR] = useState(["", "", ""]);
  const [test, setTest] = useState("");
  const save = async () => {
    try {
      await adminSaveKeys({ data: { token: t, gemini: g, groq: r } });
      toast.success("AI Keys ସଫଳତାର ସହ ସେଭ୍ ହେଲା!");
      setG(["", "", ""]);
      setR(["", "", ""]);
      q.refetch();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const row = (label: string, vals: string[], set: (x: string[]) => void, status: string[] | undefined) =>
    vals.map((x, i) => (
      <div key={label + i} className="flex items-center gap-2">
        <span className="w-28 text-sm font-medium">{label} #{i + 1}</span>
        <Input
          type="password"
          placeholder={status?.[i] ? "✓ ସେଭ୍ ଅଛି (ନୂଆ ପାଇଁ ଟାଇପ୍ କରନ୍ତୁ)" : "Key ଦିଅନ୍ତୁ"}
          value={x}
          onChange={(e) => {
            const n = [...vals];
            n[i] = e.target.value;
            set(n);
          }}
        />
        <span className={`text-xs ${status?.[i] ? "text-emerald-600 font-bold" : "text-muted-foreground"}`}>
          {status?.[i] ? "● ସକ୍ରିୟ" : "○ ଖାଲି"}
        </span>
      </div>
    ));
  return (
    <Card title="Vidya AI ମାଗଣା Keys (3 Gemini + 3 Groq)">
      <p className="mb-4 text-xs text-muted-foreground">
        ସ୍କୁଲ୍ ପାଇଁ ୧୦୦% ମାଗଣା AI ସେବା ପାଇଁ ୩ଟି Gemini Key ଏବଂ ୩ଟି Groq Key ଏଠାରେ ସେଭ୍ କରିପାରିବେ। ଗୋଟିଏ କି’ ର ଲିମିଟ୍ ସରିଲେ ସିଷ୍ଟମ୍ ସ୍ୱତଃ ପରବର୍ତ୍ତୀ କି’ ବ୍ୟବହାର କରିବ।
      </p>
      <div className="space-y-3">
        <div className="rounded-xl border p-3 bg-muted/20 space-y-2">
          <p className="text-xs font-bold text-primary">Google Gemini API Keys (3 Free Keys):</p>
          {row("Gemini", g, setG, q.data?.gemini)}
        </div>
        <div className="rounded-xl border p-3 bg-muted/20 space-y-2">
          <p className="text-xs font-bold text-primary">Groq API Keys (3 Free Keys):</p>
          {row("Groq", r, setR, q.data?.groq)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={save}><Save className="h-4 w-4" /> Save All Keys</Button>
        <Button
          variant="outline"
          onClick={async () => {
            setTest("Testing AI connection…");
            const x = await adminTestAI({ data: { token: t } });
            setTest(x.ok ? `✓ ସଫଳ (${x.provider}): ${x.text}` : `✗ ବିଫଳ: ${x.text}`);
          }}
        >
          Test AI
        </Button>
      </div>
      {test && <p className="mt-3 text-sm font-semibold">{test}</p>}
    </Card>
  );
}

function Password({ t }: { t: string }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  return (
    <Card title="Admin Password ବଦଳାନ୍ତୁ">
      <div className="max-w-sm space-y-2">
        <Input type="password" placeholder="Current password (ବର୍ତ୍ତମାନର ପାସୱାର୍ଡ)" value={cur} onChange={(e) => setCur(e.target.value)} />
        <Input type="password" placeholder="New password (ନୂଆ ପାସୱାର୍ଡ ୬+ ଅକ୍ଷର)" value={next} onChange={(e) => setNext(e.target.value)} />
        <Button onClick={async () => {
          const r = await adminChangePassword({ data: { token: t, current: cur, next } });
          if (r.ok) { toast.success("Password changed"); setCur(""); setNext(""); } else toast.error(r.error);
        }}>Change Password</Button>
      </div>
    </Card>
  );
}
