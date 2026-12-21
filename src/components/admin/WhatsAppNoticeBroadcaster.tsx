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
