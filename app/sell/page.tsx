import type { Metadata } from "next";
import Header from "../../components/header";
import SellForm from "../../components/SellForm";
import CtaFooter from "../../components/CtaFooter";

export const metadata: Metadata = {
  title: "بيع جهازك | DON BOSCO TECH",
  description: "عندك جهاز مستعمل؟ ابعتلنا بياناته وصوره وهنتواصل معاك بعرض سعر.",
};

export default function SellPage() {
  return (
    <>
      <Header />
      <main className="maint" dir="rtl">
        <section className="maint__hero">
          <p className="maint__eyebrow">بيع جهاز</p>
          <h1 className="maint__title">بيع جهازك المستعمل</h1>
          <p className="maint__lead">
            املأ بيانات جهازك وارفع صور واضحة له، وهنتواصل معاك بعرض سعر بعد مراجعة الصور
            والمعاينة.
          </p>
        </section>

        <SellForm />
      </main>
      <CtaFooter />
    </>
  );
}
