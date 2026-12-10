"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { unitPrice, type PriceTier } from "./pricing";
import type { SelectedOption } from "./options";
import type { Category } from "./products";

export type CartItem = {
  lineId: string;            // مفتاح السطر: المنتج + الخيارات المختارة
  id: string;                // رقم المنتج
  name: string;
  price: number | null;      // السعر الحالي للقطعة (بعد الخصم العادي لو فيه)
  tiers?: PriceTier[];       // شرائح خصم الكميات
  options?: SelectedOption[]; // اللي العميل اختاره (لون / موديل ...)
  category?: Category;       // جهاز ولا إكسسوار (بيتحدد بيه الشحن)
  image: string;
  qty: number;
};

type AddInput = Omit<CartItem, "qty" | "lineId">;

type CartContextValue = {
  items: CartItem[];
  count: number;        // إجمالي عدد القطع
  total: number;        // إجمالي الأسعار (للمنتجات اللي ليها سعر)
  hasUnpriced: boolean; // فيه منتجات من غير سعر؟
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (p: AddInput) => void;
  setQty: (lineId: string, qty: number) => void;
  remove: (lineId: string) => void;
  clear: () => void;
  unitOf: (item: CartItem) => number | null; // سعر القطعة (خصم الكميات بيتحسب على إجمالي المنتج)
};

const KEY = "cart-v1";
const MAX_QTY = 99;

const lineIdOf = (id: string, options?: SelectedOption[]) =>
  options && options.length > 0
    ? `${id}|${options.map((o) => `${o.name}=${o.value}`).join("|")}`
    : id;

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // اقرا العربة المحفوظة (بعد أول عرض عشان نتجنب مشاكل الـ hydration)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as CartItem[];
        setItems(saved.map((i) => ({ ...i, lineId: i.lineId ?? i.id })));
      }
    } catch {}
    setHydrated(true);
  }, []);

  // احفظ أي تغيير
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  const add = useCallback((p: AddInput) => {
    const lineId = lineIdOf(p.id, p.options);
    setItems((prev) => {
      const found = prev.find((i) => i.lineId === lineId);
      if (found) {
        // زوّد الكمية وحدّث السعر والشرائح لآخر نسخة
        return prev.map((i) =>
          i.lineId === lineId
            ? { ...i, price: p.price, tiers: p.tiers, category: p.category, qty: Math.min(i.qty + 1, MAX_QTY) }
            : i
        );
      }
      return [...prev, { ...p, lineId, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((lineId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.lineId !== lineId)
        : prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.min(qty, MAX_QTY) } : i))
    );
  }, []);

  const remove = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((i) => i.lineId !== lineId));
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    // إجمالي كمية كل منتج (لو نفس المنتج بألوان مختلفة، الكميات بتتجمع لخصم الكميات)
    const qtyById = new Map<string, number>();
    items.forEach((i) => qtyById.set(i.id, (qtyById.get(i.id) ?? 0) + i.qty));

    const unitOf = (i: CartItem) => unitPrice(i.price, i.tiers, qtyById.get(i.id) ?? i.qty);

    const count = items.reduce((s, i) => s + i.qty, 0);
    const total = items.reduce((s, i) => s + (unitOf(i) ?? 0) * i.qty, 0);
    const hasUnpriced = items.some((i) => i.price === null);
    return { items, count, total, hasUnpriced, isOpen, open, close, add, setQty, remove, clear, unitOf };
  }, [items, isOpen, open, close, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart لازم يتستخدم جوه CartProvider");
  return ctx;
}
