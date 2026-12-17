"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BRANDS,
  BRAND_OTHER,
  DEVICE_TYPES,
  SLOT_LABEL,
  createRequest,
  uploadRequestImage,
  type TimeSlot,
} from "../lib/maintenance";
import { GOVERNORATES } from "../lib/governorates";
import { TERMS, TERMS_TITLE } from "../lib/maintenance-terms";
import { prepareImage } from "../lib/image";
import { PHONE_RE, normalizePhone } from "../lib/phone";
import "./maintenance.css";

const empty = {
  name: "",
  phone: "",
  governorate: "",
  area: "",
  street: "",
  building: "",
  floor: "",
  apartment: "",
  landmark: "",
  device: "",
  brand: "",
  brandOther: "",
  problem: "",
  date: "",
  slot: "any" as TimeSlot,
  altDate: "",
  altSlot: "any" as TimeSlot,
  notes: "",
  terms: false,
};

export default function MaintenanceForm() {
  const [f, setF] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [today, setToday] = useState(""); // أقل تاريخ مسموح (بيتحسب في المتصفح)
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    setToday(d.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = <K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) =>
    setF((prev) => ({ ...prev, [key]: value }));

  function clearFile() {
    setFile(null);
    setFileKey((k) => k + 1);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const phone = normalizePhone(f.phone);
    const brand = f.brand === BRAND_OTHER ? f.brandOther.trim() : f.brand;

    if (f.name.trim().length < 2) return setError("اكتب اسمك");
    if (!PHONE_RE.test(phone)) return setError("رقم الموبايل غير صحيح");
    if (!f.governorate) return setError("اختار المحافظة");
    if (f.area.trim().length < 2) return setError("اكتب المنطقة أو المدينة");
    if (f.street.trim().length < 2) return setError("اكتب اسم الشارع");
    if (!f.building.trim()) return setError("اكتب رقم العمارة");
    if (!f.device) return setError("اختار نوع الجهاز");
    if (!f.brand) return setError("اختار الماركة");
    if (f.brand === BRAND_OTHER && brand.length < 2) return setError("اكتب اسم الماركة");
    if (f.problem.trim().length < 5) return setError("اوصف المشكلة (5 حروف على الأقل)");
    if (!f.date) return setError("اختار تاريخ الزيارة");
    if (today && f.date < today) return setError("تاريخ الزيارة لازم يكون من النهارده وطالع");
    if (f.altDate) {
      if (today && f.altDate < today) return setError("المعاد البديل لازم يكون من النهارده وطالع");
      if (f.altDate === f.date && f.altSlot === f.slot) {
        return setError("المعاد البديل لازم يكون مختلف عن المعاد الأول");
      }
    }
    if (!file) return setError("ارفع صورة للجهاز");
    if (!f.terms) return setError("لازم توافق على الشروط والأحكام الأول");

    // نجمّع خانات العنوان في عنوان واحد
    const address = [
      f.governorate,
      f.area.trim(),
      f.street.trim(),
      `عمارة ${f.building.trim()}`,
      f.floor.trim() && `الدور ${f.floor.trim()}`,
      f.apartment.trim() && `شقة ${f.apartment.trim()}`,
      f.landmark.trim() && `علامة مميزة: ${f.landmark.trim()}`,
    ]
      .filter(Boolean)
      .join("، ");

    setSending(true);

    // صورة الجهاز (إجباري)
    let imagePath: string | null = null;
    if (file) {
      try {
        const blob = await prepareImage(file);
        const up = await uploadRequestImage(blob);
        if (up.error || !up.path) {
          console.error("uploadRequestImage:", up.error);
          setSending(false);
          return setError("مقدرناش نرفع الصورة، جرّب صورة تانية أو ابعت الطلب من غيرها");
        }
        imagePath = up.path;
      } catch (err) {
        setSending(false);
        return setError((err as Error).message);
      }
    }

    const err = await createRequest({
      customer_name: f.name.trim(),
      phone,
      address,
      device_type: f.device,
      brand: brand || null,
      problem: f.problem.trim(),
      preferred_date: f.date,
      time_slot: f.slot,
      alt_date: f.altDate || null,
      alt_slot: f.altDate ? f.altSlot : null,
      image_path: imagePath,
      notes: f.notes.trim() || null,
      accepted_terms: true,
    });
    setSending(false);

    if (err) {
      console.error("createRequest:", err);
      return setError("حصلت مشكلة وإحنا بنبعت الطلب، حاول تاني");
    }

    setF(empty);
    clearFile();
    setDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (done) {
    return (
      <section className="maint__section">
        <div className="maint__box maint__success">
          <p className="maint__success-icon" aria-hidden="true">✓</p>
          <h2 className="maint__success-title">تم استلام طلب الصيانة</h2>
          <p className="maint__text">
            هنتواصل معاك قريب على رقمك لتأكيد موعد الزيارة.
          </p>
          <button type="button" className="maint__btn" onClick={() => setDone(false)}>
            طلب صيانة جديد
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="maint__section">
      <form className="maint__form" onSubmit={submit}>
        {/* ===== بياناتك ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">بياناتك</h2>
          <div className="maint__grid">
            <div className="maint__field">
              <label htmlFor="m-name">الاسم</label>
              <input id="m-name" className="maint__input" value={f.name}
                     onChange={(e) => set("name", e.target.value)} autoComplete="name" required />
            </div>

            <div className="maint__field">
              <label htmlFor="m-phone">رقم الموبايل</label>
              <input id="m-phone" type="tel" inputMode="tel" dir="ltr" className="maint__input"
                     placeholder="01xxxxxxxxx" value={f.phone}
                     onChange={(e) => set("phone", e.target.value)} autoComplete="tel" required />
            </div>
          </div>
        </div>

        {/* ===== العنوان ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">العنوان</h2>
          <div className="maint__grid">
            <div className="maint__field">
              <label htmlFor="m-gov">المحافظة</label>
              <select id="m-gov" className="maint__input" value={f.governorate}
                      onChange={(e) => set("governorate", e.target.value)}
                      autoComplete="address-level1" required>
                <option value="">اختار...</option>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="maint__field">
              <label htmlFor="m-area">المدينة / المنطقة</label>
              <input id="m-area" className="maint__input" maxLength={50}
                     placeholder="مثال: مدينة نصر، فيصل، المعادي"
                     value={f.area} onChange={(e) => set("area", e.target.value)}
                     autoComplete="address-level2" required />
            </div>

            <div className="maint__field maint__field--full">
              <label htmlFor="m-street">الشارع</label>
              <input id="m-street" className="maint__input" maxLength={70}
                     value={f.street} onChange={(e) => set("street", e.target.value)}
                     autoComplete="address-line1" required />
            </div>

            <div className="maint__row3 maint__field--full">
              <div className="maint__field">
                <label htmlFor="m-building">رقم العمارة</label>
                <input id="m-building" className="maint__input" maxLength={15}
                       value={f.building} onChange={(e) => set("building", e.target.value)} required />
              </div>

              <div className="maint__field">
                <label htmlFor="m-floor">الدور</label>
                <input id="m-floor" className="maint__input" maxLength={8}
                       value={f.floor} onChange={(e) => set("floor", e.target.value)} />
              </div>

              <div className="maint__field">
                <label htmlFor="m-apt">رقم الشقة</label>
                <input id="m-apt" className="maint__input" maxLength={8}
                       value={f.apartment} onChange={(e) => set("apartment", e.target.value)} />
              </div>
            </div>

            <div className="maint__field maint__field--full">
              <label htmlFor="m-landmark">علامة مميزة (اختياري)</label>
              <input id="m-landmark" className="maint__input" maxLength={60}
                     placeholder="مثال: بجوار مسجد التعاون، أمام صيدلية..."
                     value={f.landmark} onChange={(e) => set("landmark", e.target.value)} />
            </div>
          </div>
        </div>

        {/* ===== الجهاز والعطل ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">الجهاز والعطل</h2>
          <div className="maint__grid">
            <div className="maint__field">
              <label htmlFor="m-device">نوع الجهاز</label>
              <select id="m-device" className="maint__input" value={f.device}
                      onChange={(e) => set("device", e.target.value)} required>
                <option value="">اختار...</option>
                {DEVICE_TYPES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="maint__field">
              <label htmlFor="m-brand">الماركة</label>
              <select id="m-brand" className="maint__input" dir="ltr" value={f.brand}
                      onChange={(e) => set("brand", e.target.value)} required>
                <option value="">اختار...</option>
                {BRANDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
                <option value={BRAND_OTHER}>{BRAND_OTHER}</option>
              </select>
            </div>

            {f.brand === BRAND_OTHER && (
              <div className="maint__field maint__field--full">
                <label htmlFor="m-brand-other">اكتب اسم الماركة</label>
                <input id="m-brand-other" className="maint__input" value={f.brandOther}
                       onChange={(e) => set("brandOther", e.target.value)} required />
              </div>
            )}

            <div className="maint__field maint__field--full">
              <label htmlFor="m-problem">المشكلة اللي في الجهاز</label>
              <textarea id="m-problem" rows={4} className="maint__input"
                        placeholder="اوصف العطل: بيعمل إيه؟ من إمتى؟ ظهرت أصوات أو أكواد خطأ؟"
                        value={f.problem} onChange={(e) => set("problem", e.target.value)} required />
            </div>

            <div className="maint__field maint__field--full">
              <label htmlFor="m-image">صورة للجهاز</label>
              <input key={fileKey} id="m-image" type="file" accept="image/*"
                     className="maint__input maint__file"
                     onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
              <span className="maint__hint">
                صورة واضحة للجهاز أو للعطل بتساعدنا نجهّز القطع المناسبة قبل الزيارة.
              </span>
              {preview && (
                <div className="maint__preview">
                  <img src={preview} alt="معاينة صورة الجهاز" />
                  <button type="button" className="maint__link" onClick={clearFile}>
                    إزالة الصورة
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== الموعد ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">موعد الزيارة</h2>
          <div className="maint__grid">
            <div className="maint__field">
              <label htmlFor="m-date">التاريخ المناسب</label>
              <input id="m-date" type="date" className="maint__input" min={today || undefined}
                     value={f.date} onChange={(e) => set("date", e.target.value)} required />
            </div>

            <div className="maint__field">
              <label htmlFor="m-slot">الفترة المناسبة</label>
              <select id="m-slot" className="maint__input" value={f.slot}
                      onChange={(e) => set("slot", e.target.value as TimeSlot)}>
                {(Object.keys(SLOT_LABEL) as TimeSlot[]).map((s) => (
                  <option key={s} value={s}>{SLOT_LABEL[s]}</option>
                ))}
              </select>
            </div>

            <div className="maint__field">
              <label htmlFor="m-alt-date">معاد بديل (اختياري)</label>
              <input id="m-alt-date" type="date" className="maint__input" min={today || undefined}
                     value={f.altDate} onChange={(e) => set("altDate", e.target.value)} />
            </div>

            <div className="maint__field">
              <label htmlFor="m-alt-slot">الفترة في المعاد البديل</label>
              <select id="m-alt-slot" className="maint__input" value={f.altSlot}
                      disabled={!f.altDate}
                      onChange={(e) => set("altSlot", e.target.value as TimeSlot)}>
                {(Object.keys(SLOT_LABEL) as TimeSlot[]).map((s) => (
                  <option key={s} value={s}>{SLOT_LABEL[s]}</option>
                ))}
              </select>
            </div>

            <div className="maint__field maint__field--full">
              <label htmlFor="m-notes">ملاحظات أو متطلبات إضافية (اختياري)</label>
              <textarea id="m-notes" rows={3} className="maint__input"
                        placeholder="مثال: فيه عربية بتركن قدام العمارة، أو في الدور الخامس من غير أسانسير"
                        value={f.notes} onChange={(e) => set("notes", e.target.value)} />
            </div>
          </div>
        </div>

        {/* ===== الشروط والأحكام (ظاهرة بالكامل) ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">{TERMS_TITLE}</h2>

          <ol className="maint__terms-list">
            {TERMS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>

          <div className="maint__terms">
            <input id="m-terms" type="checkbox" checked={f.terms}
                   onChange={(e) => set("terms", e.target.checked)} />
            <label htmlFor="m-terms">قرأت الشروط والأحكام وأوافق عليها</label>
          </div>
        </div>

        {error && <p className="maint__error" role="alert">{error}</p>}

        <button type="submit" className="maint__btn" disabled={sending}>
          {sending ? "جاري الإرسال..." : "إرسال طلب الصيانة"}
        </button>
      </form>
    </section>
  );
}
