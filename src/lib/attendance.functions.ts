import { createServerFn } from "@tanstack/react-start";
import { db, requireRole } from "./core.server";
import { notifyOwner } from "./push.server";

export type AttendanceStudent = {
  id: string;
  name: string;
  roll_no: string;
  class_name: string;
  today_status: "P" | "A" | "L" | null;
  p_count: number;
  a_count: number;
  l_count: number;
  total_days: number;
};

const normClass = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();

/** Get today's attendance and monthly compact summary for a class */
export const getDailyAttendance = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; className: string; date: string }) => d)
  .handler(async ({ data }) => {
    const s = await requireRole(data.token, ["teacher", "admin"]);

    let isClassTeacher = s.role === "admin";
    let myClassTeacherOf: string | null = null;

    if (s.role === "teacher" && s.subject_id) {
      const { data: t } = await db()
        .from("teachers")
        .select("class_teacher_of")
        .eq("id", s.subject_id)
        .maybeSingle();
      myClassTeacherOf = t?.class_teacher_of ?? null;
      if (myClassTeacherOf && normClass(myClassTeacherOf) === normClass(data.className)) {
        isClassTeacher = true;
      }
    }

    // Security fix: অন্য ଶ୍ରେଣୀର ଛାତ୍ର ତାଲିକା କେବେବି ଦେଖାଯିବ ନାହିଁ
    if (!isClassTeacher) {
      return {
        isClassTeacher: false,
        myClassTeacherOf,
        students: [] as AttendanceStudent[],
      };
    }

    const { data: students, error: sErr } = await db()
      .from("students")
      .select("id, name, roll_no, class_name")
      .eq("class_name", data.className)
      .order("roll_no", { ascending: true });

    if (sErr) throw new Error("ଛାତ୍ର ତାଲିକା ଖୋଲିବାରେ ସମସ୍ୟା ହେଲା");
    if (!students || students.length === 0) {
      return { isClassTeacher, myClassTeacherOf, students: [] as AttendanceStudent[] };
    }
    const studentRows = students as { id: string; name: string; roll_no: string | null; class_name: string }[];

    const monthKey = data.date.slice(0, 7);
    const dayOfMonth = parseInt(data.date.slice(8, 10), 10);
    const dayIndex = Math.max(0, Math.min(30, dayOfMonth - 1));

    const sIds = studentRows.map((st) => st.id);
    const { data: attRows } = await db()
      .from("monthly_attendance")
      .select("student_id, days_mask")
      .eq("class_name", data.className)
      .eq("month_key", monthKey)
      .in("student_id", sIds);

    const maskMap = new Map<string, string>();
    ((attRows ?? []) as { student_id: string; days_mask: string }[]).forEach((r) => maskMap.set(r.student_id, r.days_mask));

    const result: AttendanceStudent[] = studentRows.map((st) => {
      const mask = maskMap.get(st.id) ?? "-".repeat(31);
      const ch = mask[dayIndex] ?? "-";
      const today_status = ch === "P" || ch === "A" || ch === "L" ? ch : null;

      let p = 0, a = 0, l = 0;
      for (let i = 0; i < mask.length; i++) {
        const c = mask[i];
        if (c === "P") p++;
        else if (c === "A") a++;
        else if (c === "L") l++;
      }

      return {
        id: st.id,
        name: st.name,
        roll_no: st.roll_no || "—",
        class_name: st.class_name,
        today_status,
        p_count: p,
        a_count: a,
        l_count: l,
        total_days: p + a + l,
      };
    });

    return { isClassTeacher, myClassTeacherOf, students: result };
  });

/** Save attendance using compact 31-day mask (zero database bloat) */
export const saveDailyAttendance = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      token: string;
      className: string;
      date: string;
      records: { studentId: string; status: "P" | "A" | "L" }[];
    }) => d,
  )
  .handler(async ({ data }) => {
    const s = await requireRole(data.token, ["teacher", "admin"]);

    if (s.role === "teacher") {
      if (!s.subject_id) {
        throw new Error("ଆପଣଙ୍କର ଶିକ୍ଷକ ପ୍ରୋଫାଇଲ୍ ସଠିକ୍ ଭାବେ ସଂଯୁକ୍ତ ହୋଇନାହିଁ।");
      }
      const { data: t } = await db()
        .from("teachers")
        .select("class_teacher_of")
        .eq("id", s.subject_id)
        .maybeSingle();
      if (!t?.class_teacher_of || normClass(t.class_teacher_of) !== normClass(data.className)) {
        throw new Error(`କେବଳ ${data.className} ଶ୍ରେଣୀର ମୁଖ୍ୟ ଶ୍ରେଣୀ ଶିକ୍ଷକ ଏହି ହାଜିରା ଦାଖଲ କରିପାରିବେ।`);
      }
    }

    const monthKey = data.date.slice(0, 7);
    const dayOfMonth = parseInt(data.date.slice(8, 10), 10);
    const dayIndex = Math.max(0, Math.min(30, dayOfMonth - 1));

    const sIds = data.records.map((r) => r.studentId);
    const { data: existingRows } = await db()
      .from("monthly_attendance")
      .select("student_id, days_mask")
      .eq("class_name", data.className)
      .eq("month_key", monthKey)
      .in("student_id", sIds);

    const maskMap = new Map<string, string>();
    ((existingRows ?? []) as { student_id: string; days_mask: string }[]).forEach((r) => maskMap.set(r.student_id, r.days_mask));

    const upsertPayload = data.records.map((r) => {
      let mask = maskMap.get(r.studentId) ?? "-".repeat(31);
      if (mask.length < 31) mask = mask.padEnd(31, "-");
      const newMask = mask.substring(0, dayIndex) + r.status + mask.substring(dayIndex + 1);
      return {
        student_id: r.studentId,
        class_name: data.className,
        month_key: monthKey,
        days_mask: newMask,
        updated_at: new Date().toISOString(),
      };
    });

    if (upsertPayload.length > 0) {
      const { error } = await db().from("monthly_attendance").upsert(upsertPayload, {
        onConflict: "student_id,month_key",
      });
      if (error) throw new Error("ହାଜିରା ସେଭ୍ ହୋଇପାରିଲା ନାହିଁ: " + error.message);
    }
        // ପ୍ରତ୍ୟେକ ଛାତ୍ରଙ୍କୁ ହାଜିରା ନୋଟିଫିକେସନ୍ (P / A / L) ପଠାନ୍ତୁ
    const statusLabel: Record<"P" | "A" | "L", string> = {
      P: "ଉପସ୍ଥିତ (Present)",
      A: "ଅନୁପସ୍ଥିତ (Absent)",
      L: "ଛୁଟି (Leave)",
    };
    await Promise.allSettled(
      data.records.map((r) =>
        notifyOwner({
          role: "student",
          id: r.studentId,
          title: `ଦୈନିକ ହାଜିରା — ${data.date}`,
          body: `ଆଜି (${data.date}) ${data.className} ଶ୍ରେଣୀରେ ଆପଣଙ୍କ ସ୍ଥିତି: ${statusLabel[r.status]}`,
          targetPath: "/portal",
        }),
      ),
    );


    return { savedCount: upsertPayload.length };
  });
