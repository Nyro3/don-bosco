"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  SERVICE_LABEL,
  deleteReview,
  getAllReviews,
  type Review,
} from "../../../lib/reviews";

// نجوم بسيطة (مش محتاجة ستايل صفحة الآراء)
function MiniStars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`تقييم ${value} من 5`} style={{ letterSpacing: 2, fontSize: 18 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden="true" style={{ color: n <= value ? "#c9a45c" : "rgba(242,242,244,0.25)" }}>
          ★
        </span>
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0); // 0 = الكل
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setReviews(await getAllReviews());
      setError("");
    } catch (e) {
      setError("فشل تحميل الآراء: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(r: Review) {
    if (!confirm(`حذف رأي "${r.name}"؟ مش هتقدر ترجعه.`)) return;
    try {
      await deleteReview(r.id);
      setReviews((prev) => prev.filter((x) => x.id !== r.id));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  const countBy = (n: number) =>
    n === 0 ? reviews.length : reviews.filter((r) => r.rating === n).length;

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return reviews.filter(
      (r) =>
        (rating === 0 || r.rating === rating) &&
        (term === "" ||
          r.name.toLowerCase().includes(term) ||
          r.comment.toLowerCase().includes(term))
    );
  }, [reviews, rating, q]);

  const FILTERS = [0, 5, 4, 3, 2, 1];

  return (
    <>
      <h1 className="admin__title">الآراء</h1>

      <div className="orders__bar">
        <div className="orders__filters" role="tablist" aria-label="تصفية الآراء بالتقييم">
          {FILTERS.map((n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={rating === n}
              className={`orders__filter ${rating === n ? "is-active" : ""}`}
              onClick={() => setRating(n)}
            >
              {n === 0 ? "الكل" : `${n} ★`} ({countBy(n)})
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
        placeholder="ابحث بالاسم أو في نص الرأي..."
        aria-label="بحث في الآراء"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {error && <p className="admin__error">{error}</p>}

      {loading ? (
        <p className="admin__muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <p className="admin__muted">مفيش آراء هنا.</p>
      ) : (
        <div className="orders__list">
          {shown.map((r) => (
            <article key={r.id} className="admin__box order-card">
              <header className="order-card__head">
                <div className="order-card__who">
                  <strong className="order-card__name">{r.name}</strong>
                  <span className="admin__muted">
                    {new Date(r.created_at).toLocaleString("ar-EG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <MiniStars value={r.rating} />
              </header>

              <p className="order-card__line" style={{ overflowWrap: "anywhere" }}>
                {r.comment}
              </p>

              {r.service && (
                <p className="admin__muted" style={{ margin: 0 }}>
                  الخدمة: {SERVICE_LABEL[r.service]}
                </p>
              )}

              <div className="order-card__actions">
                <button type="button" className="admin__del" onClick={() => remove(r)}>
                  حذف الرأي
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
