"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  RATING_LABEL,
  SERVICE_LABEL,
  createReview,
  type Review,
  type ReviewService,
} from "../lib/reviews";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (r: Review) => void;
};

const COOLDOWN_KEY = "review-last-sent";
const COOLDOWN_MS = 5 * 60 * 1000;

export default function ReviewForm({ open, onClose, onCreated }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [service, setService] = useState<ReviewService | "">("");
  const [comment, setComment] = useState("");
  const [trap, setTrap] = useState(""); // حقل مخفي للبوتات
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // افتح/اقفل الـ dialog حسب الحالة
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (trap) return onClose(); // بوت: اتجاهله بهدوء
    if (name.trim().length < 2) return setError("اكتب اسمك");
    if (rating < 1) return setError("اختار تقييمك بالنجوم");
    if (comment.trim().length < 5) return setError("اكتب رأيك (5 حروف على الأقل)");

    try {
      const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      if (Date.now() - last < COOLDOWN_MS) {
        return setError("بعتّ رأيك من شوية، جرّب بعد كام دقيقة");
      }
    } catch {}

    setSending(true);
    const { review, error: err } = await createReview({
      name: name.trim(),
      rating,
      comment: comment.trim(),
      service: service || null,
    });
    setSending(false);

    if (err || !review) {
      console.error("createReview:", err);
      return setError("حصلت مشكلة وإحنا بنبعت رأيك، حاول تاني");
    }

    try {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {}

    setName("");
    setRating(0);
    setService("");
    setComment("");
    onCreated(review);
    onClose();
  }

  const shown = hover || rating;

  return (
    <dialog
      ref={dialogRef}
      className="rv-dialog"
      dir="rtl"
      aria-labelledby="rv-form-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form className="rv-form" onSubmit={submit}>
        <div className="rv-form__head">
          <h2 id="rv-form-title" className="rv-form__title">شاركنا رأيك</h2>
          <button type="button" className="rv-form__close" onClick={onClose} aria-label="إغلاق">
            ✕
          </button>
        </div>

        <label className="rv-form__label" htmlFor="rv-name">الاسم</label>
        <input id="rv-name" className="rv-form__input" value={name} maxLength={60}
               onChange={(e) => setName(e.target.value)} autoComplete="name" required />

        <span className="rv-form__label" id="rv-rate-label">تقييمك</span>
        <div className="rv-rate" role="radiogroup" aria-labelledby="rv-rate-label">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} من 5`}
              className={`rv-rate__star ${n <= shown ? "is-on" : ""}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
          <span className="rv-rate__text" aria-live="polite">{RATING_LABEL[shown]}</span>
        </div>

        <label className="rv-form__label" htmlFor="rv-service">اتعاملت معانا في (اختياري)</label>
        <select id="rv-service" className="rv-form__input" value={service}
                onChange={(e) => setService(e.target.value as ReviewService | "")}>
          <option value="">اختار...</option>
          {(Object.keys(SERVICE_LABEL) as ReviewService[]).map((s) => (
            <option key={s} value={s}>{SERVICE_LABEL[s]}</option>
          ))}
        </select>

        <label className="rv-form__label" htmlFor="rv-comment">رأيك</label>
        <textarea id="rv-comment" rows={4} maxLength={500} className="rv-form__input"
                  placeholder="احكيلنا عن تجربتك..." value={comment}
                  onChange={(e) => setComment(e.target.value)} required />
        <span className="rv-form__count">{comment.length} / 500</span>

        {/* حقل مخفي: البشر مش بيملوه */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
               className="rv-form__trap" value={trap} onChange={(e) => setTrap(e.target.value)} />

        {error && <p className="rv-form__error" role="alert">{error}</p>}

        <button type="submit" className="rv-form__btn" disabled={sending}>
          {sending ? "جاري الإرسال..." : "إرسال الرأي"}
        </button>
      </form>
    </dialog>
  );
}
