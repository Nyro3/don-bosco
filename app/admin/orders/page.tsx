"use client";

import { useCallback, useEffect, useState } from "react";
import {
  deleteOrder,
  getOrders,
  setOrderStatus,
  type Order,
  type OrderStatus,
} from "../../../lib/orders";

type Filter = OrderStatus | "all";

const fmt = (n: number) => n.toLocaleString("en-US");
const notify = () => window.dispatchEvent(new Event("orders-changed"));

// 01012345678 → 201012345678 (لرابط واتساب)
const waLink = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "2" + d;
  return `https://wa.me/${d}`;
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>("new");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setOrders(await getOrders());
      setError("");
      notify();
    } catch (e) {
      setError("فشل تحميل الطلبات: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // تحديث تلقائي كل 30 ثانية
    return () => clearInterval(t);
  }, [load]);

  async function toggle(o: Order) {
    try {
      await setOrderStatus(o.id, o.status === "new" ? "done" : "new");
      load();
    } catch (e) {
      alert("فشل التعديل: " + (e as Error).message);
    }
  }

  async function remove(o: Order) {
    if (!confirm(`حذف طلب "${o.customer_name}"؟`)) return;
    try {
      await deleteOrder(o.id);
      load();
    } catch (e) {
      alert("فشل الحذف: " + (e as Error).message);
    }
  }

  const counts = {
    new: orders.filter((o) => o.status === "new").length,
    done: orders.filter((o) => o.status === "done").length,
    all: orders.length,
  };
  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "new", label: "جديدة" },
    { key: "done", label: "تم التنفيذ" },
    { key: "all", label: "الكل" },
  ];

  return (
    <>
      <h1 className="admin__title">الطلبات</h1>

      <div className="orders__bar">
        <div className="orders__filters" role="tablist" aria-label="تصفية الطلبات">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={`orders__filter ${filter === f.key ? "is-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} ({counts[f.key]})
            </button>
          ))}
        </div>
        <button type="button" className="admin__out" onClick={load}>
          تحديث
        </button>
      </div>

      {error && <p className="admin__error">{error}</p>}

      {loading ? (
        <p className="admin__muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <p className="admin__muted">مفيش طلبات هنا.</p>
      ) : (
        <div className="orders__list">
          {shown.map((o) => (
            <article key={o.id} className="admin__box order-card">
              <header className="order-card__head">
                <div className="order-card__who">
                  <strong className="order-card__name">{o.customer_name}</strong>
                  <span className="admin__muted">
                    {new Date(o.created_at).toLocaleString("ar-EG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <span className={`order-card__status is-${o.status}`}>
                  {o.status === "new" ? "جديد" : "تم التنفيذ"}
                </span>
              </header>

              <p className="order-card__contact">
                <a href={`tel:${o.phone}`} dir="ltr">{o.phone}</a>
                <a href={waLink(o.phone)} target="_blank" rel="noopener noreferrer">
                  راسله على واتساب
                </a>
              </p>

              {o.governorate && (
                <p className="order-card__line"><b>المحافظة:</b> {o.governorate}</p>
              )}
              {o.address && (
                <p className="order-card__line"><b>العنوان:</b> {o.address}</p>
              )}
              {o.notes && (
                <p className="order-card__line"><b>ملاحظات:</b> {o.notes}</p>
              )}

              <ul className="order-card__items">
                {o.items.map((it, i) => (
                  <li key={`${it.id}-${i}`}>
                    <span>
                      {it.name}
                      {it.options && it.options.length > 0
                        ? ` (${it.options.map((o) => `${o.name}: ${o.value}`).join("، ")})`
                        : ""}{" "}
                      × {it.qty}
                    </span>
                    <span className="admin__muted">
                      {it.price !== null ? `${fmt(it.price * it.qty)} ج.م` : "بدون سعر"}
                    </span>
                  </li>
                ))}
              </ul>

              {o.governorate && (
                <p className="order-card__line">
                  <b>الشحن:</b>{" "}
                  {o.shipping_status === "contact"
                    ? "لسه بيتحدد (فيه جهاز): تواصل مع العميل للاتفاق عليه"
                    : o.shipping_status === "free"
                    ? "مجاني (أول طلب)"
                    : `${fmt(o.shipping_fee)} ج.م (داخل الإجمالي)`}
                </p>
              )}

              {o.total > 0 && (
                <p className="order-card__total">
                  <span>الإجمالي</span>
                  <strong>{fmt(o.total)} ج.م</strong>
                </p>
              )}

              <div className="order-card__actions">
                <button type="button" className="admin__btn" onClick={() => toggle(o)}>
                  {o.status === "new" ? "تم التنفيذ" : "رجّعه لجديد"}
                </button>
                <button type="button" className="admin__del" onClick={() => remove(o)}>
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
