"use client";
import { useLang } from "@/lib/i18n";
import { AiTag } from "./HomeShop";

// Home hero: one full-bleed campaign photo. The photo keeps calm sky on one
// side (wide) or on top (phones) so the headline sits on the picture itself.
export default function Hero({ onBook, shopOn = false }) {
  const { t } = useLang();
  return (
    <header className="lhero">
      <div className="lhero-media">
        <picture>
          <source media="(min-width: 820px)" srcSet="/campaign/curly-desert-hero-wide.webp" />
          <img className="lhero-img" src="/campaign/curly-desert-hero-tall.webp" alt={t("heroAlt")} fetchPriority="high" />
        </picture>
        <AiTag />
      </div>
      <div className="lhero-copy">
        <h1 className="lhero-title">
          <span>{t("heroTitleA")}</span>
          <span>{t("heroTitleB")}</span>
        </h1>
        <div className="lhero-below">
          <p className="lhero-lede">{t("heroLede")}</p>
          <div className="lhero-actions">
            <button className="cta" onClick={onBook}>{t("ctaBook")}</button>
            {shopOn && <a className="textlink" href="/shop">{t("heroShop")}</a>}
          </div>
        </div>
      </div>
    </header>
  );
}
