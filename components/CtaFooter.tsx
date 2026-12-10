import "./CtaFooter.css";

const PHONES = ["01034036459"];


const intl = (phone: string) => `+2${phone}`;

const LINKS = [
  
 
  { label: "facebook", href: "https://www.facebook.com/share/1EMW5CaCk2/?mibextid=wwXIfr" },
  { label: "instagaram", href: "https://www.instagram.com/donbosco.tech?dmpr=MTNsc3ZndDFuNXpqdQ%3D%3D&utm_source=qr" },
  
];

const isExternal = (href: string) => href.startsWith("http");

export default function CtaFooter() {
  return (
    <>
    

      {/* ===== الفوتر ===== */}
      <footer className="footer" dir="rtl">
        <div className="footer__inner">
          <div className="footer__col footer__brand">
            <h3 className="footer__brand-name">دون بوسكو تيك</h3>
            <p>لصيانة و بيع الاجهزة المنزلية</p>
            <small>don Bosco tech</small>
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
              <li>
                
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          © دونبوسكو تيك. جميع الحقوق محفوظة. 
        </div>
      </footer>
    </>
  );
}
