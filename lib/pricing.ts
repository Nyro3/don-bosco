// شريحة خصم كميات: لما العميل يشتري min_qty قطعة أو أكتر، سعر القطعة بيبقى price
export type PriceTier = { min_qty: number; price: number };

// سعر القطعة الواحدة حسب الكمية (بياخد أقل سعر من الشرائح المنطبقة)
export function unitPrice(
  price: number | null,
  tiers: PriceTier[] | undefined,
  qty: number
): number | null {
  if (price === null) return null;
  let unit = price;
  for (const t of tiers ?? []) {
    if (qty >= t.min_qty && t.price < unit) unit = t.price;
  }
  return unit;
}

// نسبة الخصم (مثال: 100 → 75 = 25)
export function percentOff(original: number, sale: number): number {
  return Math.max(1, Math.round((1 - sale / original) * 100));
}

// "قطعتين" / "3 قطع" / "12 قطعة"
export function qtyLabel(n: number): string {
  if (n === 2) return "قطعتين";
  if (n >= 3 && n <= 10) return `${n} قطع`;
  return `${n} قطعة`;
}
