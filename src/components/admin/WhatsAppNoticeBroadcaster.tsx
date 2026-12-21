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
