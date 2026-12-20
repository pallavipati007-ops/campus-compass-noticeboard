// Vidya AI Engine: 3 Gemini keys -> 3 Groq keys -> Lovable AI (built-in) failover pool.
import { db } from "./core.server";

export type AiRequest = {
  system?: string;
  prompt: string;
  image?: { mime: string; base64: string };
  json?: boolean;
};
export type AiResult = { text: string; provider: string };

// Each Gemini key tries the main model, then the lighter one when Google is busy.
const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-flash-lite-latest"];
const GROQ_TEXT_MODEL = "openai/gpt-oss-120b";
const GROQ_VISION_MODEL = "qwen/qwen3.8-27b";
const LOVABLE_MODEL = "openai/gpt-6-astra";

function stripB64(b64: string) {
  return b64.includes(",") ? b64.split(",")[1] : b64;
}

async function loadKeys() {
  const { data } = await db().from("app_settings").select("*").eq("id", 1).maybeSingle();
  const s = (data ?? {}) as Record<string, string | null>;
  const ok = (k: string | null | undefined): k is string => !!k && k.trim().length > 10;
  return {
    gemini: [s["gemini_key_1"], s["gemini_key_2"], s["gemini_key_3"]].filter(ok),
    groq: [s["groq_key_1"], s["groq_key_2"], s["groq_key_3"]].filter(ok),
  };
}

async function callGemini(key: string, req: AiRequest) {
  let last: Error = new Error("gemini failed");
  for (const model of GEMINI_MODELS) {
    try {
      return await callGeminiModel(model, key, req);
    } catch (e) {
      last = e as Error;
      // Only a busy/unavailable model is worth trying the lighter one; a bad key fails both.
      if (!/gemini (429|500|503|404)/.test(last.message)) throw last;
    }
  }
  throw last;
}

async function callGeminiModel(model: string, key: string, req: AiRequest) {
  const parts: Record<string, unknown>[] = [{ text: req.prompt }];
  if (req.image) parts.push({ inline_data: { mime_type: req.image.mime, data: stripB64(req.image.base64) } });
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key.trim() },
      body: JSON.stringify({
        ...(req.system ? { systemInstruction: { parts: [{ text: req.system }] } } : {}),
        contents: [{ role: "user", parts }],
        generationConfig: req.json ? { responseMimeType: "application/json" } : {},
      }),
    },
  );
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const text = j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) throw new Error("gemini empty");
  return text;
}

async function callGroq(key: string, req: AiRequest) {
  const userContent = req.image
    ? [
        { type: "text", text: req.prompt },
        { type: "image_url", image_url: { url: `data:${req.image.mime};base64,${stripB64(req.image.base64)}` } },
      ]
    : req.prompt;
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key.trim()}` },
    body: JSON.stringify({
      model: req.image ? GROQ_VISION_MODEL : GROQ_TEXT_MODEL,
      messages: [
        ...(req.system ? [{ role: "system", content: req.system + (req.json ? " Respond only with valid JSON." : "") }] : []),
        { role: "user", content: userContent },
      ],
      ...(req.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`groq ${res.status}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = j.choices?.[0]?.message?.content ?? "";
  if (!text.trim()) throw new Error("groq empty");
  return text;
}

async function callLovable(req: AiRequest) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("built-in AI not configured");
  const content: Record<string, unknown>[] = [
    { type: "input_text", text: req.prompt + (req.json ? "\n\nReturn only valid JSON." : "") },
  ];
  if (req.image) content.push({ type: "input_image", image_url: `data:${req.image.mime};base64,${stripB64(req.image.base64)}` });
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: LOVABLE_MODEL,
      ...(req.system ? { instructions: req.system } : {}),
      input: [{ role: "user", content }],
      stream: true,
      store: false,
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
    }),
  });
  if (res.status === 402) throw new Error("AI_CREDITS: Built-in AI credits are used up. Add credits or set API keys.");
  if (!res.ok || !res.body) throw new Error(`lovable ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      for (const line of frame.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const ev = JSON.parse(payload) as { type?: string; delta?: string; error?: { message?: string } };
          if (ev.type === "response.output_text.delta" && ev.delta) text += ev.delta;
          if (ev.type === "error" || ev.type === "response.failed") throw new Error(ev.error?.message ?? "AI failed");
        } catch (e) {
          if (e instanceof Error && e.message !== "Unexpected end of JSON input" && !(e instanceof SyntaxError)) throw e;
        }
      }
    }
  }
  if (!text.trim()) throw new Error("lovable empty");
  return text;
}

export async function vidyaAI(req: AiRequest): Promise<AiResult> {
  const keys = await loadKeys();
  const errors: string[] = [];
  for (const [i, k] of keys.gemini.entries()) {
    try {
      return { text: await callGemini(k, req), provider: `Gemini #${i + 1}` };
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  for (const [i, k] of keys.groq.entries()) {
    try {
      return { text: await callGroq(k, req), provider: `Groq #${i + 1}` };
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  try {
    return { text: await callLovable(req), provider: "Lovable AI" };
  } catch (e) {
    errors.push((e as Error).message);
  }
  console.error("Vidya AI pool exhausted", errors);
  const credit = errors.find((m) => m.startsWith("AI_CREDITS"));
  throw new Error(credit ? credit.replace("AI_CREDITS: ", "") : "Vidya AI is busy right now. Please try again in a minute.");
}

export function extractJson<T = unknown>(text: string): T {
  let t = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = t.search(/[[{]/);
  if (start > 0) t = t.slice(start);
  const lastObj = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (lastObj >= 0) t = t.slice(0, lastObj + 1);
  return JSON.parse(t) as T;
}
