// Server-only helpers: privileged database client, custom sessions, storage signing.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getCookie, setCookie, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { matchesDevice, sessionAutoApproved } from "./portal-rules";

export type Role = "admin" | "student" | "teacher";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = () => supabaseAdmin as any;

export const BUCKET = "private";

export function newToken() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

const DEVICE_COOKIE = "ssvm_device";
async function deviceHash(create = false): Promise<string | null> {
  let device = getCookie(DEVICE_COOKIE);
  if (!device && create) {
    device = newToken();
    setCookie(DEVICE_COOKIE, device, { httpOnly: true, sameSite: "lax", secure: getRequestUrl().protocol === "https:", path: "/", maxAge: 60 * 60 * 24 * 3650 });
  }
  if (!device || !/^[a-f0-9]{64}$/.test(device)) return null;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(device));
  return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
}

/** Credential-verified profiles enter immediately and remain bound to this browser. */
export async function createSession(role: Role, subjectId: string | null) {
  setResponseHeader('Cache-Control', 'private, no-store');
  const device = role === "admin" ? null : await deviceHash(true);
  if (role !== "admin") {
    const { data: existing, error } = await db().from("sessions").select("token,device_id").eq("role", role).eq("subject_id", subjectId).not("device_id", "is", null).maybeSingle();
    if (error) throw new Error("Could not check device session");
    if (existing) {
      if (existing.device_id !== device) throw new Error("DEVICE_LOCKED: Ask Admin to reset the previous phone login.");
      return existing.token as string;
    }
  }
  const token = newToken();
  const { error } = await db().from("sessions").insert({ token, role, subject_id: subjectId, device_id: device, approved: sessionAutoApproved(role) });
  if (error) throw new Error("Could not start session; ask Admin to check the device login.");
  return token;
}

type SessionRow = { token: string; role: Role; subject_id: string | null; approved: boolean; device_id: string | null };

/** Any session row, approved or still waiting. */
export async function getAnySession(token?: string | null) {
  setResponseHeader('Cache-Control', 'private, no-store');
  if (!token || typeof token !== "string" || token.length < 20) return null;
  const { data, error } = await db().from("sessions").select("*").eq("token", token).maybeSingle();
  if (error) throw new Error('Could not verify session; please try again');
  const session = (data as SessionRow | null) ?? null;
  return session && matchesDevice(session.role, session.device_id, await deviceHash()) ? session : null;
}

/** Only admin-approved sessions count as logged in. */
export async function getSession(token?: string | null) {
  const s = await getAnySession(token);
  return s && s.approved ? s : null;
}

export async function requireRole(token: string | null | undefined, roles: Role[]) {
  const s = await getSession(token);
  if (!s || !roles.includes(s.role)) throw new Error("UNAUTHORIZED");
  return s;
}

export async function checkPassword(pw: string, hash: string | null) {
  if (!hash) return false;
  const { data } = await db().rpc("check_password", { _pw: pw, _hash: hash });
  return data === true;
}

export async function hashPassword(pw: string) {
  const { data, error } = await db().rpc("hash_password", { _pw: pw });
  if (error || !data) throw new Error("Could not hash password");
  return data as string;
}

export function base64ToBytes(b64: string) {
  const clean = b64.includes(",") ? (b64.split(",")[1] ?? "") : b64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function uploadBase64(folder: string, base64: string, mime: string) {
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : mime.includes("pdf") ? "pdf" : "jpg";
  const path = `${folder}/${Date.now()}-${newToken().slice(0, 10)}.${ext}`;
  const { error } = await db().storage.from(BUCKET).upload(path, base64ToBytes(base64), {
    contentType: mime,
    upsert: false,
  });
  if (error) throw new Error("Upload failed: " + error.message);
  return path;
}

const WEEK = 60 * 60 * 24 * 7;

export async function signPath(path?: string | null) {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  const { data } = await db().storage.from(BUCKET).createSignedUrl(path, WEEK);
  return (data?.signedUrl as string) ?? null;
}

/** Adds `<field>_signed` for each listed storage field on every row. */
export async function signRows<T extends Record<string, unknown>>(rows: T[], fields: string[]) {
  const paths = new Set<string>();
  for (const r of rows) for (const f of fields) {
    const v = r[f];
    if (typeof v === "string" && v && !v.startsWith("http") && !v.startsWith("/")) paths.add(v);
  }
  const map = new Map<string, string>();
  if (paths.size) {
    const { data } = await db().storage.from(BUCKET).createSignedUrls([...paths], WEEK);
    for (const d of (data ?? []) as { path: string; signedUrl: string }[]) if (d.path) map.set(d.path, d.signedUrl);
  }
  return rows.map((r) => {
    const out: Record<string, unknown> = { ...r };
    for (const f of fields) {
      const v = r[f];
      out[f + "_signed"] = typeof v === "string" && v ? (map.get(v) ?? (v.startsWith("http") || v.startsWith("/") ? v : null)) : null;
    }
    return out as T & Record<string, string | null>;
  });
}

export function todayKolkata() {
  const now = new Date(Date.now() + 5.5 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}
