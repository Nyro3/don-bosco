"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../lib/auth-context";

// بيستخدم ستايل .account الموجود أصلًا في header.css
export default function AccountMenu() {
  const router = useRouter();
  const { user, profile, isAdmin, loading, signOut } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <div className="account">
        <Link href="/login" className="account__login">تسجيل الدخول</Link>
        <Link href="/signup" className="link">إنشاء حساب</Link>
      </div>
    );
  }

  const name = profile?.full_name || user.email?.split("@")[0] || "حسابي";

  async function logout() {
    await signOut();
    router.push("/"); // صفحة تسجيل الدخول
  }

  return (
    <div className="account">
      {isAdmin && (
        <Link href="/admin" className="link">لوحة التحكم</Link>
      )}
      <span className="account__name">
        <span className="account__label">{name}</span>
      </span>
      <button type="button" className="account__logout" onClick={logout}>
        تسجيل خروج
      </button>
    </div>
  );
}
