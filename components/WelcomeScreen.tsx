"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../lib/auth-context";
import logo from "../public/img/logo.png";
import "./welcome.css";

const STAY_MS = 9000;         // مدة الصفحة قبل التحويل التلقائي
const STAY_REDUCED_MS = 2500; // لو المستخدم مفعّل "تقليل الحركة"
const RELEASE_S = 3.2;        // اللحظة اللي التروس بتتحرر فيها (بعد فك المسمار)

/* ===================== هندسة التروس ===================== */
type GearDef = {
  n: number;      // عدد الأسنان
  out: number;    // نصف قطر رأس السن
  root: number;   // نصف قطر جذر السن
  hub: number;    // فتحة المحور
  holes: { count: number; dist: number; r: number };
};

const GEAR_A: GearDef = { n: 14, out: 90, root: 74, hub: 18, holes: { count: 6, dist: 46, r: 9 } };
const GEAR_B: GearDef = { n: 10, out: 64, root: 50, hub: 8, holes: { count: 5, dist: 33, r: 6.5 } };
const GEAR_C: GearDef = { n: 8, out: 46, root: 34, hub: 7, holes: { count: 4, dist: 22, r: 5 } };

const circlePath = (cx: number, cy: number, r: number) =>
  `M${(cx - r).toFixed(2)} ${cy.toFixed(2)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z `;

function gearPath(g: GearDef): string {
  const step = (Math.PI * 2) / g.n;
  const bTop = step * 0.12;  // نص عرض رأس السن
  const bBase = step * 0.3;  // نص عرض قاعدة السن
  const P = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  let d = "";
  for (let k = 0; k < g.n; k++) {
    const a = k * step;
    d += `${k === 0 ? "M" : "L"}${P(g.root, a - bBase)} L${P(g.out, a - bTop)} A${g.out} ${g.out} 0 0 1 ${P(g.out, a + bTop)} L${P(g.root, a + bBase)} A${g.root} ${g.root} 0 0 1 ${P(g.root, a + step - bBase)} `;
  }
  d += "Z ";
  d += circlePath(0, 0, g.hub);
  for (let i = 0; i < g.holes.count; i++) {
    const a = (i * Math.PI * 2) / g.holes.count + step / 2;
    d += circlePath(g.holes.dist * Math.cos(a), g.holes.dist * Math.sin(a), g.holes.r);
  }
  return d;
}

const pitch = (g: GearDef) => (g.out + g.root) / 2;
const rad = (deg: number) => (deg * Math.PI) / 180;

// مواضع التروس + ضبط الأسنان عشان تتعشق صح
const POS_A = { x: 150, y: 232 };
const ANG_AB = -10;
const STEP_B = 360 / GEAR_B.n;
const STEP_C = 360 / GEAR_C.n;
const ROT_A0 = ANG_AB;
const ROT_B0 = ANG_AB + 180 - STEP_B / 2;
const ANG_BC = ((ROT_B0 % STEP_B) + STEP_B) % STEP_B + STEP_B;
const ROT_C0 = ANG_BC + 180 - STEP_C / 2;
const D_AB = pitch(GEAR_A) + pitch(GEAR_B);
const D_BC = pitch(GEAR_B) + pitch(GEAR_C);
const POS_B = { x: POS_A.x + D_AB * Math.cos(rad(ANG_AB)), y: POS_A.y + D_AB * Math.sin(rad(ANG_AB)) };
const POS_C = { x: POS_B.x + D_BC * Math.cos(rad(ANG_BC)), y: POS_B.y + D_BC * Math.sin(rad(ANG_BC)) };

const PATH_A = gearPath(GEAR_A);
const PATH_B = gearPath(GEAR_B);
const PATH_C = gearPath(GEAR_C);
const PATH_BG = gearPath({ n: 16, out: 100, root: 84, hub: 36, holes: { count: 8, dist: 62, r: 12 } });

const HEX = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i + Math.PI / 6;
  return `${(24 * Math.cos(a)).toFixed(1)},${(24 * Math.sin(a)).toFixed(1)}`;
}).join(" ");

const RIBS = [-27, -17, -7, 3, 13, 23];
const SPARK_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

export default function WelcomeScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, profile, isAdmin, loading } = useAuth();
  const reduced = useReducedMotion();

  const refA = useRef<SVGGElement>(null);
  const refB = useRef<SVGGElement>(null);
  const refC = useRef<SVGGElement>(null);
  const [free, setFree] = useState(false); // التروس اتحررت

  const isNew = params.get("new") === "1";
  const raw = params.get("next") ?? "";
  const next =
    raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "";
  const target = next || (isAdmin ? "/admin" : "/home");
  const stay = reduced ? STAY_REDUCED_MS : STAY_MS;

  const name =
    profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || "";

  const go = useCallback(() => router.replace(target), [router, target]);

  // مش مسجّل دخول؟ ارجع لصفحة الدخول
  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  // تحويل تلقائي بعد المدة
  const ready = !loading && !!user;
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(go, stay);
    return () => clearTimeout(t);
  }, [ready, stay, go]);

  // تحرير التروس + تلوينها بالدهبي
  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      setFree(true);
      return;
    }
    const t = setTimeout(() => setFree(true), RELEASE_S * 1000);
    return () => clearTimeout(t);
  }, [ready, reduced]);

  // دوران التروس: بيتحكم فيه كود واحد عشان الأسنان تفضل متعشقة بالظبط
  useEffect(() => {
    if (!ready || reduced) return;
    const gA = refA.current;
    const gB = refB.current;
    const gC = refC.current;
    if (!gA || !gB || !gC) return;

    const start = performance.now();
    let last = start;
    let spin = 0;
    let raf = 0;

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const dt = (now - last) / 1000;
      last = now;

      // بعد فك المسمار: التروس تتحرر وتزود سرعتها تدريجيًا
      if (t > RELEASE_S) {
        const k = Math.min(1, (t - RELEASE_S) / 1.8);
        const ease = k * k * (3 - 2 * k);
        spin += 64 * ease * dt; // درجة/ثانية للترس الكبير
      }

      // رعشة خفيفة وهو عالق أثناء الفك
      const jitter =
        t > 1.6 && t < RELEASE_S ? Math.sin(t * 24) * 1.1 * Math.min(1, (t - 1.6) / 0.4) : 0;

      const a = spin + jitter;
      gA.setAttribute("transform", `rotate(${a.toFixed(3)})`);
      gB.setAttribute("transform", `rotate(${((-a * GEAR_A.n) / GEAR_B.n).toFixed(3)})`);
      gC.setAttribute("transform", `rotate(${((a * GEAR_A.n) / GEAR_C.n).toFixed(3)})`);

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, reduced]);

  return (
    <main className="wl" dir="rtl">
      {/* خلفية بلوبرينت + تروس كبيرة باهتة بتلف */}
      <div className="wl__bg" aria-hidden="true">
        <svg className="wl__bggear wl__bggear--1" viewBox="-110 -110 220 220">
          <path d={PATH_BG} fillRule="evenodd" />
        </svg>
        <svg className="wl__bggear wl__bggear--2" viewBox="-110 -110 220 220">
          <path d={PATH_BG} fillRule="evenodd" />
        </svg>
      </div>

      {ready && (
        <>
          <button type="button" className="wl__skip" onClick={go}>
            تخطي
          </button>

          <img src={logo.src} alt="DON BOSCO TECH" className="wl__logo" />

          <section className="wl__content" aria-live="polite">
            <svg
              className={`wl__scene ${free ? "is-free" : ""}`}
              viewBox="0 0 460 340"
              role="img"
              aria-label="مفك بيفك مسمار عالق في ترس، فالتروس بتتحرر وتبدأ تلف"
            >
              <defs>
                <linearGradient id="wl-cyl" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="rgba(0,0,0,0.5)" />
                  <stop offset="0.3" stopColor="rgba(255,255,255,0.28)" />
                  <stop offset="0.5" stopColor="rgba(255,255,255,0.08)" />
                  <stop offset="1" stopColor="rgba(0,0,0,0.55)" />
                </linearGradient>
                <linearGradient id="wl-steel" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#8a97ad" />
                  <stop offset="0.45" stopColor="#e6ecf6" />
                  <stop offset="1" stopColor="#7a879e" />
                </linearGradient>
                <radialGradient id="wl-flash">
                  <stop offset="0" stopColor="#fffbe8" stopOpacity="1" />
                  <stop offset="0.45" stopColor="#ffd66b" stopOpacity="0.75" />
                  <stop offset="1" stopColor="#ffd66b" stopOpacity="0" />
                </radialGradient>
                <clipPath id="wl-handle-clip">
                  <rect x="-17" y="-150" width="34" height="74" rx="13" />
                </clipPath>
              </defs>

              {/* ===== الترس الكبير (A) ===== */}
              <g className="wl__pop" style={{ transformOrigin: `${POS_A.x}px ${POS_A.y}px`, ["--d" as string]: "0s" }}>
                <g transform={`translate(${POS_A.x} ${POS_A.y}) rotate(${ROT_A0})`}>
                  <g ref={refA}>
                    <path className="wl__gear" d={PATH_A} fillRule="evenodd" />
                    <circle className="wl__gear-ring" r={GEAR_A.root * 0.8} />
                  </g>
                </g>
              </g>

              {/* ===== الترس التاني (B) ===== */}
              <g className="wl__pop" style={{ transformOrigin: `${POS_B.x}px ${POS_B.y}px`, ["--d" as string]: "0.15s" }}>
                <g transform={`translate(${POS_B.x} ${POS_B.y}) rotate(${ROT_B0})`}>
                  <g ref={refB}>
                    <path className="wl__gear" d={PATH_B} fillRule="evenodd" />
                    <circle className="wl__gear-ring" r={GEAR_B.root * 0.8} />
                    <circle className="wl__axle" r="4.6" />
                  </g>
                </g>
              </g>

              {/* ===== الترس الصغير (C) ===== */}
              <g className="wl__pop" style={{ transformOrigin: `${POS_C.x}px ${POS_C.y}px`, ["--d" as string]: "0.3s" }}>
                <g transform={`translate(${POS_C.x} ${POS_C.y}) rotate(${ROT_C0})`}>
                  <g ref={refC}>
                    <path className="wl__gear" d={PATH_C} fillRule="evenodd" />
                    <circle className="wl__gear-ring" r={GEAR_C.root * 0.8} />
                    <circle className="wl__axle" r="4" />
                  </g>
                </g>
              </g>

              {/* ===== المسمار العالق + المفك ===== */}
              <g transform={`translate(${POS_A.x} ${POS_A.y})`}>
                {/* المسمار: بيلف عكس عقارب الساعة ويطلع ويطير */}
                <g className="wl__bolt">
                  <polygon points={HEX} fill="#aab6cc" stroke="#6b7a96" strokeWidth="2" strokeLinejoin="round" />
                  <circle r="17" fill="#c9d3e6" />
                  <rect x="-11" y="-2.6" width="22" height="5.2" rx="2.5" fill="#4b5a78" />
                  <rect x="-2.6" y="-11" width="5.2" height="22" rx="2.5" fill="#4b5a78" />
                </g>

                {/* أسهم الدوران حوالين المسمار */}
                <g className="wl__arcs">
                  <path d="M 38 0 A 38 38 0 1 0 0 38" />
                  <polygon points="-3,30 -3,46 11,38" />
                  <g transform="rotate(180)">
                    <path d="M 38 0 A 38 38 0 1 0 0 38" />
                    <polygon points="-3,30 -3,46 11,38" />
                  </g>
                </g>

                {/* المفك */}
                <g className="wl__tool">
                  <g className="wl__shake">
                    {/* السّاق */}
                    <rect x="-4.5" y="-82" width="9" height="76" fill="url(#wl-steel)" />
                    <polygon points="-4.5,-6 0,1 4.5,-6" fill="#cfd8e6" />
                    {/* الحلقة المعدنية */}
                    <rect x="-9" y="-92" width="18" height="12" rx="3" fill="url(#wl-steel)" stroke="#6b7a96" strokeWidth="1" />
                    {/* المقبض بخطوط بتتحرك عشان يبان إنه بيلف */}
                    <g clipPath="url(#wl-handle-clip)">
                      <rect x="-17" y="-150" width="34" height="74" fill="#c9a45c" />
                      <g className="wl__ribs">
                        {RIBS.map((x) => (
                          <rect key={x} x={x} y="-150" width="3.5" height="74" fill="#7a5f26" opacity="0.6" />
                        ))}
                      </g>
                      <rect x="-17" y="-150" width="34" height="74" fill="url(#wl-cyl)" />
                    </g>
                  </g>
                </g>

                {/* وميض + شرر لحظة ما المسمار يطير */}
                <circle className="wl__flash" r="34" fill="url(#wl-flash)" />
                {SPARK_ANGLES.map((a) => (
                  <g key={a} transform={`rotate(${a})`}>
                    <line className="wl__spk" x1="26" y1="0" x2="44" y2="0" />
                  </g>
                ))}
              </g>
            </svg>

            <h1 className="wl__title">
              <span className="wl__word" style={{ ["--i" as string]: 0 }}>أهلاً</span>{" "}
              <span className="wl__word" style={{ ["--i" as string]: 1 }}>بيك</span>
              {name && (
                <>
                  {" "}
                  <span className="wl__word" style={{ ["--i" as string]: 2 }}>يا</span>{" "}
                  <span className="wl__word wl__word--gold" style={{ ["--i" as string]: 3 }}>
                    {name}
                  </span>
                </>
              )}
            </h1>

            <p className="wl__sub">
              {isNew
                ? "تم إنشاء حسابك بنجاح. يلا نظبّط أجهزتك!"
                : "حمدلله على السلامة. إحنا جاهزين نظبّط أجهزتك!"}
            </p>

            {/* شريط التقدم على شكل سن مسمار */}
            <div className="wl__bar" aria-hidden="true">
              <span style={{ animationDuration: `${Math.max(1000, stay - 4800)}ms` }} />
            </div>

            <button type="button" className="wl__btn" onClick={go}>
              ادخل الموقع الآن
            </button>
          </section>
        </>
      )}
    </main>
  );
}
