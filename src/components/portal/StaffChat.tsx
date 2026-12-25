import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send, Trash2, User, ShieldCheck, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { playNotificationSound } from "@/lib/sound";
import { errMsg } from "@/lib/files";
import {
  getStaffChatMessages,
  sendStaffChatMessage,
  clearStaffChatMessages,
} from "@/lib/staff-chat.functions";

export function StaffChat({
  token,
  userName = "ଆଚାର୍ଯ୍ୟ / ଆଚାର୍ଯ୍ୟା",
  role = "teacher",
}: {
  token: string;
  userName?: string;
  role?: "admin" | "teacher";
}) {
  const qc = useQueryClient();
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const chat = useQuery({
    queryKey: ["staff-chat", token],
    enabled: Boolean(token),
    refetchInterval: 8000,
    queryFn: () => getStaffChatMessages({ data: { token } }),
  });

  const messages = chat.data ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputText.trim();
    if (!clean || !token) return;
    setSending(true);
    try {
      const updated = await sendStaffChatMessage({ data: { token, text: clean } });
      qc.setQueryData(["staff-chat", token], updated);
      setInputText("");
      playNotificationSound();
      toast.success("ମେସେଜ୍ ପଠାଗଲା!");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (!confirm("ଆପଣ ସମସ୍ତ ପୁରୁଣା ଚାଟ୍ ଡିଲିଟ୍ କରିବାକୁ ଚାହୁଁଛନ୍ତି କି?")) return;
    try {
      await clearStaffChatMessages({ data: { token } });
      qc.setQueryData(["staff-chat", token], []);
      toast.info("ଚାଟ୍ ଇତିହାସ ସଫା ହେଲା।");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Card className="border-2 border-primary/20 shadow-lg">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow-md">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">ଶିକ୍ଷକ ଗ୍ରୁପ୍ ଆଲୋଚନା (Staff Chat)</CardTitle>
              <p className="text-xs text-muted-foreground">
                {userName} · ଅସଲ ଡାଟାବେସ୍ ସିଙ୍କ୍ · ସର୍ବାଧିକ ୪୦ଟି ମେସେଜ୍
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => chat.refetch()} className="text-xs gap-1">
              <RefreshCw className="h-3.5 w-3.5" /> ରିଫ୍ରେସ୍
            </Button>
            {role === "admin" && (
              <Button variant="outline" size="sm" onClick={handleClear} className="text-xs text-destructive gap-1.5">
                <Trash2 className="h-3.5 w-3.5" /> ଚାଟ୍ ସଫା କରନ୍ତୁ
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-2">
        <div className="h-80 overflow-y-auto space-y-3 rounded-2xl border bg-muted/20 p-4">
          {chat.isPending ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">ଲୋଡ୍ ହେଉଛି...</div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              କୌଣସି ପୁରୁଣା ମେସେଜ୍ ନାହିଁ। ନୂଆ ଆଲୋଚନା ଆରମ୍ଭ କରନ୍ତୁ।
            </div>
          ) : (
            messages.map((m) => {
              const isAdmin = m.senderRole === "admin";
              return (
                <div key={m.id} className="rounded-xl border bg-card p-3 shadow-sm">
                  <div className="flex items-center justify-between border-b pb-1.5 mb-2">
                    <span className="flex items-center gap-1.5 font-bold text-sm">
                      {isAdmin ? <ShieldCheck className="h-4 w-4 text-amber-500" /> : <User className="h-4 w-4 text-primary" />}
                      {m.senderName}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant={isAdmin ? "default" : "secondary"} className="text-[10px] px-1.5 py-0">
                        {isAdmin ? "Admin" : "Teacher"}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{m.time}</span>
                    </div>
                  </div>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.text}</p>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            placeholder="ଏଠାରେ ଆପଣଙ୍କ ବାର୍ତ୍ତା ଲେଖନ୍ତୁ..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            maxLength={800}
            className="flex-1"
          />
          <Button type="submit" disabled={sending || !inputText.trim()} className="gap-2 font-bold">
            <Send className="h-4 w-4" /> ପଠାନ୍ତୁ
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
