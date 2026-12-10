"use client";

import { useEffect, useRef, useState } from "react";
import { SERVICE_LABEL, type Review } from "../lib/reviews";

export function Stars({ value }: { value: number }) {
  return (
    <span className="rv-stars" role="img" aria-label={`تقييم ${value} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= value ? "is-on" : ""} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

type Props = {
  review: Review;
  index: number;
  highlight?: boolean;
  instant?: boolean; // ظاهر على طول (بيستخدمه الشريط المتحرك)
  marquee?: boolean; // شكل الكارت داخل الشريط
};

export default function ReviewCard({ review, index, highlight, instant, marquee }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(!!instant);

  // الكارت يظهر بحركة لما يدخل الشاشة (في عرض الشبكة)
  useEffect(() => {
    if (instant) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [instant]);

  const initial = Array.from(review.name.trim())[0] ?? "؟";
  const date = new Date(review.created_at).toLocaleDateString("ar-EG", {
    month: "long",
    year: "numeric",
  });

  return (
    <article
      ref={ref}
      className={`rv-card ${visible ? "is-visible" : ""} ${highlight ? "is-new" : ""} ${
        marquee ? "rv-card--marquee" : ""
      }`}
      style={{ ["--d" as string]: `${(index % 6) * 80}ms` }}
    >
      <header className="rv-card__head">
        <span className="rv-card__avatar" aria-hidden="true">{initial}</span>
        <div className="rv-card__who">
          <strong className="rv-card__name">{review.name}</strong>
          <span className="rv-card__date">{date}</span>
        </div>
      </header>

      <Stars value={review.rating} />

      <p className="rv-card__text">{review.comment}</p>

      {review.service && (
        <span className="rv-card__tag">{SERVICE_LABEL[review.service]}</span>
      )}
    </article>
  );
}
