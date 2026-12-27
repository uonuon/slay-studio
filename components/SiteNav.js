"use client";
// Shared top navigation for the customer pages (home, shop, clip-in builder).
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="langtoggle">
      <button className={lang === "ar" ? "on" : ""} onClick={() => setLang("ar")}>ع</button>
      <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button>
    </div>
  );
}

// `onBook` (home page) scrolls to the styles; elsewhere the button links home.
export default function SiteNav({ onBook, shopOn = true, active = "" }) {
  const { t } = useLang();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const cur = (k) => (active === k ? { "aria-current": "page" } : {});
  return (
    <nav className={"nav" + (scrolled ? " scrolled" : "")}>
      <div className="nav-in">
        <a className="brand" href="/">
          <img src="/logo-slay-dark.png" alt="Slay Studio" width="719" height="542" />
        </a>
        <div className="nav-links">
          <a href="/#styles" {...cur("braids")}>{t("navBraids")}</a>
          {shopOn && <a href="/shop" {...cur("shop")}>{t("navShop")}</a>}
          <a href="/prices">{t("navPrices")}</a>
          <a href="/faq">{t("navFaq")}</a>
        </div>
        <LangToggle />
        {onBook
          ? <button className="cta cta-sm" onClick={onBook}>{t("ctaBookShort")}</button>
          : <a className="cta cta-sm" href="/#styles">{t("ctaBookShort")}</a>}
      </div>
    </nav>
  );
}
