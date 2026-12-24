import { db } from "./core.server";

function b64urlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (input.length % 4)) % 4);
  const b64 = (input + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function bytesToB64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function encodeJsonB64url(obj: Record<string, unknown>): string {
  return bytesToB64url(new TextEncoder().encode(JSON.stringify(obj)));
}

async function signVapidJwt(endpoint: string, publicKey: string, privateKey: string, subject: string) {
  const aud = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const header = encodeJsonB64url({ typ: "JWT", alg: "ES256" });
  const payload = encodeJsonB64url({ aud, exp, sub: subject });
  const signingInput = `${header}.${payload}`;

  const pubBytes = b64urlToBytes(publicKey);
  if (pubBytes.length !== 65 || pubBytes[0] !== 4) {
    throw new Error("Invalid VAPID_PUBLIC_KEY format");
  }
  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: bytesToB64url(pubBytes.slice(1, 33)),
    y: bytesToB64url(pubBytes.slice(33, 65)),
    d: privateKey,
    ext: true,
  };
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(signingInput),
  );
  return `${signingInput}.${bytesToB64url(new Uint8Array(sig))}`;
}

export function isPushConfigured() {
  return Boolean(process.env["VAPID_PUBLIC_KEY"] && process.env["VAPID_PRIVATE_KEY"]);
}

export async function sendPushPing(endpoint: string): Promise<"sent" | "gone" | "skipped" | "failed"> {
  const publicKey = process.env["VAPID_PUBLIC_KEY"]?.trim();
  const privateKey = process.env["VAPID_PRIVATE_KEY"]?.trim();
  const subject = process.env["VAPID_SUBJECT"]?.trim() || "mailto:pramodkumarpati594@gmail.com";
  if (!publicKey || !privateKey) return "skipped";

  try {
    const jwt = await signVapidJwt(endpoint, publicKey, privateKey, subject);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        TTL: "86400",
        Authorization: `vapid t=${jwt}, k=${publicKey}`,
      },
    });
    if (res.status === 404 || res.status === 410) return "gone";
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function sendPushToOwner(ownerRole: "student" | "teacher" | "admin", ownerId: string) {
  if (!isPushConfigured()) return { sent: 0, skipped: true };
  const { data: subs } = await db()
    .from("push_subscriptions")
    .select("id, endpoint")
    .eq("owner_role", ownerRole)
    .eq("owner_id", ownerId);

  let sent = 0;
  for (const s of (subs ?? []) as { id: string; endpoint: string }[]) {
    const status = await sendPushPing(s.endpoint);
    if (status === "sent") sent++;
    if (status === "gone") await db().from("push_subscriptions").delete().eq("id", s.id);
  }
  return { sent, skipped: false };
}

export async function notifyOwner(opts: {
  role: "student" | "teacher";
  id: string;
  title: string;
  body: string;
  targetPath?: string;
}) {
  await db().from("user_notifications").insert({
    student_id: opts.role === "student" ? opts.id : null,
    teacher_id: opts.role === "teacher" ? opts.id : null,
    title: opts.title.slice(0, 140),
    body: opts.body.slice(0, 500),
    target_path: opts.targetPath ?? "/portal",
  });
  return sendPushToOwner(opts.role, opts.id);
}
