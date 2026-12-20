
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Calendar, CheckCircle2, XCircle, Clock, Save, ShieldAlert, BarChart3, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDailyAttendance, saveDailyAttendance } from "@/lib/attendance.functions";

export function DailyAttendance({ token, assignedClasses }: { token: string; assignedClasses: string[] }) {
  const qc = useQueryClient();
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [selectedClass, setSelectedClass] = useState(assignedClasses[0] ?? "");
  const [statuses, setStatuses] = useState<Record<string, "P" | "A" | "L">>({});
  const [saving, setSaving] = useState(false);

  const queryKey = ["daily-attendance", token, selectedClass, date];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => getDailyAttendance({ data: { token, className: selectedClass, date } }),
    enabled: !!selectedClass,
  });

  // Auto-sync existing saved attendance into local state
  useEffect(() => {
    if (data?.students) {
      const init: Record<string, "P" | "A" | "L"> = {};
      data.students.forEach((s) => {
        init[s.id] = s.today_status ?? "P";
      });
      setStatuses(init);
    }
  }, [data]);

  // If teacher has an assigned class teacher role, default to it
  useEffect(() => {
    if (data?.myClassTeacherOf && !selectedClass) {
      setSelectedClass(data.myClassTeacherOf);
    }
  }, [data?.myClassTeacherOf, selectedClass]);

  const markAll = (status: "P" | "A") => {
    if (!data?.students) return;
    const updated: Record<string, "P" | "A" | "L"> = {};
    data.students.forEach((s) => {
      updated[s.id] = status;
    });
    setStatuses(updated);
    toast.success(`ସମସ୍ତଙ୍କୁ ${status === "P" ? "ଉପସ୍ଥିତ (Present)" : "ଅନୁପସ୍ଥିତ (Absent)"} କରାଗଲା`);
  };

  const handleSave = async () => {
    if (!data?.students || data.students.length === 0) return;
    setSaving(true);
    try {
      const records = data.students.map((s) => ({
        studentId: s.id,
        status: statuses[s.id] ?? "P",
      }));
      await saveDailyAttendance({
        data: {
          token,
          className: selectedClass,
          date,
          records,
        },
      });
      toast.success(`${selectedClass} ଶ୍ରେଣୀର ହାଜିରା ସଫଳତାର ସହ ସେଭ୍ ହେଲା!`);
      qc.invalidateQueries({ queryKey });
    } catch (e: any) {
      toast.error(e?.message || "ହାଜିରା ସେଭ୍ ବିଫଳ");
    } finally {
      setSaving(false);
    }
  };

  const isClassTeacher = data?.isClassTeacher ?? false;
  return (
    <div className="space-y-4 text-xs">
      <Card>
        <CardHeader className="bg-primary/5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
              <Calendar className="h-4 w-4" />
              <span>ଦୈନିକ ହାଜିରା (Daily Roll Attendance)</span>
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded border bg-background px-2 py-1 text-xs"
              />
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="rounded border bg-background px-2 py-1 text-xs"
              >
                <option value="">ଶ୍ରେଣୀ ବାଛନ୍ତୁ</option>
                {assignedClasses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-3 space-y-3">
          {!isClassTeacher && selectedClass && (
            <div className="flex items-center gap-2 rounded border border-amber-300 bg-amber-50 p-2 text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>ଆପଣ {selectedClass} ର ମୁଖ୍ୟ ଶ୍ରେଣୀ ଶିକ୍ଷକ (Class Teacher) ନୁହଁନ୍ତି। କେବଳ ଶ୍ରେଣୀ ଶିକ୍ଷକ ହାଜିରା ପକାଇପାରିବେ।</span>
            </div>
          )}

          {isClassTeacher && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => markAll("P")} className="h-7 text-[11px] gap-1 text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> All Present
                </Button>
                <Button size="sm" variant="outline" onClick={() => markAll("A")} className="h-7 text-[11px] gap-1 text-destructive">
                  <XCircle className="h-3 w-3" /> All Absent
                </Button>
              </div>
              <Button size="sm" onClick={handleSave} disabled={saving} className="h-7 gap-1 font-bold text-[11px] bg-primary">
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "ସେଭ୍ ହେଉଛି..." : "ହାଜିରା ସେଭ୍ କରନ୍ତୁ"}</span>
              </Button>
            </div>
          )}

          {isLoading ? (
            <p className="text-muted-foreground py-4 text-center">ତଥ୍ୟ ଲୋଡ୍ ହେଉଛି...</p>
          ) : !data?.students || data.students.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center">ଏହି ଶ୍ରେଣୀରେ କୌଣସି ଛାତ୍ର ନାହାନ୍ତି।</p>
          ) : (
            <div className="overflow-x-auto rounded border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr className="border-b">
                    <th className="p-2">ରୋଲ୍</th>
                    <th className="p-2">ନାମ</th>
                    <th className="p-2 text-center">ଆଜିର ହାଜିରା (P / A / L)</th>
                    <th className="p-2 text-right">ମାସିକ ଉପସ୍ଥିତି (P / Total)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.students.map((s) => {
                    const st = statuses[s.id] ?? "P";
                    return (
                      <tr key={s.id} className="hover:bg-muted/20">
                        <td className="p-2 font-mono font-bold text-primary">{s.roll_no}</td>
                        <td className="p-2 font-semibold">{s.name}</td>
                        <td className="p-2 text-center">
                          {isClassTeacher ? (
                            <div className="inline-flex rounded-md border p-0.5 bg-muted/40 gap-1">
                              <button
                                type="button"
                                onClick={() => setStatuses((p) => ({ ...p, [s.id]: "P" }))}
                                className={`px-2 py-0.5 rounded font-bold text-[11px] ${st === "P" ? "bg-emerald-600 text-white" : "text-muted-foreground hover:bg-muted"}`}
                              >P</button>
                              <button
                                type="button"
                                onClick={() => setStatuses((p) => ({ ...p, [s.id]: "A" }))}
                                className={`px-2 py-0.5 rounded font-bold text-[11px] ${st === "A" ? "bg-red-600 text-white" : "text-muted-foreground hover:bg-muted"}`}
                              >A</button>
                              <button
                                type="button"
                                onClick={() => setStatuses((p) => ({ ...p, [s.id]: "L" }))}
                                className={`px-2 py-0.5 rounded font-bold text-[11px] ${st === "L" ? "bg-amber-600 text-white" : "text-muted-foreground hover:bg-muted"}`}
                              >L</button>
                            </div>
                          ) : (
                            <Badge variant={s.today_status === "P" ? "default" : s.today_status === "A" ? "destructive" : "secondary"} className="text-[10px]">
                              {s.today_status ?? "ବାକି"}
                            </Badge>
                          )}
                        </td>
                        <td className="p-2 text-right font-mono text-[11px]">
                          <span className="text-emerald-700 font-bold">{s.p_count} ଦିନ</span>
                          <span className="text-muted-foreground"> / {s.total_days || 0}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
