import { createClient } from "@supabase/supabase-js";

// نفس العميل بيشتغل في السيرفر (قراءة المنتجات) وفي المتصفح (لوحة الأدمن)
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
