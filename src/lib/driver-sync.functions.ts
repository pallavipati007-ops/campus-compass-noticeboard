import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db, requireRole } from "./core.server";

export interface StoredDriver {
  id: string;
  name: string;
  phone: string;
  busNumber: string;
  route: string;
  pin: string;
}

export interface BusSchedule {
  morningStart: string;
  morningEnd: string;
  afternoonStart: string;
  afternoonEnd: string;
}

export interface BusLiveState {
  driverId: string;
  driverName: string;
  driverPhone: string;
  busNumber: string;
  isActive: boolean;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  lastUpdated: string | null;
}

export const DEFAULT_BUS_SCHEDULE: BusSchedule = {
  morningStart: "07:00",
  morningEnd: "09:30",
  afternoonStart: "15:30",
  afternoonEnd: "17:30",
};

const busLiveKey = (driverId: string) =>
  "bus_live_" + driverId.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 48);

function safeParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readDrivers(): Promise<StoredDriver[]> {
  const { data } = await db().from("site_content").select("value").eq("key", "school_drivers_json").maybeSingle();
  const list = safeParse<StoredDriver[]>(data?.value, []);
  return Array.isArray(list) ? list : [];
}

async function readSchedule(): Promise<BusSchedule> {
  const { data } = await db().from("site_content").select("value").eq("key", "bus_schedule_json").maybeSingle();
  const s = safeParse<Partial<BusSchedule>>(data?.value, {});
  return {
    morningStart: s.morningStart || DEFAULT_BUS_SCHEDULE.morningStart,
    morningEnd: s.morningEnd || DEFAULT_BUS_SCHEDULE.morningEnd,
    afternoonStart: s.afternoonStart || DEFAULT_BUS_SCHEDULE.afternoonStart,
    afternoonEnd: s.afternoonEnd || DEFAULT_BUS_SCHEDULE.afternoonEnd,
  };
}

const authInput = z.object({
  adminToken: z.string().optional(),
  driverPhone: z.string().optional(),
  busNumber: z.string().optional(),
  driverPin: z.string().optional(),
});

async function verifyDriverOrAdmin(input: z.infer<typeof authInput>) {
  if (input.adminToken) {
    await requireRole(input.adminToken, ["admin"]);
    return { isAdmin: true as const, driver: null };
  }
  const phone = (input.driverPhone || "").trim();
  const bus = (input.busNumber || "").trim();
  const pin = (input.driverPin || "").trim();
  if (!phone || !bus || !pin) {
    throw new Error("ଡ୍ରାଇଭର୍ ଲଗ୍‌ଇନ୍‌ ତଥ୍ୟ (ଫୋନ୍, ଗାଡ଼ି ନମ୍ବର ଓ ପିନ୍) ଆବଶ୍ୟକ।");
  }
  const drivers = await readDrivers();
  const matched = drivers.find(
    (d) => d.phone.trim() === phone && d.busNumber.trim() === bus && d.pin.trim() === pin
  );
  if (!matched) throw new Error("ଡ୍ରାଇଭର୍ ପରିଚୟ ଯାଞ୍ଚ ବିଫଳ ହେଲା। ପୁଣି ଲଗ୍‌ଇନ୍ କରନ୍ତୁ।");
  return { isAdmin: false as const, driver: matched };
}

export const listBusConfig = createServerFn({ method: "GET" }).handler(async () => {
  const [drivers, schedule, liveRes] = await Promise.all([
    readDrivers(),
    readSchedule(),
    db().from("site_content").select("key, value").like("key", "bus_live_%"),
  ]);
  const liveByDriver: Record<string, BusLiveState> = {};
  for (const row of liveRes.data ?? []) {
    const parsed = safeParse<BusLiveState | null>(row.value, null);
    if (parsed && parsed.driverId) liveByDriver[parsed.driverId] = parsed;
  }
  return {
    drivers: drivers.map(({ pin, ...pub }) => {
      void pin;
      return pub;
    }),
    schedule,
    liveByDriver,
  };
});

export const listDriverAdminConfig = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    await requireRole(data.token, ["admin"]);
    const [drivers, schedule] = await Promise.all([readDrivers(), readSchedule()]);
    return { drivers, schedule };
  });

export const updateBusLiveLocation = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authInput
      .extend({
        isActive: z.boolean(),
        latitude: z.number().nullable(),
        longitude: z.number().nullable(),
        speed: z.number().nullable(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const { driver } = await verifyDriverOrAdmin(data);
    if (!driver) throw new Error("କେବଳ ଡ୍ରାଇଭର୍ GPS ଅପଡେଟ୍ କରିପାରିବେ।");
    const state: BusLiveState = {
      driverId: driver.id,
      driverName: driver.name,
      driverPhone: driver.phone,
      busNumber: driver.busNumber,
      isActive: data.isActive,
      latitude: data.isActive ? data.latitude : null,
      longitude: data.isActive ? data.longitude : null,
      speed: data.isActive ? data.speed : null,
      lastUpdated: new Date().toLocaleTimeString("or-IN", { hour: "2-digit", minute: "2-digit" }),
    };
    const { error } = await db()
      .from("site_content")
      .upsert({ key: busLiveKey(driver.id), value: JSON.stringify(state) }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return state;
  });

export const listAvailableStudentsForDriver = createServerFn({ method: "POST" })
  .inputValidator((d) => authInput.parse(d))
  .handler(async ({ data }) => {
    await verifyDriverOrAdmin(data);
    const { data: assigned } = await db().from("driver_students").select("student_id");
    const taken = new Set(
  ((assigned ?? []) as { student_id: string }[]).map((r) => String(r.student_id)),
);
const { data: students, error } = await db()
  .from("students")
  .select("id, name, class_name, roll_no")
  .order("class_name", { ascending: true });
if (error) throw new Error(error.message);
return ((students ?? []) as { id: string; name: string; class_name: string; roll_no: string | null }[])
  .filter((s) => !taken.has(String(s.id)));
    

export const listMyBusStudents = createServerFn({ method: "POST" })
  .inputValidator((d) => authInput.extend({ driverId: z.string().optional() }).parse(d))
  .handler(async ({ data }) => {
    const auth = await verifyDriverOrAdmin(data);
    const targetDriverId = auth.isAdmin ? data.driverId || "" : auth.driver.id;
    if (!targetDriverId) return [];
    const { data: rows, error } = await db()
      .from("driver_students")
      .select("id, student_id, stop_name, bus_number, students(id, name, class_name, roll_no)")
      .eq("driver_id", targetDriverId);
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r) => {
      const s = r.students as unknown as { id: string; name: string; class_name: string; roll_no: string | null } | null;
      return {
        type BusStudentRow = {
  student_id: string;
  stop_name: string | null;
  students: unknown;
};
return ((rows ?? []) as BusStudentRow[]).map((r) => {
  const s = r.students as { id: string; name: string; class_name: string; roll_no: string | null } | null;
  return {
    studentId: r.student_id,
    name: s?.name || "—",
    className: s?.class_name || "—",
    rollNo: s?.roll_no || "",
    stopName: r.stop_name || "ସ୍କୁଲ୍ ମୁଖ୍ୟ ଫାଟକ",
  };
});
});

export const assignStudentToBus = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authInput
      .extend({
        driverId: z.string().optional(),
        studentId: z.string().uuid(),
        stopName: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const auth = await verifyDriverOrAdmin(data);
    const driverId = auth.isAdmin ? data.driverId || "" : auth.driver.id;
    const busNumber = auth.isAdmin ? data.busNumber || "" : auth.driver.busNumber;
    if (!driverId || !busNumber) throw new Error("ଡ୍ରାଇଭର୍ ଓ ବସ୍ ନମ୍ବର ମିଳିଲା ନାହିଁ।");
    const { error } = await db().from("driver_students").insert({
      driver_id: driverId,
      bus_number: busNumber,
      student_id: data.studentId,
      stop_name: data.stopName?.trim() || "ସ୍କୁଲ୍ ମୁଖ୍ୟ ଫାଟକ",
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
  .inputValidator((d) => authInput.extend({ studentId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const auth = await verifyDriverOrAdmin(data);
    let q = db().from("driver_students").delete().eq("student_id", data.studentId);
    if (!auth.isAdmin) q = q.eq("driver_id", auth.driver.id);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });
