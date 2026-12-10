import { Suspense } from "react";
import type { Metadata } from "next";
import WelcomeScreen from "../../components/WelcomeScreen";

export const metadata: Metadata = {
  title: "أهلاً بيك | DON BOSCO TECH",
  robots: { index: false, follow: false },
};

export default function WelcomePage() {
  return (
    <Suspense fallback={<main className="wl" dir="rtl" />}>
      <WelcomeScreen />
    </Suspense>
  );
}
