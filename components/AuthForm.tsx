"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth-context";
import { PHONE_RE, normalizePhone } from "../lib/phone";
import logo from "../public/img/logo.png";
import "./auth.css";

type Mode = "login" | "signup";

function mapError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "الإيميل أو كلمة السر غلط";
  if (m.includes("email not confirmed")) return "لازم تأكد إيميلك الأول، راجع رسالة التأكيد في بريدك";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "الإيميل ده مسجّل قبل كده، جرّب تسجيل الدخول";
  if (m.includes("at least 6")) return "كلمة السر لازم تكون 6 حروف على الأقل";
  if (m.includes("rate limit")) return "محاولات كتير، استنى شوية وجرّب تاني";
  if (m.includes("signups not allowed") || m.includes("signup is disabled"))
    return "إنشاء الحسابات متوقف حاليًا";
  return msg;
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading } = useAuth();

  // الصفحة اللي نرجع لها بعد الدخول (مع حماية من الروابط الخارجية)
  const raw = params.get("next") ?? "";
  const next =
    raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "";
  const nextQs = next ? `?next=${encodeURIComponent(next)}` : "";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // هل الدخول حصل دلوقتي (يروح لصفحة الترحيب) ولا كان داخل قبل كده (يروح للموقع)
  const justAuthed = useRef(false);
  const isNewAccount = useRef(false);

  useEffect(() => {
    if (loading || !user) return;
    if (justAuthed.current) {
      const qs = new URLSearchParams();
      if (isNewAccount.current) qs.set("new", "1");
      if (next) qs.set("next", next);
      const s = qs.toString();
      router.replace(`/welcome${s ? `?${s}` : ""}`);
    } else {
      router.replace(next || "/home");
    }
  }, [loading, user, next, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    const mail = email.trim().toLowerCase();

    if (mode === "signup") {
      const cleanPhone = normalizePhone(phone);
      if (name.trim().length < 2) return setError("اكتب اسمك");
      if (!PHONE_RE.test(cleanPhone)) return setError("رقم الموبايل غير صحيح");
      if (password.length < 6) return setError("كلمة السر لازم تكون 6 حروف على الأقل");
      if (password !== confirm) return setError("كلمتين السر مش متطابقين");

      justAuthed.current = true;
      isNewAccount.current = true;
      setSending(true);

      // رابط التأكيد اللي في الإيميل بيفتح صفحة الترحيب (بالأنيميشن) بعد تأكيد الحساب
      const welcomeUrl =
        `${window.location.origin}/welcome?new=1` +
        (next ? `&next=${encodeURIComponent(next)}` : "");

      const { data, error: err } = await supabase.auth.signUp({
        email: mail,
        password,
        options: {
          data: { full_name: name.trim(), phone: cleanPhone },
          emailRedirectTo: welcomeUrl,
        },
      });
      setSending(false);

      if (err) {
        justAuthed.current = false;
        isNewAccount.current = false;
        return setError(mapError(err.message));
      }
      if (!data.session) {
        // تأكيد الإيميل مفعّل في Supabase
        justAuthed.current = false;
        isNewAccount.current = false;
        setInfo("تم إنشاء الحساب. بعتنالك رسالة على إيميلك، اضغط على زرار التأكيد وهتفتحلك صفحة الترحيب على طول.");
      }
      return; // لو فيه جلسة، الـ effect فوق هيوجّهه لصفحة الترحيب
    }

    justAuthed.current = true;
    setSending(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: mail, password });
    setSending(false);
    if (err) {
      justAuthed.current = false;
      setError(mapError(err.message));
    }
  }

  const isSignup = mode === "signup";

  return (
    <main className="auth" dir="rtl">
      <div className="auth__wrap">
        <img src={logo.src} alt="MITRA" className="auth__logo" />

        <form className="auth__box" onSubmit={submit}>
          <h1 className="auth__title">{isSignup ? "إنشاء حساب" : "تسجيل الدخول"}</h1>
          <p className="auth__lead">
            {isSignup
              ? "اعمل حساب عشان تقدر تطلب أجهزة وإكسسوارات وتتابع طلباتك."
              : "ادخل بحسابك عشان تكمل طلبك."}
          </p>

          {isSignup && (
            <>
              <label className="auth__label" htmlFor="a-name">الاسم</label>
              <input id="a-name" className="auth__input" value={name}
                     onChange={(e) => setName(e.target.value)} autoComplete="name" required />

              <label className="auth__label" htmlFor="a-phone">رقم الموبايل</label>
              <input id="a-phone" type="tel" inputMode="tel" dir="ltr" className="auth__input"
                     placeholder="01xxxxxxxxx" value={phone}
                     onChange={(e) => setPhone(e.target.value)} autoComplete="tel" required />
            </>
          )}

          <label className="auth__label" htmlFor="a-email">الإيميل</label>
          <input id="a-email" type="email" dir="ltr" className="auth__input" value={email}
                 onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />

          <label className="auth__label" htmlFor="a-pw">كلمة السر</label>
          <input id="a-pw" type="password" dir="ltr" className="auth__input" value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 autoComplete={isSignup ? "new-password" : "current-password"} required />

          {isSignup && (
            <>
              <label className="auth__label" htmlFor="a-pw2">تأكيد كلمة السر</label>
              <input id="a-pw2" type="password" dir="ltr" className="auth__input" value={confirm}
                     onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            </>
          )}

          {error && <p className="auth__error" role="alert">{error}</p>}
          {info && <p className="auth__info" role="status">{info}</p>}

          <button type="submit" className="auth__btn" disabled={sending}>
            {sending ? "لحظة..." : isSignup ? "إنشاء الحساب" : "دخول"}
          </button>

          <p className="auth__switch">
            {isSignup ? (
              <>عندك حساب؟ <Link href={`/login${nextQs}`}>سجّل دخول</Link></>
            ) : (
              <>مش عندك حساب؟ <Link href={`/signup${nextQs}`}>إنشاء حساب</Link></>
            )}
          </p>
        </form>

        <Link href="/home" className="auth__guest">
          تصفّح الموقع كزائر
        </Link>
      </div>
    </main>
  );
}
