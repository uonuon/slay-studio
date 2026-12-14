"use client";
import { useLang } from "@/lib/i18n";

// Home hero: heavy headline on paper + a photo collage. The small pill photo
// is the way into the clip-in shop; the spinning seal books.
export default function Hero({ onBook, depositPct = 20, clipOn = false }) {
  const { t, lang } = useLang();
  const seal = (t("sealText") + " ").repeat(2);
  return (
    <header className="hero">
      <div className="hero-copy">
        <p className="hero-place">{t("heroPlace")}</p>
        <h1 className="hero-title">{t("heroTitleA")} {t("heroTitleB")}</h1>
        <p className="hero-lede">{t("heroLede")}</p>
        <div className="hero-actions">
          <button className="cta" onClick={onBook}>{t("ctaBook")}</button>
          {clipOn && <a className="cta cta-ghost" href="/clip-ins">{t("navClipLink")}</a>}
        </div>
        <p className="hero-note">
          <span className="rate" aria-hidden="true">★★★★★</span>
          <span>{t("factRating")}</span>
          <span>{t("factDeposit", { pct: depositPct })}</span>
        </p>
      </div>

      <div className="collage">
        <figure className="ctile ctile-main">
          <img src="/hero-braids.jpg" alt={t("heroAlt")} width="944" height="1118" fetchPriority="high" />
        </figure>
        {clipOn && (
          <a className="ctile ctile-clip" href="/clip-ins">
            <img src="/hero-clip.jpg" alt="" width="720" height="1280" />
            <span className="sticker">{t("navClipLink")}</span>
          </a>
        )}
        <button className="seal" onClick={onBook} aria-label={t("ctaBook")}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <defs><path id="sealpath" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" /></defs>
            <text><textPath href="#sealpath" startOffset="0" textLength="270" lengthAdjust="spacing">{seal.trim()}</textPath></text>
          </svg>
          <span className="seal-mid">{t("ctaBookShort")}</span>
        </button>
      </div>
    </header>
  );
}
