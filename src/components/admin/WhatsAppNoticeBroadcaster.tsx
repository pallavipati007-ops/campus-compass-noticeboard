import { useState } from "react";
import { Send, FileText, Bell, Trash2, Pin, Share2, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminList, adminSave, adminDelete } from "@/lib/admin.functions";
import { playNotificationSound } from "@/lib/sound";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";

interface NoticeRecord {
  id: string;
  title_or?: string;
  title_en?: string;
  body: string;
  is_pinned?: boolean;
  created_at?: string;
}

export function WhatsAppNoticeBroadcaster({ t }: { t: string }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audienceType, setAudienceType] = useState<"all" | "classes" | "teacher" | "driver">("all");
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [isPinned, setIsPinned] = useState(false);
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfBase64, setPdfBase64] = useState("");
  const [sending, setSending] = useState(false);
  const [lastWaLink, setLastWaLink] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["adm", "notices"],
    queryFn: () => adminList({ data: { token: t, table: "notices" } }),
  });

  const list = ((q.data ?? []) as unknown as NoticeRecord[]);

  const toggleClass = (c: string) => {
    setSelectedClasses((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("ଫାଇଲ୍ ଆକାର ୫ MB ରୁ କମ୍ ହେବା ଆବଶ୍ୟକ।");
      return;
    }

    setPdfFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPdfBase64(reader.result as string);
      toast.success(`ଫାଇଲ୍ ଯୋଡ଼ାଗଲା: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error("ଶୀର୍ଷକ ଓ ବିବରଣୀ ଲେଖନ୍ତୁ।");
      return;
    }

    if (audienceType === "classes" && selectedClasses.length === 0) {
      toast.error("ଅତିକମରେ ଗୋଟିଏ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।");
      return;
    }

    setSending(true);
    try {
      const audienceLabel =
        audienceType === "all"
          ? "ସମସ୍ତ ଶ୍ରେଣୀ (ଅରୁଣ ରୁ ଦଶମ)"
          : audienceType === "teacher"
            ? "ସମସ୍ତ ଆଚାର୍ଯ୍ୟ / ଶିକ୍ଷକ"
            : audienceType === "driver"
              ? "ସମସ୍ତ ଡ୍ରାଇଭର୍ / ଷ୍ଟାଫ୍"
              : `ଶ୍ରେଣୀ: ${selectedClasses.join(", ")}`;

      const formattedBody =
        audienceType === "classes"
          ? `[ଶ୍ରେଣୀ: ${selectedClasses.join(", ")}]\n${body.trim()}`
          : body.trim();

      // ୧. notices ଟେବୁଲ୍‌ରେ ସେଭ୍ (ୱେବସାଇଟ୍ ନୋଟିସ୍ ବୋର୍ଡ ପାଇଁ)
      await adminSave({
        data: {
          token: t,
          table: "notices",
          row: {
            title_or: title.trim(),
            title_en: title.trim(),
            body: formattedBody,
            is_pinned: isPinned,
            created_at: new Date().toISOString(),
          },
        },
      });

      // ୨. notifications ଟେବୁଲ୍‌ରେ ସେଭ୍ (ଫୋନ୍ ପୁଶ୍ ନୋଟିଫିକେସନ୍ ପାଇଁ)
      await adminSave({
        data: {
          token: t,
          table: "notifications",
          row: {
            title: title.trim(),
            body: formattedBody,
            audience: audienceType === "classes" ? selectedClasses.join(",") : audienceType,
            created_at: new Date().toISOString(),
          },
        },
      });

      // ୩. ଶୂନ୍ୟ-ଷ୍ଟୋରେଜ୍ ଘଣ୍ଟି ଧ୍ୱନି
      playNotificationSound();

      // ୪. ଫୋନ୍ ହୋମ୍ ସ୍କ୍ରିନ୍ PWA Notification
      if ("Notification" in window) {
        if (Notification.permission === "granted") {
          new Notification(`📢 SSVM ସୂଚନା: ${title.trim()}`, {
            body: body.trim().slice(0, 120),
            icon: "/favicon.ico",
          });
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission().then((p) => {
            if (p === "granted") {
              new Notification(`📢 SSVM ସୂଚନା: ${title.trim()}`, {
                body: body.trim().slice(0, 120),
                icon: "/favicon.ico",
              });
            }
          });
        }
      }

      // ୫. WhatsApp ରେ ୧-କ୍ଲିକ୍ ସେୟାର୍ ଲିଙ୍କ୍ ପ୍ରସ୍ତୁତ
      const waText = `📢 *ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା (ଭଦ୍ରକ)*\n\n📌 *ବିଜ୍ଞପ୍ତି:* ${title.trim()}\n👥 *କାହା ପାଇଁ:* ${audienceLabel}\n\n📝 *ବିବରଣୀ:*\n${body.trim()}\n\n🌐 *ସମ୍ପୂର୍ଣ୍ଣ ବିଜ୍ଞପ୍ତି ଦେଖନ୍ତୁ:* https://campus-compass-noticeboard.lovable.app/notices`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`;
      setLastWaLink(waUrl);

      toast.success("ବିଜ୍ଞପ୍ତି ସଫଳତାର ସହ ପ୍ରସାରିତ ହେଲା!");
      setTitle("");
      setBody("");
      setSelectedClasses([]);
      setIsPinned(false);
      setPdfFileName("");
      setPdfBase64("");

      qc.invalidateQueries({ queryKey: ["adm", "notices"] });
      qc.invalidateQueries({ queryKey: ["notices"] });
    } catch (err: any) {
      toast.error(err?.message || "ନୋଟିସ୍ ପଠାଇବାରେ ତ୍ରୁଟି ଘଟିଲା।");
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-emerald-600/30">
        <CardHeader className="bg-emerald-50 dark:bg-emerald-950/20">
          <CardTitle className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400">
            <Send className="h-5 w-5" /> ସମନ୍ୱିତ ବିଜ୍ଞପ୍ତି ଓ WhatsApp ପ୍ରସାରଣ
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="text-xs font-bold">କାହା ପାଇଁ ବିଜ୍ଞପ୍ତି (Audience Dropdown)</label>
              <select
                value={audienceType}
                onChange={(e) => setAudienceType(e.target.value as any)}
                className="mt-1 w-full rounded-md border p-2 text-sm bg-background font-medium"
              >
                <option value="all">📢 ସମସ୍ତ ଶ୍ରେଣୀ ଓ ଅଭିଭାବକ (ଅରୁଣ ରୁ ଦଶମ)</option>
                <option value="classes">🎒 ନିର୍ଦ୍ଦିଷ୍ଟ ଶ୍ରେଣୀ ବାଛନ୍ତୁ (Multi-Class Selection)</option>
                <option value="teacher">👨‍🏫 କେବଳ ଆଚାର୍ଯ୍ୟ / ଶିକ୍ଷକ</option>
                <option value="driver">🚌 କେବଳ ଡ୍ରାଇଭର୍ / ଷ୍ଟାଫ୍</option>
              </select>
            </div>

            {audienceType === "classes" && (
              <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                <label className="text-xs font-bold block">
                  ଶ୍ରେଣୀ ବାଛନ୍ତୁ (ଏକାଧିକ ଶ୍ରେଣୀ ଚୟନ କରିପାରିବେ):
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SCHOOL_CLASSES.map((c) => {
                    const active = selectedClasses.includes(c);
                    return (
                      <button
                        type="button"
                        key={c}
                        onClick={() => toggleClass(c)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                          active
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-background text-foreground border-muted hover:border-emerald-500"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {c}
                      </button>
                    );
                  })}
                </div>
                {selectedClasses.length > 0 && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    ଚୟନିତ ଶ୍ରେଣୀ: {selectedClasses.join(", ")}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="text-xs font-bold">ବିଜ୍ଞପ୍ତି ଶୀର୍ଷକ (Notice Title)</label>
              <Input
                placeholder="ଯଥା: ଆସନ୍ତାକାଲି ପୂଜା ଛୁଟି ସୂଚନା"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold">ସମ୍ପୂର୍ଣ୍ଣ ସୂଚନା / ବାର୍ତ୍ତା (Details)</label>
              <Textarea
                placeholder="ବିଜ୍ଞପ୍ତିର ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ଏଠାରେ ଲେଖନ୍ତୁ..."
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg border bg-amber-50/50 dark:bg-amber-950/20 p-3">
              <input
                type="checkbox"
                id="pinned_toggle"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded accent-amber-600"
              />
              <label htmlFor="pinned_toggle" className="text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <Pin className="h-3.5 w-3.5 text-amber-600" />
                ଏହାକୁ ଜରୁରୀ ବିଜ୍ଞପ୍ତି (Urgent / Pinned) ଭାବେ ୱେବସାଇଟ୍‌ରେ ଉପରେ ରଖନ୍ତୁ
              </label>
            </div>

            <Button
              type="submit"
              disabled={sending}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
            >
              <Send className="h-4 w-4" />
              {sending ? "ପ୍ରସାରିତ ହେଉଛି..." : "ନୋଟିସ୍ ବୋର୍ଡ ଓ ଫୋନ୍‌କୁ ପଠାନ୍ତୁ (Broadcast Now)"}
            </Button>

            {lastWaLink && (
              <a
                href={lastWaLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-md bg-green-600 hover:bg-green-700 text-white p-2.5 text-xs font-bold transition shadow"
              >
                <Share2 className="h-4 w-4" />
                WhatsApp ଗ୍ରୁପ୍‌ରେ ତୁରନ୍ତ ସେୟାର୍ କରନ୍ତୁ (Share on WhatsApp)
              </a>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" /> ସକ୍ରିୟ ବିଜ୍ଞପ୍ତି ତାଲିକା ({list.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {list.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">କୌଣସି ବିଜ୍ଞପ୍ତି ପ୍ରକାଶିତ ହୋଇନାହିଁ।</p>
            ) : (
              list.map((n) => {
                const waShare = `https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `📢 *ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା*\n\n📌 *${n.title_or || n.title_en}*\n\n📝 ${n.body}\n\n🌐 https://campus-compass-noticeboard.lovable.app/notices`,
                )}`;
                return (
                  <div key={n.id} className="rounded-lg border p-3 text-sm flex justify-between items-start gap-3">
                    <div className="space-y-1">
                      <div className="font-bold flex flex-wrap items-center gap-2">
                        {n.title_or || n.title_en}
                        {n.is_pinned && (
                          <Badge className="bg-amber-600 text-white text-[10px]">
                            <Pin className="h-2.5 w-2.5 mr-1" /> ଜରୁରୀ
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-3">{n.body}</p>
                      {n.created_at && (
                        <p className="text-[10px] text-muted-foreground">
                          ତାରିଖ: {new Date(n.created_at).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={waShare}
                        target="_blank"
                        rel="noreferrer"
                        title="WhatsApp ରେ ସେୟାର୍ କରନ୍ତୁ"
                        className="rounded p-1.5 hover:bg-emerald-50 text-emerald-600 transition"
                      >
                        <Share2 className="h-4 w-4" />
                      </a>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive h-8 w-8 p-0"
                        onClick={async () => {
                          if (confirm("ଏହି ବିଜ୍ଞପ୍ତିକୁ ଡିଲିଟ୍ କରିବେ କି?")) {
                            await adminDelete({ data: { token: t, table: "notices", id: n.id } });
                            qc.invalidateQueries({ queryKey: ["adm", "notices"] });
                            qc.invalidateQueries({ queryKey: ["notices"] });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
