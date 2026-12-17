import Header from "../../components/header";
import ServiceCards from "../../components/ServiceCards";
import WhyChooseUs from "../../components/WhyChooseUs";
import CtaFooter from "../../components/CtaFooter";

// الصفحة الرئيسية للموقع (الرابط: /home)
// لو صفحتك الرئيسية القديمة (app/page.tsx) فيها محتوى مختلف، انقله هنا بدل الملف ده،
// وظبّط مسارات الـ import (../../components/...)
export default function HomePage() {
  return (
    <>
      <Header />
      <ServiceCards />
      <WhyChooseUs />
      <CtaFooter />
    </>
  );
}
