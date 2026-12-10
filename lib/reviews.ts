import { supabase } from "./supabase";

export type ReviewService = "maintenance" | "appliance" | "accessory";

export const SERVICE_LABEL: Record<ReviewService, string> = {
  maintenance: "صيانة",
  appliance: "شراء جهاز",
  accessory: "إكسسوارات وقطع غيار",
};

export const RATING_LABEL = ["", "سيئ", "مقبول", "جيد", "جيد جدًا", "ممتاز"];

export type Review = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  service: ReviewService | null;
  created_at: string;
};

export type NewReview = Omit<Review, "id" | "created_at">;

// آخر 100 رأي (لصفحة العملاء)
export async function getReviews(): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as Review[];
}

// كل الآراء (للوحة الأدمن)
export async function getAllReviews(): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Review[];
}

export async function createReview(
  r: NewReview
): Promise<{ review: Review | null; error: string | null }> {
  const { data, error } = await supabase.from("reviews").insert(r).select().single();
  if (error) return { review: null, error: error.message };
  return { review: data as Review, error: null };
}

// حذف رأي (للأدمن المسجّل دخول بس)
export async function deleteReview(id: string) {
  const { data, error } = await supabase
    .from("reviews")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("ماتحذفش: الرأي مش موجود أو مفيش صلاحية (سجّل دخول تاني)");
  }
}
