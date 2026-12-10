import { connection } from "next/server";
import ProductCard from "./ProductCard";
import { getProducts, type Category } from "../lib/products";
import "./products.css";

type Props = {
  category: Category;
  title: string;
  lead: string;
};

export default async function ProductsSection({ category, title, lead }: Props) {
  await connection(); // يخلي الصفحة تتحمل مع كل طلب فتظهر المنتجات الجديدة على طول
  const items = await getProducts(category);

  return (
    <main className="products" dir="rtl">
      <section className="products__hero">
        <h1 className="products__title">{title}</h1>
        <p className="products__lead">{lead}</p>
      </section>

      <section className="products__section">
        {items.length === 0 ? (
          <p className="products__empty">مفيش منتجات حاليًا. رجعلنا قريب.</p>
        ) : (
          <div className="products__grid">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
