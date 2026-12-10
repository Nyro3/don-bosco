"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AGE_LABEL,
  CONDITION_LABEL,
  STATUS_LABEL,
  deleteSale,
  getSaleImageUrls,
  getSales,
  saveSaleNotes,
  setSaleStatus,
  type DeviceSale,
  type SaleStatus,
} from "../../../lib/sell";
import { waLink } from "../../../lib/phone";

type Filter = SaleStatus | "all";

const notify = () => window.dispatchEvent(new Event("sell-changed"));
const fmt = (n: number) => n.toLocaleString("en-US");

// ألوان الحالة (من ستايل الأدمن الموجود)
const STATUS_CLASS: Record<SaleStatus, string> = {
  new: "is-new",
  contacted: "is-scheduled",
  purchased: "is-done",
  rejected: "is-cancelled",
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "new", label: "جديدة" },
  { key: "contacted", label: "تم التواصل" },
  { key: "purchased", label: "تم الشراء" },
  { key: "rejected", label: "مرفوضة" },
  { key: "all", label: "الكل" },
];

function SaleCard({
  s,
  urls,
  onChanged,
}: {
  s: DeviceSale;
  urls: Record<string, string>;
  onChanged: () => void;
}) {
  const [note, setNote] = useState(s.admin_notes ?? "");
  const [saving, setSaving] = useState(false);

  async function changeStatus(status: SaleStatus) {
    try {
      await setSaleStatus(s.id, status);
      onChanged();
    } catch (e) {
      alert("فشل تعديل الحالة: " + (e as Error).message);
    }
  }

  async function saveNote() {
    setSaving(true);
    try {
      await saveSaleNotes(s.id, note.trim() || null);
      onChanged();
    } catch (e) {
      alert("فشل حفظ الملاحظة: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`حذف عرض "${s.device_type}" من ${s.seller_name}؟ هتتحذف صوره كمان.`)) return;
    try {
      await deleteSale(s.id, s.image_paths);
      onChanged();
    } catch (e) {
      alert("فشل الحذف: " + (e as Error).message);
    }
  }

  const title = [s.device_type, s.brand].filter(Boolean).join(" · ");

  return (
    <article className="admin__box order-card">
      <header className="order-card__head">
        <div className="order-card__who">
          <strong className="order-card__name">{title}</strong>
          <span className="admin__muted">
            {new Date(s.created_at).toLocaleString("ar-EG", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
        </div>
        <span className={`order-card__status ${STATUS_CLASS[s.status]}`}>
          {STATUS_LABEL[s.status]}
        </span>
      </header>

      {/* الصور */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 8,
        }}
      >
        {s.image_paths.map((p, i) =>
          urls[p] ? (
            <a key={p} href={urls[p]} target="_blank" rel="noopener noreferrer"
               aria-label={`فتح الصورة ${i + 1} بحجم كامل`}>
              <img
                src={urls[p]}
                alt={`صورة الجهاز ${i + 1}`}
                style={{
                  display: "block",
                  width: "100%",
                  aspectRatio: "1",
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "1px solid rgba(201,164,92,0.35)",
                }}
              />
            </a>
          ) : (
            <div key={p} className="admin__muted"
                 style={{ aspectRatio: "1", display: "grid", placeItems: "center", fontSize: 13 }}>
              جاري التحميل...
            </div>
          )
        )}
      </div>

      <dl className="mreq__details">
        <div><dt>الحالة</dt><dd>{CONDITION_LABEL[s.device_condition]}</dd></div>
        <div>
          <dt>السعر المطلوب</dt>
          <dd>{s.asking_price !== null ? `${fmt(s.asking_price)} ج.م` : "مش محدد (عايز عرض مننا)"}</dd>
        </div>
        <div><dt>الموديل</dt><dd dir="auto">{s.model || "—"}</dd></div>
        <div><dt>العمر</dt><dd>{s.age_range ? AGE_LABEL[s.age_range] : "—"}</dd></div>
        {s.specs && <div className="mreq__full"><dt>المواصفات</dt><dd>{s.specs}</dd></div>}
        <div className="mreq__full"><dt>الموقع</dt><dd>{s.governorate}، {s.area}</dd></div>
        {s.description && <div className="mreq__full"><dt>الوصف</dt><dd>{s.description}</dd></div>}
      </dl>

      <p className="order-card__contact">
        <strong>{s.seller_name}</strong>
        <a href={`tel:${s.phone}`} dir="ltr">{s.phone}</a>
        <a href={waLink(s.phone)} target="_blank" rel="noopener noreferrer">
          راسله على واتساب
        </a>
        {s.user_id && <span className="admin__muted">(عميل مسجّل)</span>}
      </p>

      <label className="admin__label" htmlFor={`sn-${s.id}`}>ملاحظات الإدارة</label>
      <textarea
        id={`sn-${s.id}`}
        rows={2}
        className="admin__input"
        placeholder="العرض اللي اتقدم، موعد المعاينة، سبب الرفض..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {note.trim() !== (s.admin_notes ?? "") && (
        <button type="button" className="admin__out mreq__save" onClick={saveNote} disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ الملاحظة"}
        </button>
      )}

      <div className="order-card__actions">
        <label className="mreq__status-label" htmlFor={`ss-${s.id}`}>الحالة</label>
        <select
          id={`ss-${s.id}`}
          className="admin__input mreq__status"
          value={s.status}
          onChange={(e) => changeStatus(e.target.value as SaleStatus)}
        >
          {(Object.keys(STATUS_LABEL) as SaleStatus[]).map((st) => (
            <option key={st} value={st}>{STATUS_LABEL[st]}</option>
          ))}
        </select>
        <button type="button" className="admin__del" onClick={remove}>
          حذف
        </button>
      </div>
    </article>
  );
}

export default function AdminSellPage() {
  const [sales, setSales] = useState<DeviceSale[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>("new");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await getSales();
      setSales(list);
      setError("");
      notify();
      setUrls(await getSaleImageUrls(list.flatMap((s) => s.image_paths)));
    } catch (e) {
      setError("فشل تحميل الأجهزة: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // تحديث تلقائي كل 30 ثانية
    return () => clearInterval(t);
  }, [load]);

  const count = (f: Filter) =>
    f === "all" ? sales.length : sales.filter((s) => s.status === f).length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return sales.filter(
      (s) =>
        (filter === "all" || s.status === filter) &&
        (term === "" ||
          s.seller_name.toLowerCase().includes(term) ||
          s.phone.includes(term) ||
          s.device_type.toLowerCase().includes(term) ||
          (s.brand ?? "").toLowerCase().includes(term))
    );
  }, [sales, filter, q]);

  return (
    <>
      <h1 className="admin__title">أجهزة مطروحة للشراء</h1>

      <div className="orders__bar">
        <div className="orders__filters" role="tablist" aria-label="تصفية الأجهزة">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={`orders__filter ${filter === f.key ? "is-active" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} ({count(f.key)})
            </button>
          ))}
        </div>
        <button type="button" className="admin__out" onClick={load}>
          تحديث
        </button>
      </div>

      <input
        type="search"
        className="admin__input"
        style={{ marginBottom: 20 }}
        placeholder="ابحث بالاسم أو الموبايل أو نوع الجهاز أو الماركة..."
        aria-label="بحث في الأجهزة المعروضة"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {error && <p className="admin__error">{error}</p>}

      {loading ? (
        <p className="admin__muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <p className="admin__muted">مفيش أجهزة هنا.</p>
      ) : (
        <div className="orders__list">
          {shown.map((s) => (
            <SaleCard key={s.id} s={s} urls={urls} onChanged={load} />
          ))}
        </div>
      )}
    </>
  );
}
