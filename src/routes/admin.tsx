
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

import { useSession } from "@/lib/session";
import {
  adminDashboard, adminSessions, adminResetSessions, adminList, adminSave, adminDelete, adminSaveContent,
  adminUploadImage, adminGetKeys, adminSaveKeys, adminTestAI, adminChangePassword, adminVerifyPayment, type AdminTable,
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
        {tab === "staff_chat" && <StaffChat role="admin" userName="ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ (Admin)" />}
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
              { k: "file_url", l: "ଫାଇଲ୍ / PDF URL" },
            ]}
          />
        )}
        {tab === "keys" && <Keys t={t} />}
        {tab === "password" && <Password t={t} />}
      </section>
    </div>
  );
}
