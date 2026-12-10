import type { ReactNode } from 'react';
import './why-choose-us.css';

type Feature = {
  title: string;
  icon: ReactNode;
};

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const features: Feature[] = [
  {
    title: 'خبرة في صيانة الأجهزة',
    icon: (
      <svg {...iconProps}>
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
  {
    title: 'سرعة في الاستجابة',
    icon: (
      <svg {...iconProps}>
        <circle cx="14" cy="12" r="7.5" />
        <path d="M14 8v4l2.5 1.5" />
        <path d="M2.5 9H6M1.5 12H5M2.5 15H6" />
      </svg>
    ),
  },
  {
    title: 'أسعار تنافسية',
    icon: (
      <svg {...iconProps}>
        <path d="M15.5 5.2c-.6-1-1.8-1.7-3.2-1.7-1.8 0-3.1 1-3.1 2.4 0 3.2 6.5 1.9 6.5 5.1 0 1.4-1.4 2.4-3.3 2.4-1.5 0-2.7-.7-3.3-1.8" />
        <path d="M12.3 2v1.5M12.3 13.4V15" />
        <path d="M2 17h3v5H2z" />
        <path d="M5 18.5l3-1h6a1.5 1.5 0 0 1 0 3h-3.5" />
        <path d="M14 19l5.2-2.3a1.5 1.5 0 0 1 1.4 2.6L14.5 22H8l-3-1" />
      </svg>
    ),
  },
  {
    title: 'جودة واهتمام بالتفاصيل',
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="9" r="6" />
        <path d="m9 9 2 2 4-4" />
        <path d="M8.5 14.5 7 22l5-3 5 3-1.5-7.5" />
      </svg>
    ),
  },
];

export default function WhyChooseUs() {
  return (
    <section className="why">
      <h2 className="why__title">
        ليه تختار <span className="why__brand">DON BOSCO TECH</span>؟
      </h2>

      <ul className="why__list">
        {features.map((f) => (
          <li className="why__item" key={f.title}>
            <span className="why__icon">{f.icon}</span>
            <span className="why__label">{f.title}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
