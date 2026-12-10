export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB (نفس حد المخزن في Supabase)

// بيصغّر صور الموبايل (غالبًا 3-10MB) لـ JPEG أصغر قبل الرفع
export async function prepareImage(
  file: File,
  maxSide = 1600,
  quality = 0.82
): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("الملف لازم يكون صورة");

  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();

    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/jpeg", quality)
    );
    if (!blob) throw new Error("toBlob");
    return blob;
  } catch {
    // لو المتصفح مقدرش يصغّر: نرفع الأصلي بشرط يكون نوع مسموح وحجمه مناسب
    const okType = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (okType && file.size <= MAX_UPLOAD_BYTES) return file;
    throw new Error("مقدرناش نجهّز الصورة، جرّب صورة تانية أصغر");
  }
}
