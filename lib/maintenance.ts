import { supabase } from "./supabase";

// الأجهزة المتاحة للصيانة
export const DEVICE_TYPES = ["غسالة", "سخان غاز", "تكييف", "تلاجة", "ديب فريزر"] as const;

// الماركات مرتبة حسب الانتشار في السوق المصري (ترتيب تقديري، عدّله براحتك)
export const BRANDS = [
  "Toshiba",
  "Fresh",
  "Sharp",
  "LG",
  "Zanussi",
  "Tornado",
  "Beko",
  "Kiriazi",
  "White Point",
  "Midea",
  "Haier",
  "Candy",
  "Hoover",
  "Ariston",
  "Indesit",
  "White Whale",
] as const;

export const BRAND_OTHER = "أخرى";
export const IMAGE_BUCKET = "maintenance";

export type TimeSlot = "morning" | "noon" | "evening" | "any";
export const SLOT_LABEL: Record<TimeSlot, string> = {
  morning: "صباحًا (9 – 12)",
  noon: "ظهرًا (12 – 4)",
  evening: "مساءً (4 – 8)",
  any: "أي وقت",
};

export type RequestStatus = "new" | "scheduled" | "done" | "cancelled";
export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: "جديد",
  scheduled: "تم تحديد موعد",
  done: "تمت الصيانة",
  cancelled: "ملغي",
};

export type MaintenanceRequest = {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  device_type: string;
  brand: string | null;
  problem: string;
  preferred_date: string; // YYYY-MM-DD
  time_slot: TimeSlot;
  alt_date: string | null; // معاد بديل
  alt_slot: TimeSlot | null;
  image_path: string | null;
  notes: string | null;
  status: RequestStatus;
  admin_notes: string | null;
  created_at: string;
};

export type NewMaintenanceRequest = {
  customer_name: string;
  phone: string;
  address: string;
  device_type: string;
  brand: string | null;
  problem: string;
  preferred_date: string;
  time_slot: TimeSlot;
  alt_date: string | null;
  alt_slot: TimeSlot | null;
  image_path: string | null;
  notes: string | null;
  accepted_terms: true;
};

// بيرفع صورة العطل (خاصة، الأدمن بس يشوفها). بيرجع المسار أو رسالة خطأ
export async function uploadRequestImage(
  blob: Blob
): Promise<{ path: string | null; error: string | null }> {
  const type = blob.type || "image/jpeg";
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, blob, { contentType: type, cacheControl: "3600" });
  return error ? { path: null, error: error.message } : { path, error: null };
}

// بيرجع null لو نجح، أو رسالة الخطأ
export async function createRequest(r: NewMaintenanceRequest): Promise<string | null> {
  const { error } = await supabase.from("maintenance_requests").insert(r);
  return error ? error.message : null;
}

export async function getRequests(): Promise<MaintenanceRequest[]> {
  const { data, error } = await supabase
    .from("maintenance_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as MaintenanceRequest[];
}

// روابط مؤقتة (ساعة) لعرض الصور في لوحة الأدمن
export async function getImageUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(paths, 3600);
  const map: Record<string, string> = {};
  (data ?? []).forEach((d) => {
    if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  });
  return map;
}

export async function setRequestStatus(id: string, status: RequestStatus) {
  const { error } = await supabase
    .from("maintenance_requests")
    .update({ status })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function saveAdminNotes(id: string, admin_notes: string | null) {
  const { error } = await supabase
    .from("maintenance_requests")
    .update({ admin_notes })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

// بيحذف الطلب وصورته
export async function deleteRequest(id: string, imagePath?: string | null) {
  const { error } = await supabase.from("maintenance_requests").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (imagePath) await supabase.storage.from(IMAGE_BUCKET).remove([imagePath]);
}

export async function countNewRequests(): Promise<number> {
  const { count } = await supabase
    .from("maintenance_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  return count ?? 0;
}
