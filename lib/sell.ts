import { supabase } from "./supabase";

export const SELL_BUCKET = "device-sales";
export const MAX_IMAGES = 6;
export const DEVICE_OTHER = "أخرى";

// الأجهزة اللي بنشتريها (عدّلها براحتك)
export const SELL_DEVICE_TYPES = [
  "غسالة",
  "ثلاجة",
  "ديب فريزر",
  "تكييف",
  "سخان غاز",
  "بوتاجاز",
  "ميكروويف",
  "غسالة أطباق",
  "شاشة / تلفزيون",
] as const;

export type AgeRange = "lt1" | "y1_3" | "y3_5" | "y5_10" | "gt10";
export const AGE_LABEL: Record<AgeRange, string> = {
  lt1: "أقل من سنة",
  y1_3: "من 1 إلى 3 سنين",
  y3_5: "من 3 إلى 5 سنين",
  y5_10: "من 5 إلى 10 سنين",
  gt10: "أكتر من 10 سنين",
};

export type DeviceCondition = "good" | "minor" | "broken";
export const CONDITION_LABEL: Record<DeviceCondition, string> = {
  good: "شغال بكفاءة",
  minor: "شغال بعيوب بسيطة",
  broken: "عطلان (مش شغال)",
};

export type SaleStatus = "new" | "contacted" | "purchased" | "rejected";
export const STATUS_LABEL: Record<SaleStatus, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  purchased: "تم الشراء",
  rejected: "مرفوض",
};

export type DeviceSale = {
  id: string;
  user_id: string | null;
  seller_name: string;
  phone: string;
  governorate: string;
  area: string;
  device_type: string;
  brand: string | null;
  model: string | null;
  age_range: AgeRange | null;
  device_condition: DeviceCondition;
  specs: string | null;
  asking_price: number | null;
  description: string | null;
  image_paths: string[];
  status: SaleStatus;
  admin_notes: string | null;
  created_at: string;
};

export type NewDeviceSale = Omit<DeviceSale, "id" | "status" | "admin_notes" | "created_at">;

// بيرفع صورة (خاصة، الأدمن بس يشوفها). بيرجع المسار أو رسالة خطأ
export async function uploadSaleImage(
  blob: Blob
): Promise<{ path: string | null; error: string | null }> {
  const type = blob.type || "image/jpeg";
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(SELL_BUCKET)
    .upload(path, blob, { contentType: type, cacheControl: "3600" });
  return error ? { path: null, error: error.message } : { path, error: null };
}

// بيرجع null لو نجح، أو رسالة الخطأ
export async function createSale(sale: NewDeviceSale): Promise<string | null> {
  const { error } = await supabase.from("device_sales").insert(sale);
  return error ? error.message : null;
}

export async function getSales(): Promise<DeviceSale[]> {
  const { data, error } = await supabase
    .from("device_sales")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as DeviceSale[];
}

// روابط مؤقتة (ساعة) لعرض الصور في لوحة الأدمن
export async function getSaleImageUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await supabase.storage.from(SELL_BUCKET).createSignedUrls(paths, 3600);
  const map: Record<string, string> = {};
  (data ?? []).forEach((d) => {
    if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  });
  return map;
}

export async function setSaleStatus(id: string, status: SaleStatus) {
  const { error } = await supabase.from("device_sales").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveSaleNotes(id: string, admin_notes: string | null) {
  const { error } = await supabase.from("device_sales").update({ admin_notes }).eq("id", id);
  if (error) throw new Error(error.message);
}

// بيحذف العرض وصوره
export async function deleteSale(id: string, imagePaths: string[]) {
  const { error } = await supabase.from("device_sales").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (imagePaths.length > 0) await supabase.storage.from(SELL_BUCKET).remove(imagePaths);
}

export async function countNewSales(): Promise<number> {
  const { count } = await supabase
    .from("device_sales")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  return count ?? 0;
}
