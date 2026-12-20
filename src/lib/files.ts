// Browser helpers for turning picked files into upload-ready base64.

export function readAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read file"));
    r.readAsDataURL(file);
  });
}

/** Shrinks big photos so uploads stay fast on mobile data. */
export async function compressImage(file: File, maxSide = 1600, quality = 0.85) {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return { base64: await readAsDataUrl(file), mime: file.type };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Not an image"));
      i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const keepPng = file.type === "image/png" && file.size < 1_500_000;
    const mime = keepPng ? "image/png" : "image/jpeg";
    return { base64: c.toDataURL(mime, quality), mime };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function errMsg(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (m === "UNAUTHORIZED") return "Your login has expired. Please log in again.";
  return m || "Something went wrong";
}
