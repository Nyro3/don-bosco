import { Suspense } from "react";
import type { Metadata } from "next";
import AuthForm from "../components/AuthForm";

export const metadata: Metadata = {
  title: "تسجيل الدخول | DON BOSCO TECH",
};

// أول صفحة بتفتح لما حد يدخل على رابط الموقع.
// الموقع نفسه بقى على /home
export default function EntryPage() {
  return (
    <Suspense fallback={<main className="auth" dir="rtl" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
