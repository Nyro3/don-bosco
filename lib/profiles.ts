import { supabase } from "./supabase";

export type Role = "customer" | "admin";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: Role;
  created_at: string;
};

// كل الحسابات (للأدمن بس، الـ RLS بترجّع حساب المستخدم نفسه للعميل العادي)
export async function getProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Profile[];
}
