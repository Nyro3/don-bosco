import type { Metadata } from "next";
import Header from "../../components/header";
import ReviewsBoard from "../../components/ReviewsBoard";
import CtaFooter from "../../components/CtaFooter";

export const metadata: Metadata = {
  title: "آراء العملاء | DON BOSCO TECH",
  description: "شوف آراء عملائنا وشاركنا رأيك.",
};

export default function ReviewsPage() {
  return (
    <>
      <Header />
      <ReviewsBoard />
      <CtaFooter />
    </>
  );
}
