import { listPublishedWeeklyNotes } from "@/lib/weekly-notes.functions";
import { DriverPanel, type DriverInfo } from "@/components/portal/DriverPanel";
import { SchoolBusTracker } from "@/components/portal/SchoolBusTracker";
import { CustomButtonSection } from "@/components/CustomButtonSection";
import { Bus, GraduationCap, Wallet, FileText, UserRound, Printer } from "lucide-react";
import { createFileRoute, Link, useNavigate, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/session";
import { useLang } from "@/lib/i18n";
import { pageHead } from "@/lib/page-head";
import { myExams, myMarks, weakSubjectAnalysis } from "@/lib/student.functions";
import { updateMyPhoto } from "@/lib/auth.functions";
import { compressImage, errMsg } from "@/lib/files";
import { PaymentPanel } from "@/components/portal/PaymentPanel";
import { ExamRoom } from "@/components/portal/ExamRoom";
import { TeacherPanel } from "@/components/portal/TeacherPanel";
import { MarksheetCard } from "@/components/admin/MarksheetCard";
import { WeeklyNotesList } from "@/components/portal/WeeklyNotesList";

export const Route = createFileRoute("/portal")({
  head: () => pageHead("Student & Teacher Portal", "SSVM Sankhula student exams, school marks, fees and teacher workspace."),
  component: Portal,
});

function Portal() {
  const { me, token, meLoading, refreshMe, offline } = useSession();
  const { lang } = useLang();
  const qc = useQueryClient();
  const hydrated = useHydrated();

  const [driverSession, setDriverSession] = useState<DriverInfo | null>(() => {
    try {
      const s = localStorage.getItem("ssvm_driver");
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });

  const [tab, setTab] = useState("exams");
  const [portalMode, setPortalMode] = useState<"account" | "driver">("account");
  const [exam, setExam] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const L = (or: string, en: string) => (lang === "or" ? or : en);

  const photoFn = useServerFn(updateMyPhoto);
  const analyse = useServerFn(weakSubjectAnalysis);
  const exams = useQuery({ queryKey: ["my-exams", token], queryFn: () => myExams({ data: { token: token ?? "" } }), enabled: !!token && me?.role === "student" });
  const marks = useQuery({ queryKey: ["my-marks", token], queryFn: () => myMarks({ data: { token: token ?? "" } }), enabled: !!token && me?.role === "student" });
  
    const weeklyNotes = useQuery({
    queryKey: ["weekly-notes", token, me?.className],
    enabled: Boolean(token && me),
    queryFn: () =>
      listPublishedWeeklyNotes({
        data: {
          token: token!,
          ...(me?.className ? { className: me.className } : {}),
        },
      }),
  });
  const picked = exams.data?.find((e) => e.id === exam) ?? null;
  
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

  if (!hydrated || meLoading) return <div className="p-12 text-center" role="status">Loading portal…</div>;

  
    if (driverSession && (!me || portalMode === "driver")) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-4">
        {me && (
          <Button variant="outline" size="sm" onClick={() => setPortalMode("account")}>
            ← {L("ମୋ ଆକାଉଣ୍ଟକୁ ଫେରନ୍ତୁ", "Back to my account")}
          </Button>
        )}
        <DriverPanel
          driver={driverSession}
          onLogout={() => {
            setDriverSession(null);
            setPortalMode("account");
          }}
        />
      </div>
    );
  }


  // ଲଗ୍‌ଇନ୍ ନଥିଲେ
  if (!me || !token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <GraduationCap className="mx-auto h-16 w-16 text-primary" />
        <h1 className="my-6 text-3xl font-bold">{L("ଛାତ୍ର–ଶିକ୍ଷକ ପୋର୍ଟାଲ୍", "School portal")}</h1>
        <Button asChild><Link to="/login">{L("ଲଗ୍‌ଇନ୍ କରନ୍ତୁ", "Sign in")}</Link></Button>
      </div>
    );
  }
        </div>
        {driverSession && (
          <Button variant="outline" size="sm" onClick={() => setPortalMode("driver")}>
            <Bus className="mr-1.5 h-4 w-4" />
            {L("ଡ୍ରାଇଭର୍ ପ୍ୟାନେଲ୍", "Driver Panel")}
          </Button>
        )}
      </header>
      
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="flex min-w-0 items-center gap-4">
          {me.photo ? (
            <img src={me.photo} alt={me.name} className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <UserRound className="h-12 w-12 shrink-0 text-primary" />
          )}
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold">{me.name}</h1>
            <p className="text-muted-foreground">{me.className || me.designation} · {me.role}</p>
          </div>
        </div>
      </header>

      {/* କଷ୍ଟମ୍ ଇଭେଣ୍ଟ ବଟନ୍ ସେକ୍ସନ୍ */}
      <div className="mb-8">
        <CustomButtonSection placement="portal" />
      </div>
            {/* ଛାତ୍ର ଉପଯୋଗୀ କୁଇକ୍ ଆକ୍ସନ୍ ବଟନ୍ (Full Functional Shortcuts) */}
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/notices" className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm hover:border-primary transition">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm">ବିଜ୍ଞପ୍ତି ବୋର୍ଡ</div>
            <div className="text-xs text-muted-foreground">ସରକାରୀ ନୋଟିସ୍ ଦେଖନ୍ତୁ</div>
          </div>
        </Link>

        <Link to="/repository" className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm hover:border-primary transition">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm">ପ୍ରଶ୍ନ ଭଣ୍ଡାର</div>
            <div className="text-xs text-muted-foreground">ପୂର୍ବ ବର୍ଷ ପାଠ୍ୟକ୍ରମ ଓ ନୋଟ୍ସ</div>
          </div>
        </Link>

        <Link to="/complaints" className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm hover:border-primary transition">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm">ଅଭିଯୋଗ ବାକ୍ସ</div>
            <div className="text-xs text-muted-foreground">ଗୋପନୀୟ ଅଭିଯୋଗ ଦାଖଲ</div>
          </div>
        </Link>

        <button
          onClick={async () => {
            setBusy(true);
            try {
              const r = await analyse({ data: { token, lang } });
              setNotes(r.notes || `${me.className} ଶ୍ରେଣୀ ପାଇଁ ଏହି ସପ୍ତାହର ସ୍ୱତନ୍ତ୍ର ବିଦ୍ୟା AI ପାଠ୍ୟକ୍ରମ ସାରାଂଶ ଓ ନୋଟ୍ସ ପ୍ରସ୍ତୁତ ହୋଇଛି।`);
              setTab("marks");
              toast.success("ଏହି ସପ୍ତାହର AI ନୋଟ୍ସ ପ୍ରସ୍ତୁତ ହେଲା!");
            } catch (e) {
              toast.error(errMsg(e));
            } finally {
              setBusy(false);
            }
          }}
          className="flex items-center gap-3 rounded-xl border bg-gradient-to-r from-primary/10 to-gold/10 p-3 shadow-sm hover:border-primary transition text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Printer className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-sm">AI ସାପ୍ତାହିକ ନୋଟ୍ସ</div>
            <div className="text-xs text-muted-foreground">୧-ପୃଷ୍ଠା ସାରାଂଶ ପଢ଼ନ୍ତୁ</div>
          </div>
        </button>
      </div>


      {offline ? (
        <div>
          <h2 className="text-xl font-semibold">{L("ସଞ୍ଚିତ ପରିଚୟ", "Saved profile")}</h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            {[["Name", me.name], ["Phone", me.phone], ["Father name", me.fatherName], ["Mother name", me.motherName], ["Class", me.className], ["DOB", me.dob]].map(([label, value]) => (
              <div key={label} className="border-b py-3">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <Button asChild className="mt-6"><Link to="/repository">{L("ସଞ୍ଚିତ ପାଠ୍ୟକ୍ରମ ଓ ପ୍ରାର୍ଥନା", "Saved resources")}</Link></Button>
        </div>
      ) : me.role === "teacher" ? (
                <TeacherPanel token={token} teacherName={me.name} />
       ) : (
        <>
          <div className="no-print mb-8 flex flex-wrap gap-2">
            {[
              ["exams", L("ପରୀକ୍ଷା", "Exams"), GraduationCap],
              ["fees", L("ଫିସ୍", "Fees"), Wallet],
              ["marks", L("ମାର୍କସିଟ୍", "Marks"), FileText],
              ["bus", L("ସ୍କୁଲ୍ ବସ୍", "School Bus"), Bus],
              ["profile", L("ପରିଚୟ", "Profile"), UserRound],
            ].map(([id, label, Icon]) => {
              const I = Icon as typeof UserRound;
              return (
                <Button key={String(id)} variant={tab === id ? "default" : "outline"} onClick={() => setTab(String(id))}>
                  <I className="h-4 w-4 mr-1" /> {String(label)}
                </Button>
              );
            })}
          </div>

          {tab === "exams" && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {exams.isPending && <p>Loading exams…</p>}
                {exams.error && <p role="alert">Could not load exams. <Button onClick={() => exams.refetch()}>Retry</Button></p>}
                {exams.data?.length === 0 && <p className="py-8 text-muted-foreground">No active exams for your class.</p>}
                {exams.data?.map((e) => (
                  <ExamCard key={e.id} exam={e} when={when} onStart={() => setExam(e.id)} />
                ))}
              </div>
            </div>
          )}

          {tab === "fees" && <PaymentPanel token={token} />}
          {tab === "bus" && <SchoolBusTracker />}

          {tab === "marks" && (
            <div>
              <div className="no-print mb-6 flex gap-3">
                <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-1" /> ପ୍ରିଣ୍ଟ୍ କରନ୍ତୁ</Button>
                <Button
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const r = await analyse({ data: { token, lang } });
                      setNotes(r.notes);
                    } catch (e) {
                      toast.error(errMsg(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  AI ରିଭିଜନ୍ ନୋଟ୍ସ
                </Button>
              </div>
              <h2 className="mb-4 text-2xl font-bold">{me.name} · {me.className}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b"><th className="p-3">Exam</th><th className="p-3">Subject</th><th className="p-3">Secured / Full</th></tr>
                  </thead>
                  <tbody>
                    {marks.data?.marks.map((m) => (
                      <tr key={m.id} className="border-b"><td className="p-3">{m.exam_name}</td><td className="p-3">{m.subject}</td><td className="p-3">{m.obtained}/{m.max_marks}</td></tr>
                    ))}
                    {marks.data?.attempts.map((a, i) => (
                      <tr key={i} className="border-b"><td className="p-3">{a.exams?.title}</td><td className="p-3">{a.exams?.subject}</td><td className="p-3">{a.score}/{a.total}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!marks.isPending && !marks.data?.marks.length && !marks.data?.attempts.length && <p className="py-6 text-muted-foreground">କୌଣସି ମାର୍କସିଟ୍ ପ୍ରକାଶିତ ହୋଇନାହିଁ।</p>}
                            {((marks.data?.marks.length ?? 0) > 0 || (marks.data?.attempts.length ?? 0) > 0) && (
                <div className="mt-8">
                  <MarksheetCard
                    studentName={me.name}
                    className={me.className || ""}
                    examTitle="ସମ୍ପୂର୍ଣ୍ଣ ଫଳାଫଳ"
                    rollNo={me.rollNo || "—"}
                    rows={[
                      ...(marks.data?.marks ?? []).map((m) => ({
                        subject: m.subject,
                        full: Number(m.max_marks),
                        obtained: Number(m.obtained),
                      })),
                      ...(marks.data?.attempts ?? []).map((a) => ({
                        subject: a.exams?.subject || a.exams?.title || "ପରୀକ୍ଷା",
                        full: Number(a.total),
                        obtained: Number(a.score),
                      })),
                    ]}
                  />
                </div>
              )}

              {notes && <div className="mt-8 whitespace-pre-wrap leading-relaxed rounded-xl border bg-muted/40 p-4">{notes}</div>}
            </div>
          )}
          <div className="mt-8">
            <WeeklyNotesList notes={weeklyNotes.data ?? []} />
          </div>
          
                      
                        
          
          {tab === "profile" && (
            <div className="max-w-2xl">
              <dl className="grid gap-4 sm:grid-cols-2">
                {[["ନାମ", me.name], ["ମୋବାଇଲ୍", me.phone], ["ପିତାଙ୍କ ନାମ", me.fatherName], ["ମାତାଙ୍କ ନାମ", me.motherName], ["ଶ୍ରେଣୀ", me.className], ["ଜନ୍ମ ତାରିଖ", me.dob], ["ରୋଲ୍ ନଂ", me.rollNo]].map(([k, v]) => (
                  <div key={k} className="border-b py-3">
                    <dt className="text-sm text-muted-foreground">{k}</dt>
                    <dd className="font-semibold">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </>
      )}

      <label className="no-print mt-10 block max-w-sm text-sm font-semibold">
        {L("ପ୍ରୋଫାଇଲ୍ ଫଟୋ", "Profile photo")}
        <Input
          type="file"
          accept="image/*"
          disabled={busy || offline}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            try {
              const image = await compressImage(f);
              await photoFn({ data: { token, ...image } });
              refreshMe();
              toast.success("Photo updated");
            } catch (err) {
              toast.error(errMsg(err));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>

      {exam && (
                <ExamRoom
          token={token}
          examId={exam}
          languages={picked?.languages ?? []}
          maxViolations={picked?.max_ufm_alerts ?? 2}
          onClose={() => {
            setExam(null);
            qc.invalidateQueries({ queryKey: ["my-exams"] });
            qc.invalidateQueries({ queryKey: ["my-marks"] });
          }}
        />
       )}
    </div>
  );
}

type ExamView = Awaited<ReturnType<typeof myExams>>[number];

function ExamCard({ exam, when, onStart }: { exam: ExamView; when: (iso: string | null) => string; onStart: () => void }) {
  const rankText = exam.rank ? ` · Rank ${exam.rank.rank} of ${exam.rank.of}` : "";
  return (
    <article className="rounded-lg border bg-card p-6">
      <h2 className="text-xl font-bold">{exam.title}</h2>
      <p className="my-3 text-muted-foreground">{exam.subject} · {exam.duration_min} minutes · Camera required</p>
      {exam.window === "upcoming" && <p className="text-sm text-muted-foreground">Opens {when(exam.opens_at)}</p>}
      {exam.window === "open" && <p className="text-sm text-muted-foreground">Closes {when(exam.closes_at)}</p>}
      {exam.attempt ? (
        <p className="font-semibold text-emerald-600 dark:text-emerald-400">{exam.attempt.score}/{exam.attempt.total} · {exam.attempt.status}{rankText}</p>
      ) : exam.window === "open" ? (
        <Button onClick={onStart}>ପରୀକ୍ଷା ଆରମ୍ଭ କରନ୍ତୁ</Button>
      ) : (
        <p className="text-sm text-muted-foreground">{exam.window === "upcoming" ? "Not open yet" : "This exam has closed"}</p>
      )}
    </article>
  );
}
