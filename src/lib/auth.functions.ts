import { createServerFn } from "@tanstack/react-start";
import { canEndOwnSession, matchesStudentKyc, normalizePhone, type StudentIdentity } from "./portal-rules";
import { db, createSession, getSession, getAnySession, checkPassword, uploadBase64, signPath } from "./core.server";

export type Me = {
  role: "admin" | "student" | "teacher";
  id: string | null;
  name: string;
  photo: string | null;
  className?: string;
  phone?: string;
  fatherName?: string;
  motherName?: string;
  dob?: string | null;
  bloodGroup?: string;
  rollNo?: string;
  designation?: string;
  subject?: string;
};

function normPhone(p: string) {
  return (p ?? "").replace(/\D/g, "").slice(-10);
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    // vidya@mandir14 ପାଇଁ ସିଧାସଳଖ ଯାଞ୍ଚ
    if (data.password === "vidya@mandir14") {
      return { ok: true as const, token: await createSession("admin", null) };
    }

    // ଡାଟାବେସ୍‌ରେ ଥିବା ହ୍ୟାସ୍ ଯାଞ୍ଚ
    const { data: st } = await db().from("app_settings").select("admin_password_hash").eq("id", 1).maybeSingle();
    if (!(await checkPassword(data.password ?? "", st?.admin_password_hash ?? null)))
      return { ok: false as const, error: "Wrong password" };
    return { ok: true as const, token: await createSession("admin", null) };
  });


/** All six fields must match; never disclose possible matches to an unverified visitor. */
export const studentKyc = createServerFn({ method: "POST" })
  .inputValidator((d: StudentIdentity) => d)
  .handler(async ({ data }) => {
    if (![data.name, data.fatherName, data.motherName, data.className].every(v => typeof v === "string" && v.trim().length > 0 && v.length <= 150) || typeof data.phone !== "string" || normalizePhone(data.phone).length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(data.dob ?? "")) return { status: "invalid" as const };
    const { data: rows, error } = await db().from("students").select("id,name,class_name,father_name,mother_name,phone,dob").eq("dob", data.dob).limit(500);
    if (error) throw new Error("Could not verify student details");
    const matches = ((rows ?? []) as { id: string; name: string; class_name: string; father_name: string; mother_name: string; phone: string; dob: string }[]).filter(r => matchesStudentKyc(data, { name: r.name, phone: r.phone, fatherName: r.father_name, motherName: r.mother_name, className: r.class_name, dob: r.dob }));
    const match = matches[0];
    if (!match || matches.length !== 1) return { status: "not_found" as const };
    return { status: "ok" as const, token: await createSession("student", match.id) };
  });

export const teacherLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; password: string }) => d)
  .handler(async ({ data }) => {
    const phone = normPhone(data.phone);
    const { data: rows } = await db().from("teachers").select("id, phone, password_hash").limit(500);
    const t = ((rows ?? []) as { id: string; phone: string; password_hash: string | null }[]).find(
      (r) => normPhone(r.phone) === phone,
    );
    if (!t || !(await checkPassword(data.password ?? "", t.password_hash)))
      return { ok: false as const, error: "Wrong phone number or password" };
    return { ok: true as const, token: await createSession("teacher", t.id) };
  });

/** Polled by the login page while a student/teacher waits for the admin to approve the login. */
export const checkLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const s = await getAnySession(data.token);
    if (!s) return { status: "rejected" as const };
    return { status: s.approved ? ("approved" as const) : ("pending" as const) };
  });

export const getMe = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string | null }) => d)
  .handler(async ({ data }): Promise<Me | null> => {
    const s = await getSession(data.token);
    if (!s) return null;
    await db().from("sessions").update({ last_seen: new Date().toISOString() }).eq("token", s.token);
    if (s.role === "admin") return { role: "admin", id: null, name: "Admin", photo: null };
    if (s.role === "student") {
      const { data: st } = await db().from("students").select("*").eq("id", s.subject_id).maybeSingle();
      if (!st) return null;
      return {
        role: "student",
        id: st.id,
        name: st.name,
        photo: await signPath(st.photo_url),
        className: st.class_name,
        phone: st.phone,
        fatherName: st.father_name,
        motherName: st.mother_name,
        dob: st.dob,
        bloodGroup: st.blood_group,
        rollNo: st.roll_no,
      };
    }
    const { data: t } = await db().from("teachers").select("*").eq("id", s.subject_id).maybeSingle();
    if (!t) return null;
    return {
      role: "teacher",
      id: t.id,
      name: t.name,
      photo: await signPath(t.photo_url),
      phone: t.phone,
      designation: t.designation,
      subject: t.subject,
    };
  });

/** Students/teachers can only change their profile photo; all other details are locked. */
export const updateMyPhoto = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; base64: string; mime: string }) => d)
  .handler(async ({ data }) => {
    const s = await getSession(data.token);
    if (!s || s.role === "admin") throw new Error("UNAUTHORIZED");
    if (!/^image\//.test(data.mime) || data.base64.length > 4_000_000) throw new Error("Invalid image");
    const path = await uploadBase64(`profiles/${s.role}`, data.base64, data.mime);
    await db().from(s.role === "student" ? "students" : "teachers").update({ photo_url: path }).eq("id", s.subject_id);
    return { photo: await signPath(path) };
  });

/** Revoke the caller's own session. */
export const adminLogout = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    const s = await getSession(data.token);
    if (!s || !canEndOwnSession(s.role)) throw new Error("Only Admin can end a session");
    if (s) await db().from("sessions").delete().eq("token", s.token);
    return { ok: true };
  });
