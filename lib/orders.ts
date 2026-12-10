import { supabase } from "./supabase";
import type { ShippingStatus } from "./shipping";

export type OrderItem = {
  id: string;
  name: string;
  price: number | null;
  qty: number;
  options?: { name: string; value: string }[]; // اللون / الموديل / الشكل ... اللي العميل اختاره
};

export type OrderStatus = "new" | "done";

export type Order = {
  id: string;
  user_id: string | null;
  customer_name: string;
  phone: string;
  address: string | null;
  notes: string | null;
  items: OrderItem[];
  total: number; // الإجمالي شامل الشحن (لو اتحدد)
  governorate: string | null;
  shipping_fee: number;
  shipping_status: ShippingStatus;
  status: OrderStatus;
  created_at: string;
};

export type NewOrder = {
  user_id: string; // صاحب الطلب (لازم يكون مسجّل دخول)
  customer_name: string;
  phone: string;
  address: string | null;
  notes: string | null;
  items: OrderItem[];
  total: number; // الإجمالي شامل الشحن (لو اتحدد)
  governorate: string;
  shipping_fee: number;
  shipping_status: ShippingStatus;
};

// بيرجع null لو نجح، أو رسالة الخطأ
export async function createOrder(order: NewOrder): Promise<string | null> {
  const { error } = await supabase.from("orders").insert(order);
  return error ? error.message : null;
}

export async function getOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteOrder(id: string) {
  const { error } = await supabase.from("orders").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function countNewOrders(): Promise<number> {
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  return count ?? 0;
}

// عدد طلبات العميل (null لو حصلت مشكلة). 0 = ده أول طلب
export async function countUserOrders(userId: string): Promise<number | null> {
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  return error ? null : count ?? 0;
}
