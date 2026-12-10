"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Header from "./header";
import { useAuth } from "../lib/auth-context";
import { countNewOrders } from "../lib/orders";
import { countNewRequests } from "../lib/maintenance";
import { countNewSales } from "../lib/sell";
import "../app/admin/admin.css";

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, loading, signOut } = useAuth();
  const [newOrders, setNewOrders] = useState(0);
  const [newMaint, setNewMaint] = useState(0);
  const [newSales, setNewSales] = useState(0);

  // عدادات الطلبات الجديدة (للأدمن بس)
  useEffect(() => {
    if (!isAdmin) return;
    const refreshOrders = () => countNewOrders().then(setNewOrders);
    const refreshMaint = () => countNewRequests().then(setNewMaint);
    const refreshSales = () => countNewSales().then(setNewSales);
    refreshOrders();
    refreshMaint();
    refreshSales();
    window.addEventListener("orders-changed", refreshOrders);
    window.addEventListener("maintenance-changed", refreshMaint);
    window.addEventListener("sell-changed", refreshSales);
    return () => {
      window.removeEventListener("orders-changed", refreshOrders);
      window.removeEventListener("maintenance-changed", refreshMaint);
      window.removeEventListener("sell-changed", refreshSales);
    };
  }, [isAdmin, pathname]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="admin" dir="rtl" />
      </>
    );
  }

  // مش مسجّل دخول
  if (!user) {
    return (
      <>
        <Header />
        <main className="admin" dir="rtl">
          <div className="admin__box admin__login">
            <h1 className="admin__title">لوحة التحكم</h1>
            <p className="admin__muted">سجّل دخول بحساب الأدمن عشان تدخل.</p>
            <Link href="/login?next=/admin" className="admin__btn" style={{ textAlign: "center", textDecoration: "none" }}>
              تسجيل الدخول
            </Link>
          </div>
        </main>
      </>
    );
  }

  // مسجّل دخول لكن مش أدمن
  if (!isAdmin) {
    return (
      <>
        <Header />
        <main className="admin" dir="rtl">
          <div className="admin__box admin__login">
            <h1 className="admin__title">مش مسموح</h1>
            <p className="admin__muted">الحساب ده مش حساب أدمن.</p>
            <button type="button" className="admin__btn" onClick={signOut}>
              تسجيل خروج
            </button>
            <Link href="/home" className="admin__muted" style={{ textAlign: "center" }}>
              رجوع للموقع
            </Link>
          </div>
        </main>
      </>
    );
  }

  const tabs = [
    { href: "/admin", label: "المنتجات", badge: 0 },
    { href: "/admin/orders", label: "الطلبات", badge: newOrders },
    { href: "/admin/maintenance", label: "الصيانة", badge: newMaint },
    { href: "/admin/sell", label: "شراء أجهزة", badge: newSales },
    { href: "/admin/reviews", label: "الآراء", badge: 0 },
    { href: "/admin/users", label: "الحسابات", badge: 0 },
  ];

  return (
    <>
      <Header />
      <main className="admin" dir="rtl">
        <div className="admin__inner">
          <nav className="admin__nav" aria-label="أقسام لوحة التحكم">
            {tabs.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className={`admin__tab ${pathname === t.href ? "is-active" : ""}`}
              >
                {t.label}
                {t.badge > 0 && <span className="admin__badge">{t.badge}</span>}
              </Link>
            ))}
            <button type="button" className="admin__out" onClick={signOut}>
              تسجيل خروج
            </button>
          </nav>

          {children}
        </div>
      </main>
    </>
  );
}
