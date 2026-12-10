"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getReviews, type Review } from "../lib/reviews";
import ReviewCard, { Stars } from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import "./reviews.css";

const MARQUEE_MIN = 6; // من العدد ده يشتغل الشريط المتحرك
const ITEM_W = 364;    // عرض الكارت + المسافة (px) لازم يطابق الـ CSS
const SPEED = 55;      // سرعة الحركة (px في الثانية)

// لو المستخدم مفعّل "تقليل الحركة" منعرضش شريط متحرك
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

function MarqueeRow({
  items,
  reverse,
  label,
  highlightId,
}: {
  items: Review[];
  reverse?: boolean;
  label: string;
  highlightId: string | null;
}) {
  // نكرر الصف لحد ما يغطي الشاشة، وبعدين نضاعفه عشان اللفة تبقى متصلة
  const reps = Math.max(1, Math.ceil(6 / items.length));
  const copies = reps * 2;
  const width = items.length * reps * ITEM_W;
  const duration = Math.max(20, Math.round(width / SPEED));

  return (
    <div className="rv-marquee" role="region" aria-label={label}>
      <div
        className={`rv-marquee__track ${reverse ? "rv-marquee__track--reverse" : ""}`}
        style={{ ["--dur" as string]: `${duration}s` }}
      >
        {Array.from({ length: copies }).flatMap((_, c) =>
          items.map((r, i) => (
            <div
              key={`${c}-${r.id}`}
              className="rv-marquee__item"
              aria-hidden={c > 0 ? true : undefined}
            >
              <ReviewCard
                review={r}
                index={i}
                instant
                marquee
                highlight={c === 0 && r.id === highlightId}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function ReviewsBoard() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const [showAll, setShowAll] = useState(false); // عرض الكل بدل الشريط
  const reduced = useReducedMotion();

  const load = useCallback(async () => {
    try {
      setReviews(await getReviews());
      setError("");
    } catch {
      setError("مقدرناش نحمّل الآراء دلوقتي، حدّث الصفحة وجرب تاني.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const stats = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((s, r) => s + r.rating, 0);
    const avg = sum / reviews.length;
    return { avg: avg.toFixed(1), rounded: Math.round(avg), count: reviews.length };
  }, [reviews]);

  const canMarquee = reviews.length >= MARQUEE_MIN && !reduced;
  const useMarquee = canMarquee && !showAll;

  const row1 = useMemo(() => reviews.filter((_, i) => i % 2 === 0), [reviews]);
  const row2 = useMemo(() => reviews.filter((_, i) => i % 2 === 1), [reviews]);

  return (
    <main className="rv" dir="rtl">
      {/* ===== Hero + زرار شاركنا رأيك ===== */}
      <section className="rv__hero">
        <p className="rv__eyebrow">آراء العملاء</p>
        <h1 className="rv__title">اللي بيقوله عملاؤنا</h1>
        <p className="rv__lead">
          رأيك بيفرق معانا وبيساعد غيرك يختار صح. احكيلنا عن تجربتك.
        </p>

        {stats && (
          <div className="rv__stats">
            <strong className="rv__avg">{stats.avg}</strong>
            <Stars value={stats.rounded} />
            <span className="rv__count">({stats.count} رأي)</span>
          </div>
        )}

        <button type="button" className="rv__cta" onClick={() => setOpen(true)}>
          شاركنا رأيك
        </button>
      </section>

      {toast && (
        <p className="rv__toast" role="status">
          شكرًا على رأيك، وصلنا وظهر في الصفحة.
        </p>
      )}

      {error && <p className="rv__error">{error}</p>}

      {/* ===== زرار التبديل بين الشريط المتحرك وعرض الكل ===== */}
      {canMarquee && (
        <div className="rv__switch">
          <button
            type="button"
            className="rv__toggle"
            aria-pressed={showAll}
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? "عرض متحرك" : "عرض الكل"}
          </button>
        </div>
      )}

      {/* ===== الآراء ===== */}
      {loading ? (
        <section className="rv__section" aria-hidden="true">
          <div className="rv__grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rv-skeleton" />
            ))}
          </div>
        </section>
      ) : reviews.length === 0 && !error ? (
        <section className="rv__section">
          <div className="rv__empty">
            <p>لسه مفيش آراء. كن أول واحد يشاركنا رأيه!</p>
            <button type="button" className="rv__cta rv__cta--small" onClick={() => setOpen(true)}>
              اكتب رأيك
            </button>
          </div>
        </section>
      ) : useMarquee ? (
        <section className="rv__marquee-wrap" aria-label="آراء العملاء">
          <MarqueeRow items={row1} label="آراء العملاء، الصف الأول" highlightId={highlightId} />
          <MarqueeRow items={row2} reverse label="آراء العملاء، الصف الثاني" highlightId={highlightId} />
        </section>
      ) : (
        <section className="rv__section" aria-live="polite">
          <div className="rv__grid">
            {reviews.map((r, i) => (
              <ReviewCard key={r.id} review={r} index={i} highlight={r.id === highlightId} />
            ))}
          </div>
        </section>
      )}

      <ReviewForm
        open={open}
        onClose={() => setOpen(false)}
        onCreated={(r) => {
          setReviews((prev) => [r, ...prev]);
          setHighlightId(r.id);
          setToast(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </main>
  );
}
