"use client";

import { useEffect, useState } from "react";
import { useCart } from "../lib/cart";
import type { PriceTier } from "../lib/pricing";
import type { ProductOption } from "../lib/options";
import type { Category } from "../lib/products";

type Props = {
  product: {
    id: string;
    name: string;
    price: number | null; // السعر الحالي (بعد الخصم العادي لو فيه)
    tiers: PriceTier[];
    options: ProductOption[];
    category: Category;
    image: string;
  };
};

export default function AddToCartButton({ product }: Props) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(t);
  }, [added]);

  function pick(group: string, value: string) {
    setSelected((prev) => ({ ...prev, [group]: value }));
    setError("");
  }

  function handleAdd() {
    // لازم العميل يختار قيمة من كل خيار
    const missing = product.options.find((g) => !selected[g.name]);
    if (missing) return setError(`اختار ${missing.name} الأول`);

    const { options, ...rest } = product;
    add({
      ...rest,
      options: options.map((g) => ({ name: g.name, value: selected[g.name] })),
    });
    setAdded(true);
  }

  return (
    <>
      {product.options.length > 0 && (
        <div className="product-card__opts">
          {product.options.map((g) => (
            <div key={g.name} className="product-card__opt">
              <span className="product-card__opt-label" id={`opt-${product.id}-${g.name}`}>
                {g.name}
              </span>

              {g.values.length <= 6 ? (
                <div
                  className="product-card__chips"
                  role="radiogroup"
                  aria-labelledby={`opt-${product.id}-${g.name}`}
                >
                  {g.values.map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={selected[g.name] === v}
                      className={`product-card__chip ${selected[g.name] === v ? "is-on" : ""}`}
                      onClick={() => pick(g.name, v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              ) : (
                <select
                  className="product-card__select"
                  aria-labelledby={`opt-${product.id}-${g.name}`}
                  value={selected[g.name] ?? ""}
                  onChange={(e) => pick(g.name, e.target.value)}
                >
                  <option value="">اختار...</option>
                  {g.values.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              )}
            </div>
          ))}
          {error && <p className="product-card__err" role="alert">{error}</p>}
        </div>
      )}

      <button
        type="button"
        className={`product-card__btn ${added ? "is-added" : ""}`}
        onClick={handleAdd}
      >
        {added ? "تمت الإضافة ✓" : "أضف إلى العربة"}
      </button>
    </>
  );
}
