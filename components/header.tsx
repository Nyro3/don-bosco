import Link from "next/link";
import logo from "../public/img/logo.png";
import CartButton from "./CartButton";
import AccountMenu from "./AccountMenu";

import "./header.css"

function Header() {
  return ( <div className="header-container">
    <header className="header">
    <img src={logo.src} alt="Logo" className="logo"  width={220} height={110} />
          <div className="text-container">
    </div>

<Link href="/home" className="link">الرئيسية</Link>
<Link href="/ourSirvce" className="link">خدماتنا </Link>
<Link href="/Contact" className="link">اتصل بنا</Link>
<Link href="/reviews" className="link">آراء العملاء</Link>
<Link href="/appliances" className="link">طلب جهاز</Link>
<Link href="/maintenance" className="link">طلب صيانة</Link>
<Link href="/spare-parts" className="link">طلب اكسسوارات</Link>
<Link href="/sell" className="link">بيع جهازك</Link>
<div className="order ">  <Link href="/maintenance" className="link">طلب صيانة</Link> </div>
<CartButton />
<AccountMenu />

    </header>
  </div>);
}
export default Header;
