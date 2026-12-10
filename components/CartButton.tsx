"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart, type CartItem } from "../lib/cart";
import { formatOptions } from "../lib/options";
import { useAuth } from "../lib/auth-context";
import { countUserOrders, createOrder } from "../lib/orders";
import { GOVERNORATES } from "../lib/governorates";
import {
  FREE_SHIPPING_MIN_QTY,
  SHIPPING_CAIRO,
  SHIPPING_OTHER,
  baseShippingFee,
  calcShipping,
  shippingAmount,
  shippingStatus,
  shippingText,
  type Shipping,
} from "../lib/shipping";
import { PHONE_RE, normalizePhone } from "../lib/phone";
import "./cart.css";

const fmt = (n: number) => n.toLocaleString("en-US");

// سعر السطر في العربة (مع توضيح خصم الكميات لو متطبق)
function priceLabel(i: CartItem, u: number | null): string {
  if (u === null) return "السعر عند الطلب";
  const base = `${fmt(u * i.qty)} ج.م`;
  return i.price !== null && u < i.price
    ? `${base} (${fmt(u)} للقطعة بدل ${fmt(i.price)})`
    : base;
}
const OPEN_FLAG = "open-cart-after-login";

// قيمة الشحن: لو مجاني بيتعرض السعر الأصلي مشطوب جنبه "مجاني"
function ShippingValue({ shipping, governorate }: { shipping: Shipping; governorate: string }) {
  if (shipping.kind === "free") {
    return (
      <>
        <s style={{ opacity: 0.7 }}>{fmt(baseShippingFee(governorate))} ج.م</s>{" "}
        <strong style={{ color: "#e8d09a" }}>مجاني</strong>
      </>
    );
  }
  return <strong>{shippingText(shipping, governorate)}</strong>;
}

type Step = "cart" | "login" | "checkout" | "done";

export default function CartButton() {
  const { items, count, total, hasUnpriced, isOpen, open, close, setQty, remove, clear, unitOf } =
    useCart();
  const { user, profile, loading } = useAuth();

  const [step, setStep] = useState<Step>("cart");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [firstOrder, setFirstOrder] = useState<boolean | null>(null); // null = لسه بنتأكد
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // لما اللوحة تتقفل: ارجع لأول خطوة
  useEffect(() => {
    if (!isOpen) {
      setStep("cart");
      setError("");
    }
  }, [isOpen]);

  // بعد تسجيل الدخول: افتح العربة على خطوة بيانات الطلب
  useEffect(() => {
    if (loading || !user) return;
    try {
      if (sessionStorage.getItem(OPEN_FLAG)) {
        sessionStorage.removeItem(OPEN_FLAG);
        open();
        setStep("checkout");
      }
    } catch {}
  }, [loading, user, open]);

  // عبّي الاسم والموبايل من الحساب
  useEffect(() => {
    if (step !== "checkout" || !profile) return;
    setName((n) => n || profile.full_name || "");
    setPhone((p) => p || profile.phone || "");
  }, [step, profile]);

  // هل ده أول طلب للعميل؟ (للشحن المجاني)
  const uid = user?.id;
  useEffect(() => {
    if (!isOpen || !uid) return;
    let cancelled = false;
    setFirstOrder(null);
    countUserOrders(uid).then((n) => {
      if (!cancelled) setFirstOrder(n === 0); // لو حصلت مشكلة (null) منعتبرش أول طلب
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, uid]);

  // Esc يقفل اللوحة + منع تمرير الصفحة وراها
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, close]);

  function goCheckout() {
    if (loading) return;
    setStep(user ? "checkout" : "login");
  }

  function goLogin() {
    try {
      sessionStorage.setItem(OPEN_FLAG, "1");
    } catch {}
    close();
  }

  const here =
    typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";
  const nextQs = `?next=${encodeURIComponent(here)}`;

  // ===== الشحن =====
  const hasAppliance = items.some((i) => i.category === "appliance");
  const shipping = calcShipping(items, governorate, user ? firstOrder : false);
  const missingForFree = Math.max(0, FREE_SHIPPING_MIN_QTY - count);
  const grand = total + shippingAmount(shipping);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!user) return setStep("login");

    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);

    if (cleanName.length < 2) return setError("اكتب اسمك");
    if (!PHONE_RE.test(cleanPhone)) return setError("رقم الموبايل غير صحيح");
    if (items.length === 0) return setError("العربة فاضية");
    if (!governorate) return setError("اختار المحافظة");
    if (shipping.kind === "pending") return setError("لحظة، بنحسب مصاريف الشحن وجرّب تاني");

    setSending(true);
    const err = await createOrder({
      user_id: user.id,
      customer_name: cleanName,
      phone: cleanPhone,
      address: address.trim() || null,
      notes: notes.trim() || null,
      items: items.map((i) => ({
        id: i.id,
        name: i.name,
        price: unitOf(i), // سعر القطعة بعد الخصم
        qty: i.qty,
        options: i.options && i.options.length > 0 ? i.options : undefined,
      })),
      total: grand, // شامل الشحن
      governorate,
      shipping_fee: shippingAmount(shipping),
      shipping_status: shippingStatus(shipping),
    });
    setSending(false);

    if (err) {
      console.error("createOrder:", err);
      return setError("حصلت مشكلة وإحنا بنبعت الطلب، حاول تاني");
    }

    clear();
    setNotes("");
    setStep("done");
  }

  const title =
    step === "checkout"
      ? "بيانات الطلب"
      : step === "done"
      ? "تم الطلب"
      : step === "login"
      ? "تسجيل الدخول"
      : `العربة (${count})`;

  return (
    <>
      <button
        type="button"
        className="cart-btn"
        onClick={open}
        aria-label={`العربة، ${count} منتج`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
             strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="18" cy="20" r="1.5" />
          <path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 7H6" />
        </svg>
        <span>العربة</span>
        {count > 0 && <span className="cart-btn__badge">{count}</span>}
      </button>

      {isOpen && (
        <div className="cart-overlay" onClick={close}>
          <aside
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="العربة"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cart-drawer__head">
              <h2 className="cart-drawer__title">{title}</h2>
              <button
                type="button"
                className="cart-drawer__close"
                onClick={close}
                aria-label="إغلاق"
                autoFocus
              >
                ✕
              </button>
            </div>

            {/* ===== تم الإرسال ===== */}
            {step === "done" && (
              <div className="cart-success">
                <p className="cart-success__icon" aria-hidden="true">✓</p>
                <p className="cart-success__title">تم استلام طلبك</p>
                <p className="cart-success__text">هنكلمك قريب على رقمك لتأكيد الطلب.</p>
                <button type="button" className="cart-send" onClick={close}>
                  تمام
                </button>
              </div>
            )}

            {/* ===== لازم تسجيل دخول ===== */}
            {step === "login" && (
              <div className="cart-success">
                <p className="cart-success__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor"
                       strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                </p>
                <p className="cart-success__title">سجّل دخول عشان تكمل طلبك</p>
                <p className="cart-success__text">
                  العربة محفوظة، وهترجعلها بعد تسجيل الدخول.
                </p>
                <Link
                  href={`/login${nextQs}`}
                  className="cart-send"
                  style={{ width: "100%" }}
                  onClick={goLogin}
                >
                  تسجيل الدخول
                </Link>
                <Link
                  href={`/signup${nextQs}`}
                  className="cart-clear"
                  onClick={goLogin}
                >
                  مش عندك حساب؟ إنشاء حساب
                </Link>
                <button type="button" className="cart-clear" onClick={() => setStep("cart")}>
                  رجوع للعربة
                </button>
              </div>
            )}

            {/* ===== العربة فاضية ===== */}
            {step === "cart" && items.length === 0 && (
              <p className="cart-drawer__empty">العربة فاضية. أضف منتجات وبعدين أكّد طلبك.</p>
            )}

            {/* ===== قايمة المنتجات ===== */}
            {step === "cart" && items.length > 0 && (
              <>
                <ul className="cart-list">
                  {items.map((i) => (
                    <li key={i.lineId} className="cart-item">
                      <img src={i.image} alt="" className="cart-item__img" />

                      <div className="cart-item__info">
                        <strong className="cart-item__name">{i.name}</strong>
                        {i.options && i.options.length > 0 && (
                          <span className="cart-item__price">{formatOptions(i.options)}</span>
                        )}
                        <span className="cart-item__price">{priceLabel(i, unitOf(i))}</span>

                        <div className="cart-item__qty">
                          <button type="button" onClick={() => setQty(i.lineId, i.qty - 1)} aria-label="تقليل الكمية">−</button>
                          <span aria-live="polite">{i.qty}</span>
                          <button type="button" onClick={() => setQty(i.lineId, i.qty + 1)} aria-label="زيادة الكمية">+</button>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="cart-item__remove"
                        onClick={() => remove(i.lineId)}
                        aria-label={`حذف ${i.name}`}
                      >
                        حذف
                      </button>
                    </li>
                  ))}

                  {/* ===== مصاريف الشحن كبند في العربة ===== */}
                  <li className="cart-item">
                    <span
                      className="cart-item__img"
                      aria-hidden="true"
                      style={{ display: "grid", placeItems: "center", color: "#e8d09a" }}
                    >
                      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor"
                           strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 7h11v9H3z" />
                        <path d="M14 10h4l3 3v3h-7z" />
                        <circle cx="7" cy="18" r="1.8" />
                        <circle cx="17" cy="18" r="1.8" />
                      </svg>
                    </span>

                    <div className="cart-item__info">
                      <strong className="cart-item__name">مصاريف الشحن</strong>

                      <select
                        aria-label="المحافظة لحساب مصاريف الشحن"
                        className="cart-input"
                        style={{ padding: "6px 10px", fontSize: 14 }}
                        value={governorate}
                        onChange={(e) => setGovernorate(e.target.value)}
                      >
                        <option value="" style={{ background: "#0b1a33", color: "#f2f2f4" }}>
                          اختار المحافظة...
                        </option>
                        {GOVERNORATES.map((g) => (
                          <option key={g} value={g} style={{ background: "#0b1a33", color: "#f2f2f4" }}>
                            {g}
                          </option>
                        ))}
                      </select>

                      <span className="cart-item__price">
                        <ShippingValue shipping={shipping} governorate={governorate} />
                      </span>

                      {shipping.kind === "free" && (
                        <span className="cart-item__price">
                          شحن مجاني: أول طلب ليك و{FREE_SHIPPING_MIN_QTY} قطع أو أكتر.
                        </span>
                      )}

                      {shipping.kind === "fee" &&
                        !hasAppliance &&
                        missingForFree > 0 &&
                        firstOrder !== false && (
                          <span className="cart-item__price" style={{ color: "#e8d09a" }}>
                            {user ? "" : "لو ده أول طلب ليك: "}ضيف{" "}
                            {missingForFree === 1
                              ? "قطعة"
                              : missingForFree === 2
                              ? "قطعتين"
                              : `${missingForFree} قطع`}{" "}
                            كمان والشحن يبقى مجاني
                          </span>
                        )}
                    </div>
                  </li>
                </ul>

                <div className="cart-drawer__foot">
                  {total > 0 && (
                    <p className="cart-total">
                      <span>الإجمالي</span>
                      <strong>
                        {fmt(grand)} ج.م
                        {shipping.kind === "contact" || shipping.kind === "pending" ? " + الشحن" : ""}
                      </strong>
                    </p>
                  )}
                  {hasUnpriced && (
                    <p className="cart-note">فيه منتجات بدون سعر، هنأكد سعرها معاك بعد الطلب.</p>
                  )}
                  <p className="cart-note">
                    {hasAppliance
                      ? "فيه جهاز في الطلب: هيتم التواصل معاك للاتفاق على مصاريف الشحن."
                      : `الشحن ${SHIPPING_CAIRO} ج.م داخل القاهرة و${SHIPPING_OTHER} ج.م خارجها، ومجاني لأول طلب من ${FREE_SHIPPING_MIN_QTY} قطع أو أكتر.`}
                  </p>

                  <button type="button" className="cart-send" onClick={goCheckout}>
                    متابعة الطلب
                  </button>
                  <button type="button" className="cart-clear" onClick={clear}>
                    تفريغ العربة
                  </button>
                </div>
              </>
            )}

            {/* ===== بيانات العميل ===== */}
            {step === "checkout" && (
              <form className="cart-form" onSubmit={submit}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 4 }}>
                  <p className="cart-form__summary" style={{ margin: 0 }}>
                    {count} قطعة{total > 0 ? ` — المنتجات ${fmt(total)} ج.م` : ""}
                  </p>
                  <p className="cart-note" style={{ margin: 0 }}>
                    الشحن: <ShippingValue shipping={shipping} governorate={governorate} />
                  </p>
                  {shipping.kind === "free" && (
                    <p className="cart-note" style={{ margin: 0 }}>
                      شحن مجاني لأنه أول طلب ليك و{FREE_SHIPPING_MIN_QTY} قطع أو أكتر.
                    </p>
                  )}
                  {total > 0 && shipping.kind !== "pending" && (
                    <p className="cart-total" style={{ margin: 0 }}>
                      <span>الإجمالي</span>
                      <strong>
                        {fmt(grand)} ج.م{shipping.kind === "contact" ? " + الشحن" : ""}
                      </strong>
                    </p>
                  )}
                </div>

                <label className="cart-field" htmlFor="co-name">الاسم</label>
                <input
                  id="co-name"
                  className="cart-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />

                <label className="cart-field" htmlFor="co-phone">رقم الموبايل</label>
                <input
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  className="cart-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="01xxxxxxxxx"
                  required
                />

                <label className="cart-field" htmlFor="co-gov">المحافظة</label>
                <select
                  id="co-gov"
                  className="cart-input"
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  autoComplete="address-level1"
                  required
                >
                  <option value="" style={{ background: "#0b1a33", color: "#f2f2f4" }}>اختار...</option>
                  {GOVERNORATES.map((g) => (
                    <option key={g} value={g} style={{ background: "#0b1a33", color: "#f2f2f4" }}>
                      {g}
                    </option>
                  ))}
                </select>

                <label className="cart-field" htmlFor="co-address">العنوان (اختياري)</label>
                <input
                  id="co-address"
                  className="cart-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                />

                <label className="cart-field" htmlFor="co-notes">ملاحظات (اختياري)</label>
                <textarea
                  id="co-notes"
                  rows={3}
                  className="cart-input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                {error && <p className="cart-error" role="alert">{error}</p>}

                <button type="submit" className="cart-send" disabled={sending}>
                  {sending ? "جاري الإرسال..." : "تأكيد الطلب"}
                </button>
                <button type="button" className="cart-clear" onClick={() => setStep("cart")}>
                  رجوع للعربة
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
