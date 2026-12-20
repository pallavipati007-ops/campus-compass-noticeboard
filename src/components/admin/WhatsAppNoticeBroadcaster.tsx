
import { useState } from "react";
import { Send, FileText, Bell, Trash2, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminTable, adminSave, adminDelete } from "@/lib/admin.functions";
import { playNotificationSound } from "@/lib/sound";
import { SCHOOL_CLASSES } from "@/lib/portal-rules";

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  class_name?: string | null;
  file_name?: string | null;
  file_data?: string | null;
  created_at?: string;
}

export function WhatsAppNoticeBroadcaster({ t }: { t: string }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfBase64, setPdfBase64] = useState("");
  const [sending, setSending] = useState(false);

  const q = useQuery({
    queryKey: ["adm", "notifications"],
    queryFn: () => adminTable({ data: { token: t, table: "notifications" } }),
  });

  const list = ((q.data ?? []) as unknown as NotificationRow[]);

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

    setSending(true);
    try {
      await adminSave({
        data: {
          token: t,
          table: "notifications",
          record: {
            title: title.trim(),
            body: body.trim(),
            class_name: audience === "all" ? null : audience,
            file_name: pdfFileName || null,
            file_data: pdfBase64 || null,
            created_at: new Date().toISOString(),
          },
        },
      });

      // ୧. ଘଣ୍ଟି ଶବ୍ଦ
      playNotificationSound();

      // ୨. ଫୋନ୍ ହୋମ୍ ସ୍କ୍ରିନ୍ Push Notification (Web Notification API)
      if ("Notification" in window) {
        if (Notification.permission === "granted") {
          new Notification(`📢 SSVM ସୂଚନା: ${title.trim()}`, {
            body: body.trim().slice(0, 100),
            icon: "/favicon.ico",
            badge: "/favicon.ico",
          });
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission().then((perm) => {
            if (perm === "granted") {
              new Notification(`📢 SSVM ସୂଚନା: ${title.trim()}`, {
                body: body.trim().slice(0, 100),
                icon: "/favicon.ico",
              });
            }
          });
        }
      }

      toast.success("ହୋମ୍ ସ୍କ୍ରିନ୍ ନୋଟିଫିକେସନ୍ ଓ WhatsApp ଶୈଳୀ ନୋଟିସ୍ ସଫଳତାର ସହ ପ୍ରସାରିତ ହେଲା!");
      setTitle("");
      setBody("");
      setPdfFileName("");
      setPdfBase64("");
      qc.invalidateQueries({ queryKey: ["adm", "notifications"] });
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
            <Send className="h-5 w-5" /> WhatsApp ଶୈଳୀ ତୁରନ୍ତ ବିଜ୍ଞପ୍ତି
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="text-xs font-bold">କାହା ପାଇଁ (Audience)</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="mt-1 w-full rounded-md border p-2 text-sm bg-background"
              >
                <option value="all">📢 ସମସ୍ତ ଶ୍ରେଣୀ (ଅରୁଣ ରୁ ଦଶମ)</option>
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>ଶ୍ରେଣୀ: {c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold">ବିଜ୍ଞପ୍ତି ଶୀର୍ଷକ</label>
              <Input
                placeholder="ଯଥା: ଆସନ୍ତାକାଲି ସ୍କୁଲ୍ ଛୁଟି ସୂଚନା"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold">ସମ୍ପୂର୍ଣ୍ଣ ସୂଚନା / ବାର୍ତ୍ତା</label>
              <Textarea
                placeholder="ବିଜ୍ଞପ୍ତିର ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ଏଠାରେ ଲେଖନ୍ତୁ..."
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-emerald-600" />
                ନୋଟିସ୍ PDF / ଫଟୋ ଅପଲୋଡ୍ (ଫୋନ୍ ଗ୍ୟାଲେରୀରୁ ବାଛନ୍ତୁ)
              </label>
              <Input
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileUpload}
                className="mt-1 cursor-pointer"
              />
              {pdfFileName && (
                <p className="mt-1 text-xs text-emerald-600 font-semibold">
                  ଚୟନିତ: {pdfFileName}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={sending}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
            >
              <Send className="h-4 w-4" />
              {sending ? "ପଠାଯାଉଛି..." : "ହୋମ୍ ସ୍କ୍ରିନ୍ ନୋଟିସ୍ ପ୍ରସାରଣ କରନ୍ତୁ"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" /> ପ୍ରସାରିତ ବିଜ୍ଞପ୍ତି ତାଲିକା ({list.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[460px] overflow-y-auto">
            {list.map((n) => (
              <div key={n.id} className="rounded-lg border p-3 text-sm flex justify-between items-start">
                <div>
                  <div className="font-bold flex items-center gap-2">
                    {n.title}
                    <Badge variant="outline" className="text-[10px]">
                      {n.class_name ? `ଶ୍ରେଣୀ: ${n.class_name}` : "ସମସ୍ତେ"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground whitespace-pre-line">{n.body}</p>
                  {n.file_name && (
                    <div className="mt-2 text-xs font-semibold text-emerald-600 flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" /> {n.file_name}
                    </div>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive h-7 w-7 p-0"
                  onClick={async () => {
                    if (confirm("ଡିଲିଟ୍ କରିବେ?")) {
                      await adminDelete({ data: { token: t, table: "notifications", id: n.id } });
                      qc.invalidateQueries({ queryKey: ["adm", "notifications"] });
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
