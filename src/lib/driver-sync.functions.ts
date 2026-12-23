import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const listAvailableStudentsForDriver = createServerFn({ method: "GET" })
  .handler(async () => {
    const { data: assigned } = await supabaseAdmin.from("driver_students").select("student_id");
    const taken = new Set((assigned ?? []).map((r) => String(r.student_id)));
    const { data: students, error } = await supabaseAdmin
      .from("students")
      .select("id, name, class_name, roll_no")
      .order("class_name", { ascending: true });
    if (error) throw new Error(error.message);
    return (students ?? []).filter((s) => !taken.has(String(s.id)));
  });

export const assignStudentToBus = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      driverId: z.string().min(1),
      busNumber: z.string().min(1),
      studentId: z.string().uuid(),
      stopName: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("driver_students").insert({
      driver_id: data.driverId,
      bus_number: data.busNumber,
      student_id: data.studentId,
      stop_name: data.stopName?.trim() || null,
    });
    if (error) {
      if (error.code === "23505") {
        throw new Error("ଏହି ଛାତ୍ର ପୂର୍ବରୁ ଅନ୍ୟ ଏକ ବସ୍‌ରେ ଆସାଇନ୍ ହୋଇସାରିଛନ୍ତି।");
      }
      throw new Error(error.message);
    }
    return { ok: true };
  });

export const removeStudentFromBus = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ studentId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("driver_students").delete().eq("student_id", data.studentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
