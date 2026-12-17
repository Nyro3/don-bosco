import "./CtaFooter.css";

const PHONES = ["010340364599"];

// 📍 رابط المعرض من خرائط جوجل
const MAP_URL = "https://maps.app.goo.gl/p8F8S7ZV5kVrrDNR6?g_st=ic";

// رقم دولي لروابط الاتصال: 01270469567 → +201270469567
const intl = (phone: string) => `+2${phone}`;

const LINKS = [
  
  { label: "facebook", href: "https://www.facebook.com/share/1ENwzbworU/?mibextid=wwXIfr" },
  { label: "instagram", href: "https://www.instagram.com/mitratech.eg?avpt=MTNsc3ZndDFuNXpqdQ%3D%3D&utm_source=qr" },
  
];

const isExternal = (href: string) => href.startsWith("http");

export default function CtaFooter() {
  return (
    <>
     

        

      {/* ===== الفوتر ===== */}
      <footer className="footer" dir="rtl">
        <div className="footer__inner">
          <div className="footer__col footer__brand">
            <h3 className="footer__brand-name">MITRA</h3>
            <p>لصيانة و بيع وشراء الاجهزة الكهربائية</p>
            
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">روابط</h4>
            <ul className="footer__list">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    {...(isExternal(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">تواصل</h4>
            <ul className="footer__list">
              {PHONES.map((p) => (
                <li key={p}>
                  <a href={`tel:${intl(p)}`}>{p}</a>
                </li>
              ))}
              
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          © ميترا. جميع الحقوق محفوظة.
        </div>
      </footer>
    </>
  );
}
