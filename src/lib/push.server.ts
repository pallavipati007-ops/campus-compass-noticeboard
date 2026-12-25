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

function concatBytes(...arrays: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function encodeJsonB64url(obj: Record<string, unknown>): string {
  return bytesToB64url(new TextEncoder().encode(JSON.stringify(obj)));
}

async function hmacSha256(keyBytes: Uint8Array<ArrayBuffer>, data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, data);
  return new Uint8Array(sig);
}

async function hkdfSingleBlock(
  salt: Uint8Array<ArrayBuffer>,
  ikm: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  length: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const prk = await hmacSha256(salt, ikm);
  const t1 = await hmacSha256(prk, concatBytes(info, new Uint8Array([1])));
  return new Uint8Array(t1.buffer.slice(0, length));
}

// RFC 8291 (aes128gcm) Web Push payload encryption using Web Crypto only
async function encryptWebPushPayload(
  payload: { title: string; body: string; url?: string },
  p256dh: string,
  auth: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const enc = new TextEncoder();
  const plaintext = enc.encode(JSON.stringify(payload));
  const uaPublicBytes = b64urlToBytes(p256dh);
  const authSecret = b64urlToBytes(auth);
  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 4) {
    throw new Error("Invalid subscriber p256dh key");
  }

  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);

  const asKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey("raw", asKeyPair.publicKey));
  const uaPublicKey = await crypto.subtle.importKey(
    "raw",
    uaPublicBytes,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const sharedBits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: uaPublicKey },
    asKeyPair.privateKey,
    256,
  );
  const ecdhSecret = new Uint8Array(sharedBits);

  const keyInfo = concatBytes(enc.encode("WebPush: info\0"), uaPublicBytes, asPublicBytes);
  const ikm = await hkdfSingleBlock(authSecret, ecdhSecret, keyInfo, 32);

  const cek = await hkdfSingleBlock(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfSingleBlock(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);

  const contentKey = await crypto.subtle.importKey(
    "raw",
    cek,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );
  const padded = concatBytes(plaintext, new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, contentKey, padded),
  );

  const header = new Uint8Array(new ArrayBuffer(16 + 4 + 1 + asPublicBytes.length));
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = asPublicBytes.length;
  header.set(asPublicBytes, 21);

  return concatBytes(header, ciphertext);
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

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

export async function sendPushMessage(
  sub: { endpoint: string; p256dh: string; auth: string },
  payload: PushPayload,
): Promise<"sent" | "gone" | "skipped" | "failed"> {
  const publicKey = process.env["VAPID_PUBLIC_KEY"]?.trim();
  const privateKey = process.env["VAPID_PRIVATE_KEY"]?.trim();
  const subject = process.env["VAPID_SUBJECT"]?.trim() || "mailto:pramodkumarpati594@gmail.com";
  if (!publicKey || !privateKey) return "skipped";

  try {
    const jwt = await signVapidJwt(sub.endpoint, publicKey, privateKey, subject);
    const body = await encryptWebPushPayload(payload, sub.p256dh, sub.auth);
    const res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        TTL: "86400",
        "Content-Type": "application/octet-stream",
        "Content-Encoding": "aes128gcm",
        Authorization: `vapid t=${jwt}, k=${publicKey}`,
      },
      body,
    });
    if (res.status === 404 || res.status === 410) return "gone";
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function sendPushToOwner(
  ownerRole: "student" | "teacher" | "admin",
  ownerId: string,
  payload?: PushPayload,
) {
  if (!isPushConfigured()) return { sent: 0, skipped: true };
  const { data: subs } = await db()
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("owner_role", ownerRole)
    .eq("owner_id", ownerId);

  const message: PushPayload = payload ?? {
    title: "SSVM ଶଙ୍ଖୁଳା",
    body: "ନୂଆ ସୂଚନା ଆସିଛି।",
    url: "/portal",
  };

  let sent = 0;
  for (const s of (subs ?? []) as { id: string; endpoint: string; p256dh: string; auth: string }[]) {
    const status = await sendPushMessage(s, message);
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
  const title = opts.title.slice(0, 140);
  const body = opts.body.slice(0, 500);
  const targetPath = opts.targetPath ?? "/portal";

  await db().from("user_notifications").insert({
    student_id: opts.role === "student" ? opts.id : null,
    teacher_id: opts.role === "teacher" ? opts.id : null,
    title,
    body,
    target_path: targetPath,
  });

  return sendPushToOwner(opts.role, opts.id, { title, body, url: targetPath });
}
