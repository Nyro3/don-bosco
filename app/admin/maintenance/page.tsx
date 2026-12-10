"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SLOT_LABEL,
  STATUS_LABEL,
  deleteRequest,
  getImageUrls,
  getRequests,
  saveAdminNotes,
  setRequestStatus,
  type MaintenanceRequest,
  type RequestStatus,
} from "../../../lib/maintenance";
import { waLink } from "../../../lib/phone";

type Filter = RequestStatus | "all";

const notify = () => window.dispatchEvent(new Event("maintenance-changed"));

const FILTERS: { key: Filter; label: string }[] = [
  { key: "new", label: "جديدة" },
  { key: "scheduled", label: "تم تحديد موعد" },
  { key: "done", label: "تمت" },
  { key: "cancelled", label: "ملغية" },
  { key: "all", label: "الكل" },
];

const fmtDay = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("ar-EG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function RequestCard({
  r,
  imageUrl,
  onChanged,
}: {
  r: MaintenanceRequest;
  imageUrl?: string;
  onChanged: () => void;
}) {
  const [note, setNote] = useState(r.admin_notes ?? "");
  const [saving, setSaving] = useState(false);

  async function changeStatus(status: RequestStatus) {
    try {
      await setRequestStatus(r.id, status);
      onChanged();
    } catch (e) {
      alert("فشل تعديل الحالة: " + (e as Error).message);
    }
  }

  async function saveNote() {
    setSaving(true);
    try {
      await saveAdminNotes(r.id, note.trim() || null);
      onChanged();
    } catch (e) {
      alert("فشل حفظ الملاحظة: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`حذف طلب صيانة "${r.customer_name}"؟`)) return;
    try {
      await deleteRequest(r.id, r.image_path);
      onChanged();
    } catch (e) {
      alert("فشل الحذف: " + (e as Error).message);
    }
  }

  return (
    <article className="admin__box order-card">
      <header className="order-card__head">
        <div className="order-card__who">
          <strong className="order-card__name">{r.customer_name}</strong>
          <span className="admin__muted">
            {new Date(r.created_at).toLocaleString("ar-EG", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
        </div>
        <span className={`order-card__status is-${r.status}`}>{STATUS_LABEL[r.status]}</span>
      </header>

      <p className="order-card__contact">
        <a href={`tel:${r.phone}`} dir="ltr">{r.phone}</a>
        <a href={waLink(r.phone)} target="_blank" rel="noopener noreferrer">
          راسله على واتساب
        </a>
      </p>

      {r.image_path && (
        imageUrl ? (
          <a href={imageUrl} target="_blank" rel="noopener noreferrer" aria-label="فتح صورة الجهاز بحجم كامل">
            <img
              src={imageUrl}
              alt="صورة الجهاز"
              style={{
                width: "100%",
                maxHeight: 240,
                objectFit: "cover",
                borderRadius: 10,
                border: "1px solid rgba(201,164,92,0.35)",
              }}
            />
          </a>
        ) : (
          <p className="admin__muted" style={{ margin: 0 }}>جاري تحميل الصورة...</p>
        )
      )}

      <dl className="mreq__details">
        <div><dt>الجهاز</dt><dd>{r.device_type}</dd></div>
        <div><dt>الماركة</dt><dd dir="auto">{r.brand || "—"}</dd></div>
        <div className="mreq__full">
          <dt>الموعد المطلوب</dt>
          <dd>{fmtDay(r.preferred_date)} · {SLOT_LABEL[r.time_slot]}</dd>
        </div>
        {r.alt_date && (
          <div className="mreq__full">
            <dt>الموعد البديل</dt>
            <dd>{fmtDay(r.alt_date)} · {SLOT_LABEL[r.alt_slot ?? "any"]}</dd>
          </div>
        )}
        <div className="mreq__full"><dt>العنوان</dt><dd>{r.address}</dd></div>
        <div className="mreq__full"><dt>المشكلة</dt><dd>{r.problem}</dd></div>
        {r.notes && <div className="mreq__full"><dt>ملاحظات العميل</dt><dd>{r.notes}</dd></div>}
      </dl>

      <label className="admin__label" htmlFor={`note-${r.id}`}>ملاحظات الإدارة</label>
      <textarea
        id={`note-${r.id}`}
        rows={2}
        className="admin__input"
        placeholder="اسم الفني، الموعد المتفق عليه، التكلفة..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {note.trim() !== (r.admin_notes ?? "") && (
        <button type="button" className="admin__out mreq__save" onClick={saveNote} disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ الملاحظة"}
        </button>
      )}

      <div className="order-card__actions">
        <label className="mreq__status-label" htmlFor={`st-${r.id}`}>الحالة</label>
        <select
          id={`st-${r.id}`}
          className="admin__input mreq__status"
          value={r.status}
          onChange={(e) => changeStatus(e.target.value as RequestStatus)}
        >
          {(Object.keys(STATUS_LABEL) as RequestStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <button type="button" className="admin__del" onClick={remove}>
          حذف
        </button>
      </div>
    </article>
  );
}

export default function AdminMaintenancePage() {
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>("new");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await getRequests();
      setRequests(list);
      setError("");
      notify();
      const paths = list.map((r) => r.image_path).filter((p): p is string => !!p);
      setUrls(await getImageUrls(paths));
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

  const count = (f: Filter) =>
    f === "all" ? requests.length : requests.filter((r) => r.status === f).length;

  const shown = filter === "all" ? requests : requests.filter((r) => r.status === filter);

  return (
    <>
      <h1 className="admin__title">طلبات الصيانة</h1>

      <div className="orders__bar">
        <div className="orders__filters" role="tablist" aria-label="تصفية طلبات الصيانة">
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

      {error && <p className="admin__error">{error}</p>}

      {loading ? (
        <p className="admin__muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <p className="admin__muted">مفيش طلبات هنا.</p>
      ) : (
        <div className="orders__list">
          {shown.map((r) => (
            <RequestCard
              key={r.id}
              r={r}
              imageUrl={r.image_path ? urls[r.image_path] : undefined}
              onChanged={load}
            />
          ))}
        </div>
      )}
    </>
  );
}
