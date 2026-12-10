import { Suspense } from "react";
import type { Metadata } from "next";
import Header from "../../components/header";
import ProductsSection from "../../components/ProductsSection";
import CtaFooter from "../../components/CtaFooter";

export const metadata: Metadata = {
  title: "الإكسسوارات وقطع الغيار | DON BOSCO TECH",
};

export default function SparePartsPage() {
  return (
    <>
      <Header />
      <Suspense fallback={<main className="products" dir="rtl" />}>
        <ProductsSection
          category="accessory"
          title="الإكسسوارات وقطع الغيار"
          lead="كل اللي جهازك محتاجه من إكسسوارات وقطع غيار."
        />
      </Suspense>
      <CtaFooter />
    </>
  );
}
