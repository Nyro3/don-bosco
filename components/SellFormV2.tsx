"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BRANDS, BRAND_OTHER } from "../lib/maintenance";
import { GOVERNORATES } from "../lib/governorates";
import { prepareImage } from "../lib/image";
import { PHONE_RE, normalizePhone } from "../lib/phone";
import { useAuth } from "../lib/auth-context";
import {
  AGE_LABEL,
  CONDITION_LABEL,
  DEVICE_OTHER,
  MAX_IMAGES,
  SELL_DEVICE_TYPES,
  createSale,
  uploadSaleImage,
  type AgeRange,
  type DeviceCondition,
} from "../lib/sell";
import "./maintenance.css"; // نفس ستايل الفورم
import "./sell.css";

type Img = { id: string; file: File; url: string };

const empty = {
  name: "",
  phone: "",
  governorate: "",
  area: "",
  device: "",
  deviceOther: "",
  brand: "",
  brandOther: "",
  model: "",
  age: "" as AgeRange | "",
  condition: "" as DeviceCondition | "",
  specs: "",
  price: "",
  description: "",
};

export default function SellForm() {
  const { user, profile } = useAuth();
  const [f, setF] = useState(empty);
  const [images, setImages] = useState<Img[]>([]);
  const imagesRef = useRef<Img[]>([]);
  const [fileKey, setFileKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  imagesRef.current = images;

  // لو العميل مسجّل دخول: عبّي الاسم والموبايل من حسابه
  useEffect(() => {
    if (!profile) return;
    setF((prev) => ({
      ...prev,
      name: prev.name || profile.full_name || "",
      phone: prev.phone || profile.phone || "",
    }));
  }, [profile]);

  // نظّف روابط المعاينة لما الصفحة تتقفل
  useEffect(() => {
    return () => imagesRef.current.forEach((i) => URL.revokeObjectURL(i.url));
  }, []);

  const set = <K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) =>
    setF((prev) => ({ ...prev, [key]: value }));

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError("");
    const incoming = Array.from(list).filter((file) => file.type.startsWith("image/"));
    if (incoming.length < list.length) setError("بعض الملفات مش صور وتم تجاهلها");

    const room = MAX_IMAGES - images.length;
    const fresh = incoming
      .filter((file) => !images.some((i) => i.file.name === file.name && i.file.size === file.size))
      .slice(0, Math.max(0, room));
    if (incoming.length > room) setError(`الحد الأقصى ${MAX_IMAGES} صور`);

    const added = fresh.map((file) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }));
    setImages([...images, ...added]);
    setFileKey((k) => k + 1); // عشان نقدر نختار نفس الصورة تاني
  }

  function removeImage(id: string) {
    const img = images.find((i) => i.id === id);
    if (img) URL.revokeObjectURL(img.url);
    setImages(images.filter((i) => i.id !== id));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const phone = normalizePhone(f.phone);
    const deviceType = f.device === DEVICE_OTHER ? f.deviceOther.trim() : f.device;
    const brand = f.brand === BRAND_OTHER ? f.brandOther.trim() : f.brand;
    const price = f.price.trim() === "" ? null : Number(f.price);

    if (f.name.trim().length < 2) return setError("اكتب اسمك");
    if (!PHONE_RE.test(phone)) return setError("رقم الموبايل غير صحيح");
    if (!f.governorate) return setError("اختار المحافظة");
    if (f.area.trim().length < 2) return setError("اكتب المدينة أو المنطقة");
    if (!f.device) return setError("اختار نوع الجهاز");
    if (deviceType.length < 2) return setError("اكتب نوع الجهاز");
    if (!f.brand) return setError("اختار الماركة");
    if (f.brand === BRAND_OTHER && brand.length < 2) return setError("اكتب اسم الماركة");
    if (!f.condition) return setError("اختار حالة الجهاز");
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      return setError("السعر المطلوب غير صحيح");
    }
    if (images.length < 1) return setError("ارفع صورة واحدة على الأقل للجهاز");

    setSending(true);

    // رفع الصور (بعد تصغيرها)
    let paths: string[] = [];
    try {
      const results = await Promise.all(
        images.map(async ({ file }) => {
          const blob = await prepareImage(file);
          const up = await uploadSaleImage(blob);
          if (up.error || !up.path) {
            console.error("uploadSaleImage:", up.error);
            throw new Error("فشل رفع إحدى الصور، جرّب تاني");
          }
          return up.path;
        })
      );
      paths = results;
    } catch (err) {
      setSending(false);
      return setError((err as Error).message);
    }

    const err = await createSale({
      user_id: user?.id ?? null,
      seller_name: f.name.trim(),
      phone,
      governorate: f.governorate,
      area: f.area.trim(),
      device_type: deviceType,
      brand: brand || null,
      model: f.model.trim() || null,
      age_range: f.age || null,
      device_condition: f.condition as DeviceCondition,
      specs: f.specs.trim() || null,
      asking_price: price,
      description: f.description.trim() || null,
      image_paths: paths,
    });
    setSending(false);

    if (err) {
      console.error("createSale:", err);
      return setError("حصلت مشكلة وإحنا بنبعت بيانات الجهاز، حاول تاني");
    }

    images.forEach((i) => URL.revokeObjectURL(i.url));
    setImages([]);
    setF(empty);
    setDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (done) {
    return (
      <section className="maint__section">
        <div className="maint__box maint__success">
          <p className="maint__success-icon" aria-hidden="true">✓</p>
          <h2 className="maint__success-title">وصلتنا بيانات جهازك</h2>
          <p className="maint__text">
            هنراجع الصور والبيانات ونتواصل معاك على رقمك بعرض السعر.
          </p>
          <button type="button" className="maint__btn" onClick={() => setDone(false)}>
            بيع جهاز تاني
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
              <label htmlFor="s-name">الاسم</label>
              <input id="s-name" className="maint__input" value={f.name}
                     onChange={(e) => set("name", e.target.value)} autoComplete="name" required />
            </div>

            <div className="maint__field">
              <label htmlFor="s-phone">رقم الموبايل</label>
              <input id="s-phone" type="tel" inputMode="tel" dir="ltr" className="maint__input"
                     placeholder="01xxxxxxxxx" value={f.phone}
                     onChange={(e) => set("phone", e.target.value)} autoComplete="tel" required />
            </div>

            <div className="maint__field">
              <label htmlFor="s-gov">المحافظة</label>
              <select id="s-gov" className="maint__input" value={f.governorate}
                      onChange={(e) => set("governorate", e.target.value)} required>
                <option value="">اختار...</option>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="maint__field">
              <label htmlFor="s-area">المدينة / المنطقة</label>
              <input id="s-area" className="maint__input" maxLength={50}
                     placeholder="مثال: مدينة نصر، فيصل"
                     value={f.area} onChange={(e) => set("area", e.target.value)} required />
            </div>
          </div>
        </div>

        {/* ===== بيانات الجهاز ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">بيانات الجهاز</h2>
          <div className="maint__grid">
            <div className="maint__field">
              <label htmlFor="s-device">نوع الجهاز</label>
              <select id="s-device" className="maint__input" value={f.device}
                      onChange={(e) => set("device", e.target.value)} required>
                <option value="">اختار...</option>
                {SELL_DEVICE_TYPES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
                <option value={DEVICE_OTHER}>{DEVICE_OTHER}</option>
              </select>
            </div>

            {f.device === DEVICE_OTHER ? (
              <div className="maint__field">
                <label htmlFor="s-device-other">اكتب نوع الجهاز</label>
                <input id="s-device-other" className="maint__input" maxLength={60}
                       value={f.deviceOther} onChange={(e) => set("deviceOther", e.target.value)} required />
              </div>
            ) : (
              <div className="maint__field">
                <label htmlFor="s-brand">الماركة</label>
                <select id="s-brand" className="maint__input" dir="ltr" value={f.brand}
                        onChange={(e) => set("brand", e.target.value)} required>
                  <option value="">اختار...</option>
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                  <option value={BRAND_OTHER}>{BRAND_OTHER}</option>
                </select>
              </div>
            )}

            {f.device === DEVICE_OTHER && (
              <div className="maint__field">
                <label htmlFor="s-brand2">الماركة</label>
                <select id="s-brand2" className="maint__input" dir="ltr" value={f.brand}
                        onChange={(e) => set("brand", e.target.value)} required>
                  <option value="">اختار...</option>
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                  <option value={BRAND_OTHER}>{BRAND_OTHER}</option>
                </select>
              </div>
            )}

            {f.brand === BRAND_OTHER && (
              <div className="maint__field">
                <label htmlFor="s-brand-other">اكتب اسم الماركة</label>
                <input id="s-brand-other" className="maint__input" maxLength={60}
                       value={f.brandOther} onChange={(e) => set("brandOther", e.target.value)} required />
              </div>
            )}

            <div className="maint__field">
              <label htmlFor="s-model">الموديل (اختياري)</label>
              <input id="s-model" className="maint__input" maxLength={60} dir="auto"
                     value={f.model} onChange={(e) => set("model", e.target.value)} />
            </div>

            <div className="maint__field">
              <label htmlFor="s-age">عمر الجهاز (اختياري)</label>
              <select id="s-age" className="maint__input" value={f.age}
                      onChange={(e) => set("age", e.target.value as AgeRange | "")}>
                <option value="">اختار...</option>
                {(Object.keys(AGE_LABEL) as AgeRange[]).map((a) => (
                  <option key={a} value={a}>{AGE_LABEL[a]}</option>
                ))}
              </select>
            </div>

            <div className="maint__field">
              <label htmlFor="s-specs">المواصفات (اختياري)</label>
              <input id="s-specs" className="maint__input" maxLength={100}
                     placeholder="مثال: 10 كيلو، 1.5 حصان، 18 قدم"
                     value={f.specs} onChange={(e) => set("specs", e.target.value)} />
            </div>

            <fieldset className="maint__field maint__field--full maint__choices">
              <legend>حالة الجهاز</legend>
              {(Object.keys(CONDITION_LABEL) as DeviceCondition[]).map((c) => (
                <label key={c} className={`maint__choice ${f.condition === c ? "is-active" : ""}`}>
                  <input type="radio" name="condition" value={c} checked={f.condition === c}
                         onChange={() => set("condition", c)} />
                  {CONDITION_LABEL[c]}
                </label>
              ))}
            </fieldset>

            <div className="maint__field">
              <label htmlFor="s-price">السعر المطلوب بالجنيه (اختياري)</label>
              <input id="s-price" type="number" min="0" inputMode="numeric" className="maint__input"
                     value={f.price} onChange={(e) => set("price", e.target.value)} />
              <span className="maint__hint">سيبه فاضي لو عايزنا نقترح سعر بعد المعاينة.</span>
            </div>

            <div className="maint__field maint__field--full">
              <label htmlFor="s-desc">وصف إضافي أو عيوب (اختياري)</label>
              <textarea id="s-desc" rows={3} className="maint__input" maxLength={1000}
                        placeholder="مثال: بحالة ممتازة، اتصلح مرة واحدة، فيه خدش بسيط على الباب..."
                        value={f.description} onChange={(e) => set("description", e.target.value)} />
            </div>
          </div>
        </div>

        {/* ===== الصور ===== */}
        <div className="maint__box">
          <h2 className="maint__box-title">صور الجهاز</h2>
          <p className="maint__hint" style={{ margin: "0 0 12px" }}>
            ارفع صورة واحدة على الأقل (لحد {MAX_IMAGES} صور): الجهاز من قدام ومن الجنب، وأي عيوب لو موجودة.
            ({images.length} / {MAX_IMAGES})
          </p>

          <div className="sell__images">
            {images.map((img, i) => (
              <div key={img.id} className="sell__thumb">
                <img src={img.url} alt={`صورة الجهاز رقم ${i + 1}`} />
                {i === 0 && <span className="sell__main-tag">الرئيسية</span>}
                <button type="button" className="sell__thumb-remove"
                        aria-label={`حذف الصورة رقم ${i + 1}`}
                        onClick={() => removeImage(img.id)}>
                  ✕
                </button>
              </div>
            ))}

            {images.length < MAX_IMAGES && (
              <>
                <input key={fileKey} id="s-images" type="file" accept="image/*" multiple
                       className="sell__file"
                       onChange={(e) => addFiles(e.target.files)} />
                <label htmlFor="s-images" className="sell__add">
                  <span aria-hidden="true" className="sell__add-plus">+</span>
                  إضافة صور
                </label>
              </>
            )}
          </div>
        </div>

        {error && <p className="maint__error" role="alert">{error}</p>}

        <button type="submit" className="maint__btn" disabled={sending}>
          {sending ? "جاري رفع الصور والإرسال..." : "إرسال بيانات الجهاز"}
        </button>
      </form>
    </section>
  );
}
