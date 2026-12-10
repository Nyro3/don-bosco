import type { Category } from "./products";

// ===== قواعد الشحن (عدّلها من هنا) =====
export const SHIPPING_CAIRO = 70;           // داخل القاهرة (إكسسوارات)
export const SHIPPING_OTHER = 100;          // خارج القاهرة (إكسسوارات)
export const FREE_SHIPPING_MIN_QTY = 3;     // شحن مجاني لأول طلب لو القطع دي أو أكتر
export const CAIRO_GOVERNORATE = "القاهرة"; // اللي بيتحسب "داخل القاهرة"

export type ShippingStatus = "fee" | "free" | "contact";

export type Shipping =
  | { kind: "pending" }            // لسه المحافظة مختارتش أو بنتأكد من أول طلب
  | { kind: "contact" }            // فيه جهاز: هيتم التواصل للاتفاق على الشحن
  | { kind: "free" }
  | { kind: "fee"; amount: number };

type Line = { category?: Category; qty: number };

// سعر الشحن الأساسي حسب المحافظة (بيتشطب لما الشحن يبقى مجاني)
export const baseShippingFee = (governorate: string): number =>
  governorate === CAIRO_GOVERNORATE ? SHIPPING_CAIRO : SHIPPING_OTHER;

export function calcShipping(
  items: Line[],
  governorate: string,
  isFirstOrder: boolean | null
): Shipping {
  // أي جهاز في الطلب: الشحن بالاتفاق
  if (items.some((i) => i.category === "appliance")) return { kind: "contact" };

  if (!governorate || isFirstOrder === null) return { kind: "pending" };

  const pieces = items.reduce((s, i) => s + i.qty, 0);
  if (isFirstOrder && pieces >= FREE_SHIPPING_MIN_QTY) return { kind: "free" };

  return { kind: "fee", amount: baseShippingFee(governorate) };
}

export const shippingAmount = (s: Shipping): number => (s.kind === "fee" ? s.amount : 0);

export const shippingStatus = (s: Shipping): ShippingStatus =>
  s.kind === "fee" ? "fee" : s.kind === "free" ? "free" : "contact";

export function shippingText(s: Shipping, governorate: string): string {
  switch (s.kind) {
    case "contact":
      return "هيتم التواصل معاك للاتفاق على مصاريف الشحن";
    case "free":
      return "مجاني";
    case "fee":
      return `${s.amount.toLocaleString("en-US")} ج.م`;
    default:
      return governorate ? "جاري الحساب..." : "اختار المحافظة";
  }
}
