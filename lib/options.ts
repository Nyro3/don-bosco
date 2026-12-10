// نوع خيار يحدده الأدمن (مثال: { name: "اللون", values: ["أحمر", "أزرق"] })
export type ProductOption = { name: string; values: string[] };

// اختيار العميل (مثال: { name: "اللون", value: "أحمر" })
export type SelectedOption = { name: string; value: string };

// "اللون: أحمر · الموديل: A"
export function formatOptions(sel?: SelectedOption[]): string {
  return (sel ?? []).map((o) => `${o.name}: ${o.value}`).join(" · ");
}
