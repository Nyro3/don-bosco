import type { Metadata } from "next";
import Header from "../../components/header";
import MaintenanceForm from "../../components/MaintenanceFormV2";
import CtaFooter from "../../components/CtaFooter";

export const metadata: Metadata = {
  title: "طلب صيانة | MITRA",
  description: "اطلب صيانة لجهازك واختار الموعد المناسب ليك.",
};

export default function MaintenancePage() {
  return (
    <>
      <Header />
      <main className="maint" dir="rtl">
        <section className="maint__hero">
          <p className="maint__eyebrow">طلب صيانة</p>
          <h1 className="maint__title">احجز زيارة الصيانة</h1>
          <p className="maint__lead">
            املأ البيانات دي وهنتواصل معاك لتأكيد الموعد. كل ما كانت تفاصيل العطل أوضح،
            كان التشخيص أسرع.
          </p>
        </section>

        <MaintenanceForm />
      </main>
      <CtaFooter />
    </>
  );
}
