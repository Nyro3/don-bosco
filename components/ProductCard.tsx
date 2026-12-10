import type { Product } from "../lib/products";
import { percentOff, qtyLabel } from "../lib/pricing";
import AddToCartButton from "./AddToCartButton";

const fmt = (n: number) => n.toLocaleString("en-US");

export default function ProductCard({ product }: { product: Product }) {
  const { id, name, price, sale_price, price_tiers, options, category, image, specs } = product;

  const hasSale = price !== null && sale_price !== null && sale_price < price;
  const hasTiers = price !== null && price_tiers.length > 0;
  const currentPrice = hasSale ? sale_price : price; // السعر اللي بيتحط في العربة

  return (
    <article className="product-card">
      <div className="product-card__media">
        <img src={image} alt={name} loading="lazy" />
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">{name}</h3>

        {price !== null && (
          <div className="product-card__prices">
            {hasSale ? (
              <>
                <span className="product-card__now">{fmt(sale_price)} ج.م</span>
                <s className="product-card__old">{fmt(price)} ج.م</s>
                <span className="product-card__badge">خصم {percentOff(price, sale_price)}%</span>
              </>
            ) : (
              <span className="product-card__now">{fmt(price)} ج.م</span>
            )}
          </div>
        )}

        {hasTiers && (
          <div className="product-card__tiers">
            <span className="product-card__badge">خصم كميات</span>
            <ul>
              {price_tiers.map((t) => (
                <li key={t.min_qty}>
                  عند شراء <b>{qtyLabel(t.min_qty)}</b> أو أكتر:{" "}
                  <strong>{fmt(t.price)} ج.م</strong> للقطعة
                </li>
              ))}
            </ul>
          </div>
        )}

        {specs.length > 0 && (
          <ul className="product-card__specs">
            {specs.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        )}
      </div>

      <AddToCartButton
        product={{ id, name, price: currentPrice, tiers: hasTiers ? price_tiers : [], options, category, image }}
      />
    </article>
  );
}
