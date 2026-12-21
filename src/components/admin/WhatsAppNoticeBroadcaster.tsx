import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Send, Share2, Users, FileText, CheckCircle2, Pin, Trash2, Volume2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { adminList, adminSave, adminDelete } from "@/lib/admin.functions";
import { playNotificationChime } from "@/lib/sound";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";

interface NoticeRecord {
  id: string;
  title_or?: string;
  title_en?: string;
  body?: string;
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
  const [attachmentBase64, setAttachmentBase64] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [lastWaLink, setLastWaLink] = useState<string | null>(null);

  const noticesQ = useQuery({
    queryKey: ["adm", "notices"],
    queryFn: () => adminList({ data: { token: t, table: "notices" } }),
  });

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("ଫାଇଲ୍ ସାଇଜ୍ ୫ MB ରୁ କମ୍ ହେବା ଦରକାର।");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachmentBase64(reader.result as string);
      setAttachmentName(file.name);
      toast.success(`ଫାଇଲ୍ ସଂଲଗ୍ନ ହେଲା: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      toast.error("ଦୟାକରି ନୋଟିସ୍ ଶୀର୍ଷକ ଓ ବିବରଣୀ ଲେଖନ୍ତୁ।");
      return;
    }
    if (audienceType === "classes" && selectedClasses.length === 0) {
      toast.error("ଅତି କମରେ ଗୋଟିଏ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।");
      return;
    }

    setSending(true);
    try {
      const audienceLabel =
        audienceType === "all"
          ? "ସମସ୍ତ ଛାତ୍ରଛାତ୍ରୀ ଓ ଅଭିଭାବକ"
          : audienceType === "teacher"
            ? "ସମସ୍ତ ଗୁରୁଜୀ / ଗୁରୁମା"
            : audienceType === "driver"
              ? "ସମସ୍ତ ସ୍କୁଲ୍ ବସ୍ ଚାଳକ"
              : `ଶ୍ରେଣୀ: ${selectedClasses.join(", ")}`;

      const noticeTitle =
        audienceType === "classes"
          ? `[${selectedClasses.join(", ")}] ${title.trim()}`
          : title.trim();

      // ୧. Notice Board ରେ ସେଭ୍ କରନ୍ତୁ
      await adminSave({
        data: {
          token: t,
          table: "notices",
          row: {
            title_or: noticeTitle,
            title_en: noticeTitle,
            body: `${body.trim()}\n\n👥 ଉଦ୍ଦିଷ୍ଟ: ${audienceLabel}`,
            is_pinned: isPinned,
            created_at: new Date().toISOString(),
          },
        },
      });

      // ୨. PWA ନୋଟିଫିକେସନ୍ (audience check constraint ଅନୁସାରେ ସଠିକ୍ ଭାବେ ସେଭ୍ କରନ୍ତୁ)
      const notifAudience =
        audienceType === "teacher" || audienceType === "driver"
          ? "teachers"
          : audienceType === "classes"
            ? "students"
            : "all";

      await adminSave({
        data: {
          token: t,
          table: "notifications",
          row: {
            title: noticeTitle,
            body: body.trim(),
            audience: notifAudience,
          },
        },
      });

      // ସାଉଣ୍ଡ୍ ଓ ଡିଭାଇସ୍ ନୋଟିଫିକେସନ୍
      playNotificationChime();
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`SSVM Sankhula: ${title.trim()}`, {
          body: body.trim(),
          icon: "/favicon.ico",
        });
      }

      // WhatsApp ଲିଙ୍କ୍ ପ୍ରସ୍ତୁତ
      const waText = `📢 *ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା (ଭଦ୍ରକ)*\n\n📌 *ବିଜ୍ଞପ୍ତି:* ${noticeTitle}\n👥 *କାହା ପାଇଁ:* ${audienceLabel}\n\n📝 *ବିବରଣୀ:*\n${body.trim()}\n\n🌐 *ସମ୍ପୂର୍ଣ୍ଣ ଦେଖନ୍ତୁ:* https://campus-compass-noticeboard.lovable.app/notices`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`;
      setLastWaLink(waUrl);

      toast.success("ନୋଟିସ୍ ସଫଳତାର ସହ ପଠାଗଲା ଏବଂ ପୋଷ୍ଟ୍ ହେଲା!");
      setTitle("");
      setBody("");
      setSelectedClasses([]);
      setAttachmentBase64(null);
      setAttachmentName(null);

      qc.invalidateQueries({ queryKey: ["adm", "notices"] });
      qc.invalidateQueries({ queryKey: ["notices"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch (e: any) {
      toast.error(e?.message || "ନୋଟିସ୍ ପଠାଇବାରେ ତ୍ରୁଟି ହେଲା।");
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b bg-gradient-to-r from-emerald-500/10 via-primary/5 to-teal-500/10 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="h-5 w-5 text-emerald-600 animate-bounce" />
            ନୋଟିସ୍ ଓ WhatsApp ପ୍ରସାରଣ (Unified Notification Desk)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            ଗୋଟିଏ କ୍ଲିକ୍‌ରେ ନୋଟିସ୍ ବୋର୍ଡ଼, ମୋବାଇଲ୍ PWA ନୋଟିଫିକେସନ୍ ଏବଂ WhatsApp କୁ ପଠାନ୍ତୁ।
          </p>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div>
            <label className="text-xs font-semibold">କାହା ପାଇଁ ପଠାଇବେ (Target Audience)</label>
            <select
              className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={audienceType}
              onChange={(e: any) => setAudienceType(e.target.value)}
            >
              <option value="all">ସମସ୍ତେ (All Students, Parents & Staff)</option>
              <option value="classes">ନିର୍ଦ୍ଦିଷ୍ଟ ଶ୍ରେଣୀ (Specific Class)</option>
              <option value="teacher">କେବଳ ଶିକ୍ଷକ / ଗୁରୁଜୀ-ଗୁରୁମା (Teachers Only)</option>
              <option value="driver">କେବଳ ସ୍କୁଲ୍ ବସ୍ ଚାଳକ (Bus Drivers Only)</option>
            </select>
          </div>

          {audienceType === "classes" && (
            <div className="rounded-lg border bg-muted/40 p-3">
              <label className="mb-2 block text-xs font-semibold text-primary">
                ଶ୍ରେଣୀ ବାଛନ୍ତୁ (ଏକାଧିକ ଶ୍ରେଣୀ ଚୟନ କରିପାରିବେ):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SCHOOL_CLASSES.map((cls) => {
                  const active = selectedClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "border bg-background text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {cls} {active && "✓"}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold">ବିଜ୍ଞପ୍ତି ଶୀର୍ଷକ (Notice Title) *</label>
            <Input
              placeholder="ଯଥା: ସାପ୍ତାହିକ ପରୀକ୍ଷା / ଛୁଟି ସୂଚନା..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold">ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ (Notice Body) *</label>
            <Textarea
              placeholder="ବିସ୍ତୃତ ବିବରଣୀ ଲେଖନ୍ତୁ..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1"
              rows={4}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-primary text-primary"
              />
              <Pin className="h-3.5 w-3.5 text-amber-600" /> ମୁଖ୍ୟ ନୋଟିସ୍ ଭାବେ Pin କରନ୍ତୁ
            </label>

            <div className="flex gap-2">
              {lastWaLink && (
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 border-emerald-500 text-emerald-600 hover:bg-emerald-50"
                  onClick={() => window.open(lastWaLink, "_blank")}
                >
                  <Share2 className="h-4 w-4" /> WhatsApp ରେ ସେୟାର୍
                </Button>
              )}
              <Button onClick={handleSend} disabled={sending} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Send className="h-4 w-4" /> {sending ? "ପଠାଯାଉଛି..." : "ପ୍ରସାରଣ କରନ୍ତୁ (Broadcast)"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
