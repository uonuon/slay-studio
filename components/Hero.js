"use client";
import { useLang } from "@/lib/i18n";

// Studio home hero: a real studio photo beside the headline. Clip-in pieces
// have their own page and are not shown here.
export default function Hero({ onBook }) {
  const { t } = useLang();
  return (
    <header className="lhero lhero-studio">
      <div className="lhero-media">
        <img className="lhero-img" src="/hero-braids.jpg" alt={t("heroAlt")} width="944" height="1118" fetchPriority="high" />
      </div>
      <div className="lhero-copy">
        <h1 className="lhero-title"><span>{t("heroTitleA")}</span><span>{t("heroTitleB")}</span></h1>
        <div className="lhero-below">
          <p className="lhero-lede">{t("heroLede")}</p>
          <div className="lhero-actions">
            <button className="cta" onClick={onBook}>{t("ctaBook")}</button>
          </div>
        </div>
      </div>
    </header>
  );
}
