import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db, getSession, requireRole } from "./core.server";
import { vidyaAI } from "./vidya-ai.server";
import { notifyOwner } from "./push.server";

export type WeeklyNoteRow = {
  id: string;
  title: string;
  subject: string;
  class_name: string;
  week_label: string;
  content_md: string;
  status: string;
  published_at: string | null;
};

export const listPublishedWeeklyNotes = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; className?: string }) =>
    z.object({ token: z.string().min(10), className: z.string().optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const sess = await getSession(data.token);
    if (!sess) return [] as WeeklyNoteRow[];

    let q = db()
      .from("weekly_notes")
      .select("id, title, subject, class_name, week_label, content_md, status, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(20);

    if (sess.role === "student" && data.className?.trim()) {
      q = q.eq("class_name", data.className.trim());
    }

    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as WeeklyNoteRow[];
  });

export const adminGenerateWeeklyNote = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      token: z.string().min(10),
      className: z.string().min(1),
      subject: z.string().min(1),
      topic: z.string().min(2),
      weekLabel: z.string().min(2),
      publishNow: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    const ai = await vidyaAI({
      system:
        "You are Vidya AI for SSVM Sankhula (Odisha). Write concise, student-friendly weekly study notes in Odia script with bullet points and 3 quick practice questions.",
      prompt: `Class: ${data.className}\nSubject: ${data.subject}\nWeek: ${data.weekLabel}\nTopic: ${data.topic}`,
    });

    const title = `${data.subject} — ${data.topic}`;
    const status = data.publishNow ? "published" : "draft";
    const { data: row, error } = await db()
      .from("weekly_notes")
      .insert({
        title,
        subject: data.subject,
        class_name: data.className,
        week_label: data.weekLabel,
        content_md: ai.text,
        status,
        published_at: data.publishNow ? new Date().toISOString() : null,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
        if (data.publishNow) {
      const { data: sts } = await db()
        .from("students")
        .select("id")
        .eq("class_name", data.className);
      await Promise.allSettled(
        ((sts ?? []) as { id: string }[]).map((st) =>
          notifyOwner({
            role: "student",
            id: st.id,
            title: `ନୂଆ ସାପ୍ତାହିକ ନୋଟ୍ସ — ${data.subject}`,
            body: `${data.className}: ${data.topic} (${data.weekLabel})`,
            targetPath: "/portal",
          }),
        ),
      );
    }

    return row as WeeklyNoteRow;
  });
export const adminDeleteWeeklyNote = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; id: string }) =>
    z.object({ token: z.string().min(10), id: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const { error } = await db().from("weekly_notes").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
  
export const adminListWeeklyNotes = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin", "teacher"]);
    const { data: rows, error } = await db()
      .from("weekly_notes")
      .select("id, title, subject, class_name, week_label, content_md, status, published_at")
      .order("published_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (rows ?? []) as WeeklyNoteRow[];
  });

