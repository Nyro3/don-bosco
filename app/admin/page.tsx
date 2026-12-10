"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { BUCKET, getProducts, type Product, type Category } from "../../lib/products";
import { percentOff, type PriceTier } from "../../lib/pricing";
import type { ProductOption } from "../../lib/options";

const LABEL: Record<Category, string> = {
  appliance: "جهاز",
  accessory: "إكسسوار",
};

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_TIERS = 5;
const MAX_GROUPS = 4;  // أقصى عدد أنواع خيارات للمنتج
const MAX_VALUES = 12; // أقصى عدد قيم في كل نوع

type OptGroup = { name: string; values: string[]; draft: string };

// أنواع جاهزة للاختيار السريع (الاسم بيتعدل براحتك)
const PRESETS: { label: string; name: string }[] = [
  { label: "+ لون", name: "اللون" },
  { label: "+ موديل", name: "الموديل" },
  { label: "+ شكل", name: "الشكل" },
  { label: "+ خيار آخر", name: "" },
];

type DiscountMode = "none" | "quantity" | "sale";
type TierRow = { qty: string; price: string };

const MODE_LABEL: Record<DiscountMode, string> = {
  none: "بدون خصم",
  quantity: "خصم كميات",
  sale: "خصم عادي",
};

const fmt = (n: number) => n.toLocaleString("en-US");

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<Category>("appliance");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [specs, setSpecs] = useState("");
  const [mode, setMode] = useState<DiscountMode>("none");
  const [salePrice, setSalePrice] = useState("");
  const [tiers, setTiers] = useState<TierRow[]>([{ qty: "2", price: "" }]);
  const [groups, setGroups] = useState<OptGroup[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null); // المنتج اللي بيتعدّل دلوقتي
  const [currentImage, setCurrentImage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setProducts(await getProducts());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const basePrice = price.trim() === "" ? null : Number(price);
  const saleNum = salePrice.trim() === "" ? null : Number(salePrice);
  const salePct =
    basePrice !== null && saleNum !== null && Number.isFinite(basePrice) &&
    Number.isFinite(saleNum) && basePrice > 0 && saleNum >= 0 && saleNum < basePrice
      ? percentOff(basePrice, saleNum)
      : null;

  function updateTier(i: number, patch: Partial<TierRow>) {
    setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  }

  function addTier() {
    setTiers((prev) => {
      const last = Number(prev[prev.length - 1]?.qty);
      return [...prev, { qty: Number.isFinite(last) ? String(last + 1) : "", price: "" }];
    });
  }

  function addGroup(name = "") {
    setGroups((prev) =>
      prev.length >= MAX_GROUPS ? prev : [...prev, { name, values: [], draft: "" }]
    );
  }

  function updateGroup(i: number, patch: Partial<OptGroup>) {
    setGroups((prev) => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }

  function addValue(i: number) {
    setGroups((prev) =>
      prev.map((g, idx) => {
        if (idx !== i) return g;
        const v = g.draft.trim();
        if (!v) return g;
        const dup = g.values.some((x) => x.toLowerCase() === v.toLowerCase());
        if (dup || g.values.length >= MAX_VALUES) return { ...g, draft: "" };
        return { ...g, values: [...g.values, v], draft: "" };
      })
    );
  }

  function removeValue(i: number, v: string) {
    setGroups((prev) =>
      prev.map((g, idx) => (idx === i ? { ...g, values: g.values.filter((x) => x !== v) } : g))
    );
  }

  // تفريغ الفورم (بعد الحفظ أو إلغاء التعديل)
  function resetForm() {
    setEditingId(null);
    setCurrentImage(null);
    setName("");
    setPrice("");
    setSpecs("");
    setMode("none");
    setSalePrice("");
    setTiers([{ qty: "2", price: "" }]);
    setGroups([]);
    setFile(null);
    setFileKey((k) => k + 1);
  }

  // تحميل منتج موجود في الفورم عشان يتعدّل
  function startEdit(p: Product) {
    setEditingId(p.id);
    setCurrentImage(p.image);
    setCategory(p.category);
    setName(p.name);
    setPrice(p.price !== null ? String(p.price) : "");
    setSpecs(p.specs.join("\n"));

    if (p.sale_price !== null) {
      setMode("sale");
      setSalePrice(String(p.sale_price));
      setTiers([{ qty: "2", price: "" }]);
    } else if (p.price_tiers.length > 0) {
      setMode("quantity");
      setSalePrice("");
      setTiers(p.price_tiers.map((t) => ({ qty: String(t.min_qty), price: String(t.price) })));
    } else {
      setMode("none");
      setSalePrice("");
      setTiers([{ qty: "2", price: "" }]);
    }

    setGroups(p.options.map((o) => ({ name: o.name, values: [...o.values], draft: "" })));
    setFile(null);
    setFileKey((k) => k + 1);
    setMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    resetForm();
    setMsg("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg("");

    const editing = editingId !== null;
    const old = editing ? products.find((p) => p.id === editingId) : undefined;
    if (editing && !old) return setMsg("المنتج مش موجود، حدّث الصفحة");

    if (!editing && !file) return setMsg("ارفع صورة المنتج");
    let ext = "";
    if (file) {
      ext = EXT[file.type] ?? "";
      if (!ext) return setMsg("الصورة لازم تكون JPG أو PNG أو WEBP");
      if (file.size > MAX_SIZE) return setMsg("حجم الصورة أكبر من 5MB");
    }

    if (basePrice !== null && (!Number.isFinite(basePrice) || basePrice < 0)) {
      return setMsg("السعر غير صحيح");
    }

    // ===== الخصم =====
    let sale_price: number | null = null;
    let price_tiers: PriceTier[] = [];

    if (mode !== "none") {
      if (basePrice === null) return setMsg("اكتب سعر المنتج الأول عشان تضيف خصم");

      if (mode === "sale") {
        if (saleNum === null || !Number.isFinite(saleNum) || saleNum < 0 || saleNum >= basePrice) {
          return setMsg("السعر بعد الخصم لازم يكون أقل من السعر الأصلي");
        }
        sale_price = saleNum;
      } else {
        const rows = tiers.filter((t) => t.qty.trim() !== "" || t.price.trim() !== "");
        if (rows.length === 0) return setMsg("أضف شريحة خصم واحدة على الأقل");

        const parsed: PriceTier[] = [];
        for (const r of rows) {
          const q = Number(r.qty);
          const p = Number(r.price);
          if (!Number.isInteger(q) || q < 2 || q > 999) {
            return setMsg("الكمية في كل شريحة لازم تكون رقم صحيح 2 أو أكتر");
          }
          if (r.price.trim() === "" || !Number.isFinite(p) || p < 0) {
            return setMsg("اكتب سعر القطعة في كل شريحة");
          }
          parsed.push({ min_qty: q, price: p });
        }

        parsed.sort((a, b) => a.min_qty - b.min_qty);
        for (let i = 0; i < parsed.length; i++) {
          if (i > 0 && parsed[i].min_qty === parsed[i - 1].min_qty) {
            return setMsg("فيه شريحتين بنفس الكمية");
          }
          const prev = i === 0 ? basePrice : parsed[i - 1].price;
          if (parsed[i].price >= prev) {
            return setMsg("السعر لازم ينزل كل ما الكمية تزيد (وأقل من سعر القطعة الواحدة)");
          }
        }
        price_tiers = parsed;
      }
    }

    // ===== الخيارات (لون / موديل / شكل ...) =====
    const options: ProductOption[] = [];
    const seenNames = new Set<string>();
    for (const g of groups) {
      const gName = g.name.trim();
      const vals = [...g.values];
      const pending = g.draft.trim();
      if (
        pending &&
        vals.length < MAX_VALUES &&
        !vals.some((v) => v.toLowerCase() === pending.toLowerCase())
      ) {
        vals.push(pending);
      }
      if (!gName && vals.length === 0) continue; // نوع فاضي: اتجاهله
      if (!gName) return setMsg("اكتب اسم نوع الخيار (مثال: اللون)");
      if (vals.length === 0) return setMsg(`أضف قيمة واحدة على الأقل لـ "${gName}"`);
      if (seenNames.has(gName.toLowerCase())) return setMsg(`النوع "${gName}" مكرر`);
      seenNames.add(gName.toLowerCase());
      options.push({ name: gName, values: vals });
    }

    setBusy(true);

    // صورة جديدة (اختيارية وقت التعديل)
    let newPath: string | null = null;
    let newUrl: string | null = null;
    if (file) {
      newPath = `${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(newPath, file, {
        contentType: file.type,
        cacheControl: "31536000",
      });
      if (up.error) {
        setBusy(false);
        return setMsg("فشل رفع الصورة: " + up.error.message);
      }
      newUrl = supabase.storage.from(BUCKET).getPublicUrl(newPath).data.publicUrl;
    }

    const fields = {
      category,
      name: name.trim(),
      price: basePrice,
      sale_price,
      price_tiers,
      options,
      specs: specs.split("\n").map((s) => s.trim()).filter(Boolean),
    };

    // ===== تعديل منتج موجود =====
    if (editing && old) {
      const { data, error: updErr } = await supabase
        .from("products")
        .update(newPath && newUrl ? { ...fields, image: newUrl, image_path: newPath } : fields)
        .eq("id", old.id)
        .select("id");

      if (updErr || !data || data.length === 0) {
        if (newPath) await supabase.storage.from(BUCKET).remove([newPath]); // نظّف الصورة الجديدة
        setBusy(false);
        return setMsg(
          "فشل حفظ التعديلات: " +
            (updErr?.message ?? "مفيش صلاحية أو المنتج اتحذف (جرّب تسجّل دخول تاني)")
        );
      }

      if (newPath) await supabase.storage.from(BUCKET).remove([old.image_path]); // امسح الصورة القديمة

      setBusy(false);
      resetForm();
      setMsg("تم حفظ التعديلات");
      load();
      return;
    }

    // ===== إضافة منتج جديد =====
    const { error: insErr } = await supabase.from("products").insert({
      ...fields,
      image: newUrl,
      image_path: newPath,
    });

    if (insErr) {
      if (newPath) await supabase.storage.from(BUCKET).remove([newPath]);
      setBusy(false);
      return setMsg("فشل حفظ المنتج: " + insErr.message);
    }

    setBusy(false);
    resetForm();
    setMsg(
      category === "appliance"
        ? "تمت الإضافة في صفحة الأجهزة"
        : "تمت الإضافة في صفحة الإكسسوارات"
    );
    load();
  }

  async function remove(p: Product) {
    if (!confirm(`حذف "${p.name}"؟`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return alert("فشل الحذف: " + error.message);
    await supabase.storage.from(BUCKET).remove([p.image_path]);
    if (editingId === p.id) resetForm();
    load();
  }

  const discountText = (p: Product) => {
    if (p.price !== null && p.sale_price !== null) {
      return `${fmt(p.sale_price)} بدل ${fmt(p.price)} (خصم ${percentOff(p.price, p.sale_price)}%)`;
    }
    if (p.price !== null && p.price_tiers.length > 0) return `${fmt(p.price)} · خصم كميات`;
    return p.price !== null ? `${fmt(p.price)} ج.م` : "من غير سعر";
  };

  return (
    <>
      <h1 className="admin__title">{editingId ? "تعديل منتج" : "إضافة منتج"}</h1>

      <div className="admin__layout">
        <form className="admin__box" onSubmit={submit}>
          {editingId && (
            <p className="admin__msg" role="status">
              أنت بتعدّل المنتج: {name || "..."}
            </p>
          )}

          <fieldset className="admin__types">
            <legend className="admin__label">نوع المنتج</legend>
            {(["appliance", "accessory"] as Category[]).map((c) => (
              <label key={c} className={`admin__type ${category === c ? "is-active" : ""}`}>
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={category === c}
                  onChange={() => setCategory(c)}
                />
                {LABEL[c]}
              </label>
            ))}
          </fieldset>

          <label className="admin__label" htmlFor="name">اسم المنتج</label>
          <input
            id="name"
            className="admin__input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label className="admin__label" htmlFor="price">سعر القطعة بالجنيه (اختياري)</label>
          <input
            id="price"
            type="number"
            min="0"
            inputMode="numeric"
            className="admin__input"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          {/* ===== الخصم ===== */}
          <fieldset className="admin__types">
            <legend className="admin__label">الخصم</legend>
            {(Object.keys(MODE_LABEL) as DiscountMode[]).map((m) => (
              <label key={m} className={`admin__type ${mode === m ? "is-active" : ""}`}>
                <input
                  type="radio"
                  name="discount"
                  value={m}
                  checked={mode === m}
                  onChange={() => setMode(m)}
                />
                {MODE_LABEL[m]}
              </label>
            ))}
          </fieldset>

          {mode === "sale" && (
            <>
              <label className="admin__label" htmlFor="sale">السعر بعد الخصم</label>
              <input
                id="sale"
                type="number"
                min="0"
                inputMode="numeric"
                className="admin__input"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
              />
              <span className="admin__muted">
                {basePrice === null
                  ? "اكتب سعر القطعة فوق الأول."
                  : salePct !== null
                  ? `هيظهر في الكارت: ${fmt(basePrice)} مشطوب، والسعر الجديد ${fmt(saleNum as number)} (خصم ${salePct}%).`
                  : "السعر بعد الخصم لازم يكون أقل من السعر الأصلي."}
              </span>
            </>
          )}

          {mode === "quantity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="admin__muted">
                {basePrice === null
                  ? "اكتب سعر القطعة الواحدة فوق الأول."
                  : `سعر القطعة الواحدة ${fmt(basePrice)} ج.م. كل شريحة: لما العميل يشتري الكمية دي أو أكتر، سعر القطعة يبقى السعر ده.`}
              </span>

              {tiers.map((t, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="number"
                    min="2"
                    inputMode="numeric"
                    className="admin__input"
                    style={{ flex: 1 }}
                    placeholder="الكمية"
                    aria-label={`كمية الشريحة ${i + 1}`}
                    value={t.qty}
                    onChange={(e) => updateTier(i, { qty: e.target.value })}
                  />
                  <span aria-hidden="true" style={{ whiteSpace: "nowrap" }}>قطع ← </span>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    className="admin__input"
                    style={{ flex: 1 }}
                    placeholder="سعر القطعة"
                    aria-label={`سعر القطعة في الشريحة ${i + 1}`}
                    value={t.price}
                    onChange={(e) => updateTier(i, { price: e.target.value })}
                  />
                  {tiers.length > 1 && (
                    <button
                      type="button"
                      className="admin__del"
                      aria-label={`حذف الشريحة ${i + 1}`}
                      onClick={() => setTiers((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}

              {tiers.length < MAX_TIERS && (
                <button
                  type="button"
                  className="admin__out"
                  style={{ alignSelf: "flex-start" }}
                  onClick={addTier}
                >
                  + إضافة شريحة
                </button>
              )}
              <span className="admin__muted">
                مثال: سعر القطعة 100، وشريحة 2 ← 75، وشريحة 3 ← 50.
              </span>
            </div>
          )}

          {/* ===== خيارات المنتج ===== */}
          <fieldset
            style={{ display: "flex", flexDirection: "column", gap: 10, margin: 0, padding: 0, border: 0 }}
          >
            <legend className="admin__label" style={{ padding: 0, marginBottom: 6 }}>
              خيارات المنتج (اختياري)
            </legend>
            <span className="admin__muted">
              لو المنتج ليه ألوان أو موديلات أو أشكال: أنت بتحدد نوع الخيار واسمه وقيمه،
              والعميل بيختار منها قبل ما يضيف للعربة.
            </span>

            {groups.map((g, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: 12,
                  border: "1px solid rgba(201,164,92,0.35)",
                  borderRadius: 12,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    className="admin__input"
                    placeholder="اسم الخيار (مثال: اللون)"
                    aria-label={`اسم الخيار رقم ${i + 1}`}
                    maxLength={30}
                    value={g.name}
                    onChange={(e) => updateGroup(i, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="admin__del"
                    aria-label={`حذف الخيار ${g.name || i + 1}`}
                    onClick={() => setGroups((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    حذف
                  </button>
                </div>

                {g.values.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {g.values.map((v) => (
                      <span
                        key={v}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "4px 10px",
                          border: "1px solid #c9a45c",
                          borderRadius: 999,
                          fontSize: 14,
                        }}
                      >
                        {v}
                        <button
                          type="button"
                          aria-label={`حذف ${v}`}
                          onClick={() => removeValue(i, v)}
                          style={{
                            background: "transparent",
                            border: 0,
                            color: "#ff9b9b",
                            cursor: "pointer",
                            fontSize: 14,
                            padding: 0,
                          }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    className="admin__input"
                    placeholder="اكتب قيمة واضغط Enter (مثال: أحمر)"
                    aria-label={`قيمة جديدة لـ ${g.name || "الخيار"}`}
                    maxLength={40}
                    value={g.draft}
                    onChange={(e) => updateGroup(i, { draft: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "," || e.key === "،") {
                        e.preventDefault();
                        addValue(i);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="admin__out"
                    onClick={() => addValue(i)}
                    disabled={g.values.length >= MAX_VALUES}
                  >
                    إضافة
                  </button>
                </div>
              </div>
            ))}

            {groups.length < MAX_GROUPS && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="admin__out"
                    onClick={() => addGroup(p.name)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          <label className="admin__label" htmlFor="specs">البيانات (كل سطر معلومة)</label>
          <textarea
            id="specs"
            rows={5}
            className="admin__input"
            placeholder={"مثال:\nسعة 10 كيلو\nموفرة للكهربا\nضمان سنتين"}
            value={specs}
            onChange={(e) => setSpecs(e.target.value)}
          />

          <label className="admin__label" htmlFor="image">الصورة</label>
          <input
            key={fileKey}
            id="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="admin__input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            required={!editingId}
          />
          {preview ? (
            <img src={preview} alt="معاينة الصورة الجديدة" className="admin__preview" />
          ) : editingId && currentImage ? (
            <>
              <img src={currentImage} alt="الصورة الحالية" className="admin__preview" />
              <span className="admin__muted">
                دي الصورة الحالية. ارفع صورة جديدة لو عايز تغيّرها، أو سيبها زي ما هي.
              </span>
            </>
          ) : null}

          {msg && <p className="admin__msg" role="status">{msg}</p>}
          <button type="submit" className="admin__btn" disabled={busy}>
            {busy
              ? editingId
                ? "جاري الحفظ..."
                : "جاري الإضافة..."
              : editingId
              ? "حفظ التعديلات"
              : "إضافة المنتج"}
          </button>
          {editingId && (
            <button type="button" className="admin__out" onClick={cancelEdit} disabled={busy}>
              إلغاء التعديل
            </button>
          )}
        </form>

        <section className="admin__box">
          <h2 className="admin__subtitle">المنتجات الحالية ({products.length})</h2>
          {products.length === 0 ? (
            <p className="admin__muted">لسه مفيش منتجات.</p>
          ) : (
            <ul className="admin__list">
              {products.map((p) => (
                <li
                  key={p.id}
                  className="admin__row"
                  style={
                    editingId === p.id
                      ? { borderColor: "#c9a45c", boxShadow: "0 0 0 2px rgba(201,164,92,0.35)" }
                      : undefined
                  }
                >
                  <img src={p.image} alt="" className="admin__thumb" />
                  <div className="admin__info">
                    <strong>{p.name}</strong>
                    <span className="admin__muted">
                      {LABEL[p.category]} · {discountText(p)}
                      {p.options.length > 0
                        ? ` · ${p.options.map((o) => `${o.name} (${o.values.length})`).join("، ")}`
                        : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="admin__out"
                      onClick={() => startEdit(p)}
                      disabled={busy}
                    >
                      تعديل
                    </button>
                    <button type="button" className="admin__del" onClick={() => remove(p)}>
                      حذف
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
