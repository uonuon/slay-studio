"use client";
import { useEffect, useMemo, useState } from "react";
import { LANES } from "@/lib/config";
import { groupStyles, hrs } from "@/lib/util";
import { cldImg, IMG } from "@/lib/img";
import { store } from "@/lib/store";
import { useLang, laneLabel, tName, fmtTime } from "@/lib/i18n";

// (AggregateRating JSON-LD moved server-side into components/SeoSections.js
// so non-JS crawlers see it too — one HairSalon entity, no duplicates.)

// dark placeholder gradient per lane (used until a style photo is uploaded)
const LANE_GRAD = {
  "Slay Studio": "linear-gradient(150deg,#3A1F42,#22132B)",
  "Little Slays": "linear-gradient(150deg,#4A1B3C,#2A1226)",
  "Signature": "linear-gradient(150deg,#3C1530,#1E0F1E)",
};

export default function Home({ services, settings, onPick, mode = "studio", setMode, clipOn = false }) {
  const { lang, t } = useLang();
  const home = mode === "home";
  const [filter, setFilter] = useState("all");
  const [reviews, setReviews] = useState([]);
  // in home-service mode only show styles the owner marked available for home
  const grps = groupStyles(home ? services.filter((s) => s.homeOk) : services);

  // owner-defined ordering (with safe fallbacks)
  const laneOrder = [...(settings?.laneOrder || LANES), ...LANES.filter((l) => !(settings?.laneOrder || LANES).includes(l))];
  const groupOrder = settings?.groupOrder || {};
  const orderedGroups = (lane) => {
    const list = grps.filter((g) => g.lane === lane);
    const ord = groupOrder[lane] || [];
    return list.slice().sort((a, b) => {
      const ia = ord.indexOf(a.group), ib = ord.indexOf(b.group);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  };

  useEffect(() => {
    (async () => { try { setReviews(await store.listReviews()); } catch (e) {} })();
  }, []);

  const sortedReviews = [...reviews].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  // enter the home-service flow and jump up to the styles to pick one
  const goHomeService = () => {
    if (setMode) setMode("home");
    if (typeof document !== "undefined") {
      setTimeout(() => {
        const el = document.getElementById("styles");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  // colour band — pull real shades from the owner's colour sets (skip if none)
  const swatches = useMemo(() => {
    if (!settings?.colorsEnabled) return [];               // colour feature off → hide the homepage band
    const seen = new Set(), out = [];
    for (const cs of settings?.colorSets || [])
      for (const c of cs.colors || []) {
        const key = (c.name || c.hex || "").toLowerCase();
        if (key && !seen.has(key)) { seen.add(key); out.push(c); }
        if (out.length >= 5) break;
      }
    return out;
  }, [settings?.colorSets]);

  const addr = (lang === "ar" ? settings?.address : settings?.addressEn) || settings?.address || settings?.addressEn;
  const pct = settings?.depositPct ?? 20;
  const tabs = [["all", t("all")], ...laneOrder.filter((l) => orderedGroups(l).length).map((l) => [l, laneLabel(l, lang, "short")])];

  return (
    <>
      {/* how booking works — a real sequence, so it is numbered */}
      {!home && (
        <section className="steps4 wrapx" aria-label={t("stepsTitle")}>
          <h2 className="steps4-title">{t("stepsTitle")}</h2>
          <ol>
            <li>{t("step1")}</li>
            <li>{t("step2")}</li>
            <li>{t("step3", { pct })}</li>
            <li>{t("step4")}</li>
          </ol>
        </section>
      )}

      <section className="catalog wrapx" id="styles">
        {home && (
          <div className="homehint">
            <span>{t("homeServiceHint")}</span>
            <button className="textlink" onClick={() => setMode && setMode("studio")}>{t("backToStudio")}</button>
          </div>
        )}

        <div className="catalog-head">
          <h2 className="sec-title">{t("stylesTitle")}</h2>
          {tabs.length > 2 && (
            <div className="tabs" role="tablist">
              {tabs.map(([k, lab]) => (
                <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>
                  {lab}
                </button>
              ))}
            </div>
          )}
        </div>

        {!services.length && <div className="emptynote">{t("setupMenu")}</div>}
        {home && services.length > 0 && grps.length === 0 && <div className="emptynote">{t("noHomeServices")}</div>}

        {laneOrder
          .filter((L) => (filter === "all" || filter === L) && orderedGroups(L).length)
          .map((L) => {
            const list = orderedGroups(L);
            return (
              <div key={L} className="lane">
                <h3 className="lane-title">{laneLabel(L, lang, "full")}</h3>
                <div className="lookgrid">
                  {list.map((g) => {
                    const prices = g.opts.map((o) => o.price);
                    const durs = g.opts.map((o) => o.dur);
                    const img = g.opts.find((o) => o.img)?.img;
                    const lo = Math.min(...prices);
                    const sub =
                      g.opts.length > 1
                        ? t("stylesN", { n: g.opts.length })
                        : Math.min(...durs) === Math.max(...durs)
                          ? (durs[0] < 60 ? t("aboutMin", { n: durs[0] }) : t("aboutHrs", { n: hrs(durs[0]) }))
                          : t("aboutHrsRange", { a: hrs(Math.min(...durs)), b: hrs(Math.max(...durs)) });
                    const hp = g.opts.map((o) => +o.homePrice || 0).filter((p) => p > 0);
                    const price = home
                      ? (hp.length ? t("fromPrice", { n: Math.min(...hp).toLocaleString() }) : t("homeService"))
                      : t("fromPrice", { n: lo.toLocaleString() });
                    return (
                      <button key={g.group} type="button" className="look" onClick={() => onPick(g)}>
                        <span className="look-img" style={img ? { backgroundImage: `url(${cldImg(img, IMG.card)})` } : { background: LANE_GRAD[L] || LANE_GRAD["Slay Studio"] }}>
                          {!img && <span className="look-mono">{tName(g.group, lang).charAt(0)}</span>}
                        </span>
                        <span className="look-name">{tName(g.group, lang)}</span>
                        <span className="look-meta"><span className="look-price">{price}</span><span>{sub}</span></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </section>

      {/* clip-in braids: the daylight section — replaces the old split entry screen */}
      {clipOn && !home && (
        <section className="clipfeat">
          <div className="wrapx clipfeat-in">
            <a className="clipfeat-photo" href="/clip-ins" aria-hidden="true" tabIndex={-1}>
              <img src="/hero-clip.jpg" alt="" width="720" height="1280" loading="lazy" />
            </a>
            <div className="clipfeat-copy">
              <p className="clipfeat-kicker">{t("clipKicker")}</p>
              <h2 className="sec-title">{t("gateClipTitle")}</h2>
              <p>{t("gateClipSub")}</p>
              <a className="cta cta-dark" href="/clip-ins">{t("clipBandBtn")}</a>
            </div>
          </div>
        </section>
      )}

      {swatches.length > 0 && (
        <section className="shades wrapx">
          <div>
            <h2 className="sec-title">{t("colourTitle")}</h2>
            <p className="sec-sub">{t("colourSub")}</p>
          </div>
          <div className="shades-row">
            {swatches.map((c) => (
              <div className="shade" key={c.id || c.name}>
                <i style={c.img ? { backgroundImage: `url(${cldImg(c.img, IMG.swatch)})` } : { background: c.hex || "#888" }} />
                <span>{c.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {sortedReviews.length > 0 && (
        <section className="loved">
          <div className="wrapx"><h2 className="sec-title">{t("reviewsHeading")}</h2></div>
          <div className="loved-strip">
            {sortedReviews.map((r) => {
              const rate = Math.max(1, Math.min(5, r.rating || 5));
              return (
                <figure key={r.id} className={"lovecard" + (r.img ? " shot" : "")}>
                  {r.img
                    ? <img src={cldImg(r.img, IMG.review)} alt={t("reviewsHeading")} loading="lazy" />
                    : (
                      <>
                        <span className="rate" aria-label={rate + "/5"}>{"★".repeat(rate)}</span>
                        {r.text ? <blockquote>{r.text}</blockquote> : null}
                        <figcaption>{r.name}</figcaption>
                      </>
                    )}
                </figure>
              );
            })}
          </div>
        </section>
      )}

      <section className="visit wrapx">
        {(addr || settings?.mapsUrl) && (
          <div className="visit-card">
            <h2 className="sec-title">{t("visitTitle")}</h2>
            {addr && <p className="visit-addr">{addr}</p>}
            {settings?.openTime && settings?.closeTime && (
              <p className="visit-hours">{t("openHours", { a: fmtTime(settings.openTime, lang), b: fmtTime(settings.closeTime, lang) })}</p>
            )}
            {settings?.mapsUrl && (
              <a className="cta cta-ghost" href={settings.mapsUrl} target="_blank" rel="noopener noreferrer">{t("getDirections")}</a>
            )}
          </div>
        )}
        {setMode && !home && (
          <div className="visit-card alt">
            <h2 className="sec-title">{t("homeCtaTitle")}</h2>
            <p className="visit-addr">{t("homeCtaSub")}</p>
            <button className="cta cta-ghost" onClick={goHomeService}>{t("homeCtaBtn")}</button>
          </div>
        )}
      </section>
    </>
  );
}
