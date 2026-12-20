
import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Trash2, User, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { playNotificationSound } from "@/lib/sound";

interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: "admin" | "teacher";
  text: string;
  time: string;
}

const STORAGE_KEY = "ssvm_staff_group_messages";

export function StaffChat({
  userName = "ଆଚାର୍ଯ୍ୟ / ଆଚାର୍ଯ୍ୟା",
  role = "teacher",
}: {
  userName?: string;
  role?: "admin" | "teacher";
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: "m1",
        senderName: "ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ (Admin)",
        senderRole: "admin",
        text: "ସମସ୍ତ ଶିକ୍ଷକ–ଶିକ୍ଷୟିତ୍ରୀଙ୍କୁ ସ୍ୱାଗତ। ଏଠାରେ ଆମେ ସ୍କୁଲ୍ ପରୀକ୍ଷା ଓ ଶିକ୍ଷା ସମ୍ବନ୍ଧୀୟ ଆଲୋଚନା କରିପାରିବା।",
        time: "ସକାଳ ୦୮:୩୦",
      },
    ];
  });

  const [inputText, setInputText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputText.trim();
    if (!clean) return;

    const newMsg: ChatMessage = {
      id: "msg_" + Date.now(),
      senderName: userName,
      senderRole: role,
      text: clean,
      time: new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit" }),
    };

    // ସର୍ବାଧିକ ୪୦ଟି ମେସେଜ୍ ରଖିବ (ଅତିରିକ୍ତ ଡାଟା କଟିଯିବ, Storage Safe)
    const updated = [...messages.slice(-39), newMsg];
    setMessages(updated);
    setInputText("");

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    playNotificationSound();
    toast.success("ମେସେଜ୍ ପଠାଗଲା!");
  };

  const handleClear = () => {
    if (confirm("ଆପଣ ସମସ୍ତ ପୁରୁଣା ଚାଟ୍ ଡିଲିଟ୍ କରି ଷ୍ଟୋରେଜ୍ ସଫା କରିବାକୁ ଚାହୁଁଛନ୍ତି କି?")) {
      setMessages([]);
      localStorage.removeItem(STORAGE_KEY);
      toast.info("ଚାଟ୍ ଇତିହାସ ସଫା ହେଲା ଏବଂ ଷ୍ଟୋରେଜ୍ ଖାଲି ହେଲା।");
    }
  };
  return (
    <Card className="border-2 border-primary/20 shadow-lg">
      <CardHeader className="bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-blue-600/10 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow-md">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">ଶିକ୍ଷକ ଗ୍ରୁପ୍ ଆଲୋଚନା (Staff Discussion Room)</CardTitle>
              <p className="text-xs text-muted-foreground">ଆଡମିନ୍ ଓ ଶିକ୍ଷକମାନଙ୍କ ଆଭ୍ୟନ୍ତରୀଣ ବାର୍ତ୍ତାଳାପ · Zero Storage Safe</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleClear} className="text-xs text-destructive hover:bg-destructive/10 gap-1.5">
            <Trash2 className="h-3.5 w-3.5" /> ଚାଟ୍ ସଫା କରନ୍ତୁ
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Messages List */}
        <div className="h-80 overflow-y-auto space-y-3 rounded-2xl border bg-muted/20 p-4">
          {messages.length === 0 ? (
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

        {/* Input Bar */}
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            placeholder="ଏଠାରେ ଆପଣଙ୍କ ବାର୍ତ୍ତା ଲେଖନ୍ତୁ..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={!inputText.trim()} className="gap-2 font-bold">
            <Send className="h-4 w-4" /> ପଠାନ୍ତୁ
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
