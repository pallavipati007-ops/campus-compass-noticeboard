import { useSession } from "@/lib/session";
import { Link } from "@tanstack/react-router";
import { Lock, BookOpen, Download, FileText, Search, Music, Calendar, Award } from "lucide-react";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { repoQuery } from "@/lib/queries";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";

export const Route = createFileRoute("/repository")({
  loader: ({ context }) => context.queryClient.ensureQueryData(repoQuery),
  head: () => ({
    meta: [
      { title: "ଇ-ରିପୋଜିଟୋରୀ (Study Repository) — SSVM Sankhula" },
      { name: "description", content: "ଅରୁଣ ରୁ ଦଶମ ଶ୍ରେଣୀ ପର୍ଯ୍ୟନ୍ତ ସିଲାବସ୍, ପରୀକ୍ଷା ପ୍ରଶ୍ନପତ୍ର, ପ୍ରାର୍ଥନା ପୁସ୍ତିକା ଏବଂ ବାର୍ଷିକ ଶିକ୍ଷା କ୍ୟାଲେଣ୍ଡର।" },
      { name: "keywords", content: "SSVM Sankhula syllabus, SSVM Sankhula question bank, Saraswati Shishu Mandir study material, SSVM prayer book, Bhadrak" },
      { property: "og:title", content: "Study Repository — SSVM Sankhula" },
      { property: "og:description", content: "Download syllabus, question papers, holiday lists, and prayer guides for Saraswati Shishu Vidya Mandir, Sankhula." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RepositoryPage,
});

const QUICK_DOCS = [
  { title: "ଶିକ୍ଷା ବର୍ଷ ୨୦୨୬ ଛୁଟି ତାଲିକା (Academic Holiday List 2026)", type: "Holiday List", icon: Calendar, link: "/notices" },
  { title: "ଦୈନିକ ବିଦ୍ୟାଳୟ ପ୍ରାର୍ଥନା ଓ ଶ୍ଳୋକ ପୁସ୍ତିକା (Daily School Prayers)", type: "Prayers", icon: Music, link: "/notices" },
  { title: "ମାଟ୍ରିକ୍ ବୋର୍ଡ ପରୀକ୍ଷା ନିୟମାବଳୀ (Class 10 Board Guidelines)", type: "Exam Rules", icon: Award, link: "/portal" },
];

interface RepoItem {
  id: string;
  title: string;
  class_name?: string;
  subject?: string;
  file_url: string;
}

function RepositoryPage() {
  const { me, adminToken, ready } = useSession();
  const { data } = useSuspenseQuery(repoQuery);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");

  const items = (Array.isArray(data) ? data : []) as unknown as RepoItem[];
  const filtered = items.filter((file) => {
    const matchClass = selectedClass === "all" || String(file.class_name ?? "").toLowerCase() === selectedClass.toLowerCase();
    const matchSearch = !search || String(file.title ?? "").toLowerCase().includes(search.toLowerCase()) || String(file.subject ?? "").toLowerCase().includes(search.toLowerCase());
    return matchClass && matchSearch;
  });

  if (ready && !me && !adminToken) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mb-4 rounded-full bg-blue-100 p-4 text-blue-700">
          <Lock className="h-10 w-10" />
        </div>
        <h2 className="font-display text-2xl font-bold">ଇ-ରିପୋଜିଟୋରୀ (Study Repository)</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          ପ୍ରଶ୍ନପତ୍ର, ପାଠ୍ୟକ୍ରମ ଓ ଶିକ୍ଷା ସାମଗ୍ରୀ କେବଳ ପଞ୍ଜୀକୃତ ଛାତ୍ରଛାତ୍ରୀ ଓ ଆଚାର୍ଯ୍ୟମାନଙ୍କ ପାଇଁ ଉଦ୍ଦିଷ୍ଟ।
        </p>
        <Link to="/login" className="mt-6">
          <Button className="w-full gap-2">ଲଗ୍‌ଇନ୍ କରନ୍ତୁ</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      {/* Header Banner */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 p-6 text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-md">
            <BookOpen className="h-8 w-8 text-blue-200" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">ଇ-ରିପୋଜିଟୋରୀ (Study Repository)</h1>
            <p className="text-sm text-blue-100">ପ୍ରଶ୍ନ ଭଣ୍ଡାର, ସିଲାବସ୍, ନୋଟ୍ସ ଓ ବିଜ୍ଞପ୍ତି — SSVM ଶଙ୍ଖୁଳା</p>
          </div>
        </div>
      </div>

      {/* Quick Documents */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {QUICK_DOCS.map((doc, i) => {
          const Icon = doc.icon;
          return (
            <Link key={i} to={doc.link}>
              <Card className="border-blue-200/60 bg-blue-50/40 p-4 transition hover:shadow-md dark:bg-blue-950/20 cursor-pointer h-full">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-600 p-2 text-white"><Icon className="h-5 w-5" /></div>
                  <div className="space-y-1">
                    <Badge variant="outline" className="border-blue-300 text-[10px] text-blue-800">{doc.type}</Badge>
                    <h4 className="text-sm font-semibold text-foreground">{doc.title}</h4>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Filter & Search */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="ବିଷୟ ବା ପ୍ରଶ୍ନପତ୍ରର ନାମ ଖୋଜନ୍ତୁ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <select
          className="h-10 rounded-md border bg-background px-3 text-sm font-medium"
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
        >
          <option value="all">ସମସ୍ତ ଶ୍ରେଣୀ (All Classes)</option>
          {SCHOOL_CLASSES.map((c) => (
            <option key={c} value={c}>ଶ୍ରେଣୀ {c}</option>
          ))}
        </select>
      </div>

      {/* Files List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            କୌଣସି ପାଠ୍ୟ ସାମଗ୍ରୀ ମିଳିଲା ନାହିଁ। ଆଡମିନ୍ ପ୍ୟାନେଲରୁ ନୂଆ ପ୍ରଶ୍ନପତ୍ର ବା ବିଜ୍ଞପ୍ତି ଯୋଡ଼ିବା ପରେ ଏଠାରେ ସଙ୍ଗେ ସଙ୍ଗେ ଦେଖାଯିବ।
          </Card>
        ) : (
          filtered.map((file) => (
            <Card key={file.id} className="p-4 transition hover:shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-blue-600 shrink-0" />
                  <div>
                    <h4 className="font-display font-semibold text-foreground">{file.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      ଶ୍ରେଣୀ: <span className="font-medium text-foreground">{file.class_name || "ସମସ୍ତ ଶ୍ରେଣୀ"}</span> · ବିଷୟ: <span className="font-medium text-foreground">{file.subject || "ସାଧାରଣ"}</span>
                    </p>
                  </div>
                </div>
                {file.file_url ? (
                  <a href={file.file_url} target="_blank" rel="noreferrer" download>
                    <Button size="sm" variant="outline" className="gap-1.5 text-blue-700">
                      <Download className="h-4 w-4" /> <span>ଡାଉନଲୋଡ୍</span>
                    </Button>
                  </a>
                ) : (
                  <Badge variant="secondary">ଫାଇଲ୍ ଉପଲବ୍ଧ ନାହିଁ</Badge>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
