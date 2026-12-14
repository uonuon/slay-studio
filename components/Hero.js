"use client";
import { useLang } from "@/lib/i18n";
import Braid from "./Braid";

// Home hero: the headline, the studio's own neon-wall portrait, and the
// signature braid hanging over the photo's edge (it weaves in once on load).
export default function Hero({ onBook, depositPct = 20, clipOn = false }) {
  const { t } = useLang();
  return (
    <header className="hero">
      <div className="hero-copy">
        <h1 className="hero-title">
          <span>{t("heroTitleA")}</span>
          <span>{t("heroTitleB")}</span>
        </h1>
        <p className="hero-lede">{t("heroLede")}</p>
        <div className="hero-actions">
          <button className="cta" onClick={onBook}>{t("ctaBook")}</button>
          {clipOn && <a className="textlink" href="/clip-ins">{t("heroClip")}</a>}
        </div>
        <p className="hero-note">
          <span className="rate" aria-hidden="true">★★★★★</span>
          <span>{t("factRating")}</span>
          <span>{t("factDeposit", { pct: depositPct })}</span>
        </p>
      </div>

      <div className="hero-art">
        <div className="hero-photo">
          <img src="/hero-braids.jpg" alt={t("heroAlt")} width="944" height="1118" fetchPriority="high" />
        </div>
        <Braid className="hero-braid" />
      </div>
    </header>
  );
}
