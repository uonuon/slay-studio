"use client";
// Home-page sections for the handmade clip-in pieces, plus small shared atoms.
import { useState } from "react";
import { useLang, biName } from "@/lib/i18n";
import { biField } from "@/lib/i18n-shop";
import { cldImg, IMG } from "@/lib/img";

// Every AI-made photo carries this label.
export function AiTag() {
  const { t } = useLang();
  return <span className="aitag">{t("aiTag")}</span>;
}

// Owner uploads go through Cloudinary; the seeded campaign files are local.
export const pieceImg = (src, preset = IMG.card) => cldImg(src, preset);

export const activePieces = (shop) =>
  shop?.enabled ? (shop.products || []).filter((p) => p.active !== false && (p.name || p.nameAr)) : [];

// A row of the pieces — campaign photo, name, kind — each linking to its page.
export function PiecesStrip({ shop }) {
  const { lang, t } = useLang();
  const list = activePieces(shop);
  if (!list.length) return null;
  return (
    <section className="pieces">
      <div className="wrapx pieces-head">
        <div>
          <h2 className="sec-title">{t("piecesTitle")}</h2>
          <p className="sec-sub">{t("piecesSub")}</p>
        </div>
        <a className="textlink" href="/shop">{t("piecesAll")}</a>
      </div>
      <div className="pieces-row">
        {list.map((p) => {
          const ai = (p.ai || [])[0];
          const src = ai || (p.real || [])[0];
          return (
            <a key={p.id} className="piece" href={"/shop#" + p.id}>
              <span className="piece-img">
                {src && <img src={pieceImg(src)} alt="" loading="lazy" />}
                {ai && <AiTag />}
              </span>
              <span className="piece-name">{biName(p, lang)}</span>
              <span className="piece-line">{biField(p, "line", lang)}</span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

// The before / after stage: tap to clip the piece on and take it off.
export function ClipStage({ before, after, label }) {
  const { t } = useLang();
  const [on, setOn] = useState(true);
  return (
    <button type="button" className="stage" aria-pressed={on} aria-label={label || t("demoHint")} onClick={() => setOn((v) => !v)}>
      <img src={pieceImg(before, IMG.hero)} alt="" loading="lazy" />
      <img src={pieceImg(after, IMG.hero)} alt="" loading="lazy" className={"stage-after" + (on ? " show" : "")} />
      <span className="stage-switch" aria-hidden="true">
        <i className={on ? "" : "on"}>{t("demoOff")}</i>
        <i className={on ? "on" : ""}>{t("demoOn")}</i>
      </span>
      <AiTag />
    </button>
  );
}

// "It clips on. It comes off." — the one interactive moment on the home page.
export function ClipDemo({ shop }) {
  const { lang, t } = useLang();
  const list = activePieces(shop).filter((p) => p.before && p.after);
  const [idx, setIdx] = useState(0);
  if (!list.length) return null;
  const p = list[Math.min(idx, list.length - 1)];
  return (
    <section className="demo wrapx">
      <div className="demo-copy">
        <h2 className="sec-title">{t("demoTitle")}</h2>
        <p className="sec-sub">{t("demoSub")}</p>
        {list.length > 1 && (
          <div className="demo-picks" role="tablist">
            {list.map((x, i) => (
              <button key={x.id} role="tab" aria-selected={i === idx} className={i === idx ? "on" : ""} onClick={() => setIdx(i)}>
                {biName(x, lang)}
              </button>
            ))}
          </div>
        )}
        <p className="demo-attach">{biField(p, "attach", lang)}</p>
        <a className="cta" href={"/shop#" + p.id}>{t("viewPiece")}</a>
      </div>
      <ClipStage key={p.id} before={p.before} after={p.after} />
    </section>
  );
}

// The studio's promise: healthy braids. Dark band with two night photos.
export function PromiseBand() {
  const { t } = useLang();
  return (
    <section className="promise">
      <div className="wrapx promise-in">
        <div className="promise-photos">
          <span><img src="/campaign/twin-cairo.webp" alt="" loading="lazy" /><AiTag /></span>
          <span><img src="/campaign/burg-rooftop.webp" alt="" loading="lazy" /><AiTag /></span>
        </div>
        <div className="promise-copy">
          <h2 className="sec-title">{t("promiseTitle")}</h2>
          <p>{t("promiseBody")}</p>
          <ul>
            <li>{t("promiseA")}</li>
            <li>{t("promiseB")}</li>
            <li>{t("promiseC")}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
