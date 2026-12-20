import { useSession } from "@/lib/session";
import { Lock } from "lucide-react";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { noticesQuery } from "@/lib/queries";
import { Bell, Pin, Search, Calendar, ChevronRight, Volume2, ShieldAlert, Sparkles, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/notices")({
  loader: ({ context }) => context.queryClient.ensureQueryData(noticesQuery),
  head: () => ({
    meta: [
      { title: "ସରକାରୀ ବିଜ୍ଞପ୍ତି (Official Notices) — SSVM Sankhula" },
      { name: "description", content: "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା (ଭଦ୍ରକ) ର ସମସ୍ତ ପରୀକ୍ଷା, ନାମଲେଖା, ଛୁଟି ଏବଂ ଜରୁରୀ ନୋଟିସ୍।" },
      { name: "keywords", content: "SSVM Sankhula notices, Saraswati Shishu Vidya Mandir Sankhula, SSVM Sankhula exam notice, Bhadrak school notices, ଶଙ୍ଖୁଳା ଶିଶୁ ମନ୍ଦିର ନୋଟିସ୍" },
      { property: "og:title", content: "Official Notices — SSVM Sankhula, Bhadrak" },
      { property: "og:description", content: "Official announcements, examination schedules, and urgent notices from Saraswati Shishu Vidya Mandir, Sankhula." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NoticesPage,
});

/** Zero-storage synthesizer chime: notification sound without any audio file download */
function playNoticeChime() {
  if (typeof window === "undefined") return;
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15); // E6 chime
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Audio Context guarded for silent mode
  }
}
type NoticeItem = { id: string; title_en: string; title_or: string; body: string; is_pinned: boolean; created_at: string };

function NoticesPage() {
  const { me, adminToken, ready } = useSession();
  const { data } = useSuspenseQuery(noticesQuery);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "pinned" | "exam" | "holiday">("all");
  const [selected, setSelected] = useState<NoticeItem | null>(null);

  // Protected: Only logged in student/teacher/admin can view notices
  if (ready && !me && !adminToken) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mb-4 rounded-full bg-amber-100 p-4 text-amber-700">
          <Lock className="h-10 w-10" />
        </div>
        <h2 className="font-display text-2xl font-bold">ସରକାରୀ ବିଜ୍ଞପ୍ତି ବୋର୍ଡ (Protected)</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          ଏହି ବିଜ୍ଞପ୍ତି ବୋର୍ଡ କେବଳ ବିଦ୍ୟାଳୟର ପଞ୍ଜୀକୃତ ଛାତ୍ରଛାତ୍ରୀ, ଅଭିଭାବକ ଏବଂ ଆଚାର୍ଯ୍ୟମାନଙ୍କ ପାଇଁ ସଂରକ୍ଷିତ।
        </p>
        <Link to="/login" className="mt-6">
          <Button className="w-full gap-2">ଲଗ୍‌ଇନ୍ କରନ୍ତୁ</Button>
        </Link>
      </div>
    );
  }


  const list = (data.notices ?? []) as NoticeItem[];
  const filtered = list.filter((n) => {
    const text = `${n.title_en ?? ""} ${n.title_or ?? ""} ${n.body ?? ""}`.toLowerCase();
    const matchesSearch = text.includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (activeTab === "pinned") return n.is_pinned;
    if (activeTab === "exam") return text.includes("exam") || text.includes("ପରୀକ୍ଷା");
    if (activeTab === "holiday") return text.includes("holiday") || text.includes("ଛୁଟି");
    return true;
  });

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      {/* Header Banner */}
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-md">
              <Bell className="h-8 w-8 animate-bounce text-yellow-200" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold md:text-3xl">ସରକାରୀ ବିଜ୍ଞପ୍ତି (Official Notice Board)</h1>
              <p className="text-sm text-amber-100">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା (ଭଦ୍ରକ)</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={playNoticeChime} className="gap-2 bg-white text-amber-900 shadow hover:bg-amber-50">
            <Volume2 className="h-4 w-4" /> <span>ସାଉଣ୍ଡ୍ ଚେକ୍ କରନ୍ତୁ</span>
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="ନୋଟିସ୍ ଖୋଜନ୍ତୁ (Search notices)..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "ସମସ୍ତ (All)"],
              ["pinned", "ଜରୁରୀ (Pinned)"],
              ["exam", "ପରୀକ୍ଷା (Exams)"],
              ["holiday", "ଛୁଟି (Holidays)"],
            ] as const
          ).map(([k, lbl]) => (
            <Button key={k} size="sm" variant={activeTab === k ? "default" : "outline"} onClick={() => setActiveTab(k)}>
              {lbl}
            </Button>
          ))}
        </div>
      </div>

      {/* Notices Grid */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">କୌଣସି ନୋଟିସ୍ ମିଳିଲା ନାହିଁ (No notices found).</Card>
        ) : (
          filtered.map((n) => (
            <Card key={n.id} onClick={() => setSelected(n)} className={`cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md ${n.is_pinned ? "border-2 border-amber-500 bg-amber-50/40 dark:bg-amber-950/20" : ""}`}>
              <CardContent className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {n.is_pinned && <Badge className="bg-amber-600 text-white"><Pin className="mr-1 h-3 w-3" /> ଜରୁରୀ (Urgent)</Badge>}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-3 w-3" /> {new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">{n.title_or || n.title_en}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{n.body}</p>
                </div>
                <Button variant="ghost" size="sm" className="gap-1 text-amber-700 self-end sm:self-center">
                  <span>ପଢ଼ନ୍ତୁ</span> <ChevronRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{selected?.title_or || selected?.title_en}</DialogTitle>
            <DialogDescription className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" /> ପ୍ରକାଶିତ: {selected?.created_at ? new Date(selected.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="my-3 max-h-[60vh] overflow-y-auto whitespace-pre-line rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">
            {selected?.body}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>ପ୍ରିଣ୍ଟ କରନ୍ତୁ</Button>
            <Button size="sm" onClick={() => setSelected(null)}>ବନ୍ଦ କରନ୍ତୁ</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
