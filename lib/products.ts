import { supabase } from "./supabase";
import type { PriceTier } from "./pricing";
import type { ProductOption } from "./options";

export type Category = "appliance" | "accessory";

export type Product = {
  id: string;
  category: Category;
  name: string;
  price: number | null;       // السعر الأصلي
  sale_price: number | null;  // السعر بعد الخصم العادي (لو فيه)
  price_tiers: PriceTier[];   // شرائح خصم الكميات (لو فيه)
  options: ProductOption[];   // خيارات المنتج (ألوان / موديلات / أشكال ...)
  image: string;       // رابط الصورة العام
  image_path: string;  // مسار الصورة داخل الـ bucket (للحذف)
  specs: string[];
  created_at: string;
};

export const BUCKET = "products";

export async function getProducts(category?: Category): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) {
    console.error("getProducts:", error.message);
    return [];
  }
  return ((data ?? []) as Product[]).map((p) => ({
    ...p,
    price_tiers: Array.isArray(p.price_tiers) ? p.price_tiers : [],
    options: Array.isArray(p.options) ? p.options : [],
  }));
}
