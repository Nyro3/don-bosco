import { Suspense } from "react";
import type { Metadata } from "next";
import AuthForm from "../../components/AuthForm";

export const metadata: Metadata = {
  title: "تسجيل الدخول | DON BOSCO TECH",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth" dir="rtl" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
