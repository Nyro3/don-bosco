import { Suspense } from "react";
import type { Metadata } from "next";
import Header from "../../components/header";
import ProductsSection from "../../components/ProductsSection";
import CtaFooter from "../../components/CtaFooter";

export const metadata: Metadata = {
  title: "الأجهزة الكهربائية | DON BOSCO TECH",
};

export default function AppliancesPage() {
  return (
    <>
      <Header />
      <Suspense fallback={<main className="products" dir="rtl" />}>
        <ProductsSection
          category="appliance"
          title="الأجهزة الكهربائية"
          lead="اختار الجهاز المناسب لبيتك واطلبه مباشرة على واتساب."
        />
      </Suspense>
      <CtaFooter />
    </>
  );
}
