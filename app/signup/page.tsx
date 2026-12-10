import { Suspense } from "react";
import type { Metadata } from "next";
import AuthForm from "../../components/AuthForm";

export const metadata: Metadata = {
  title: "إنشاء حساب | DON BOSCO TECH",
};

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="auth" dir="rtl" />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
