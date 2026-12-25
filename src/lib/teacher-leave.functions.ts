import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db, requireRole } from "./core.server";
import { notifyOwner } from "./push.server";

const LEAVE_KEY = "teacher_leaves_json";
const MAX_LEAVES = 50;

export type LeaveItem = {
  id: string;
  teacherId: string;
  teacherName: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  createdAt: string;
};

async function readLeaves(): Promise<LeaveItem[]> {
  const { data } = await db()
    .from("site_content")
    .select("value")
    .eq("key", LEAVE_KEY)
    .maybeSingle();
  try {
    const parsed = JSON.parse(data?.value || "[]");
    return Array.isArray(parsed) ? (parsed as LeaveItem[]) : [];
  } catch {
    return [];
  }
}

async function writeLeaves(items: LeaveItem[]) {
  const trimmed = items.slice(0, MAX_LEAVES);
  const { error } = await db()
    .from("site_content")
    .upsert({ key: LEAVE_KEY, value: JSON.stringify(trimmed) }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

export const getTeacherLeaves = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const sess = await requireRole(data.token, ["teacher", "admin"]);
    const all = await readLeaves();
    if (sess.role === "admin") return all;
    return all.filter((l) => l.teacherId === sess.subject_id);
  });

export const applyTeacherLeave = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      token: z.string().min(10),
      fromDate: z.string().min(8),
      toDate: z.string().min(8),
      reason: z.string().trim().min(3).max(400),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const sess = await requireRole(data.token, ["teacher"]);
    if (!sess.subject_id) throw new Error("ଶିକ୍ଷକ ପ୍ରୋଫାଇଲ୍ ମିଳିଲା ନାହିଁ।");
    const { data: t } = await db()
      .from("teachers")
      .select("name")
      .eq("id", sess.subject_id)
      .maybeSingle();

    const item: LeaveItem = {
      id: `LV-${Date.now()}`,
      teacherId: sess.subject_id,
      teacherName: t?.name || "ଶିକ୍ଷକ / ଶିକ୍ଷୟିତ୍ରୀ",
      fromDate: data.fromDate,
      toDate: data.toDate,
      reason: data.reason,
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    const all = await readLeaves();
    await writeLeaves([item, ...all]);
    return item;
  });

export const adminUpdateLeaveStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      token: z.string().min(10),
      id: z.string().min(3),
      status: z.enum(["Approved", "Rejected"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const all = await readLeaves();
    const target = all.find((l) => l.id === data.id);
    if (!target) throw new Error("ଛୁଟି ଆବେଦନ ମିଳିଲା ନାହିଁ।");
    const updated = all.map((l) => (l.id === data.id ? { ...l, status: data.status } : l));
    await writeLeaves(updated);
    await notifyOwner({
      role: "teacher",
      id: target.teacherId,
      title: `ଛୁଟି ଆବେଦନ — ${data.status === "Approved" ? "ମଞ୍ଜୁର" : "ନାମଞ୍ଜୁର"}`,
      body: `${target.fromDate} ରୁ ${target.toDate} ପର୍ଯ୍ୟନ୍ତ ଆପଣଙ୍କ ଛୁଟି ଆବେଦନ ${data.status === "Approved" ? "ମଞ୍ଜୁର ହେଲା" : "ନାମଞ୍ଜୁର ହେଲା"}।`,
      targetPath: "/portal",
    });
    return { ok: true };
  });
