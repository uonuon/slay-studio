"use client";
// /shop — the handmade clip-in pieces. Pick a piece, see how it clips on,
// send an order. The order is saved (dashboard → Orders) and then handed to
// WhatsApp, where the studio confirms it and takes the first payment.
import { useEffect, useMemo, useState } from "react";
import { store } from "@/lib/store";
import { waLink, toast, uid } from "@/lib/util";
import { track } from "@/lib/analytics";
import { IMG } from "@/lib/img";
import { useLang, biName } from "@/lib/i18n";
import { biField } from "@/lib/i18n-shop";
import { productPhotos, depositOf } from "@/lib/products";
import SiteNav from "./SiteNav";
import Lightbox from "./Lightbox";
import { AiTag, ClipStage, ClipDemo, activePieces, pieceImg } from "./HomeShop";

function Price({ p }) {
  const { t } = useLang();
  const was = +p.listPrice > +p.price ? +p.listPrice : 0;
  return +p.price > 0
    ? <span className="pprice">
        {was > 0 && <><s>{was.toLocaleString()}</s>{" "}</>}
        <b>{(+p.price).toLocaleString()}</b> {t("egp")}
        {was > 0 && <span className="poff">{t("offerTag")} −{Math.round((1 - p.price / was) * 100)}%</span>}
      </span>
    : <span className="pprice ask">{t("priceOnWa")}</span>;
}

function Gallery({ p, onZoom }) {
  const photos = useMemo(() => productPhotos(p), [p]);
  const [i, setI] = useState(0);
  const cur = photos[Math.min(i, photos.length - 1)];
  if (!cur) return <div className="gal"><div className="gal-main ph" /></div>;
  return (
    <div className="gal">
      <button type="button" className="gal-main" onClick={() => onZoom(pieceImg(cur.src, IMG.full))} aria-label="zoom">
        <img src={pieceImg(cur.src, IMG.hero)} alt="" />
        {cur.ai && <AiTag />}
      </button>
      {photos.length > 1 && (
        <div className="gal-thumbs">
          {photos.map((ph, k) => (
            <button type="button" key={ph.src + k} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={"photo " + (k + 1)}>
              <img src={pieceImg(ph.src, IMG.swatch)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function OrderForm({ p, settings, onDone }) {
  const { lang, t } = useLang();
  const shop = settings.shop;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("pickup");
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [qty, setQty] = useState(0); // optional extra piece (e.g. curly fringe)

  const submit = async () => {
    if (!name.trim() || !phone.trim()) return toast(t("orderNeedName"));
    if (method === "delivery" && !area.trim()) return toast(t("orderNeedArea"));
    setBusy(true);
    const extraOn = qty > 0 && +p.extraPrice > 0;
    const price = (+p.price || 0) + (extraOn ? qty * +p.extraPrice : 0);
    const id = uid();
    const o = {
      id, ref: id.slice(-5).toUpperCase(), createdAt: Date.now(), status: "new", source: "shop",
      productId: p.id, productName: (p.name || p.nameAr) + (extraOn ? ` + ${qty}× ${p.extraName || p.extraNameAr}` : ""), kind: p.kind || "",
      extraQty: extraOn ? qty : 0,
      price, deposit: depositOf(price, shop),
      clientName: name.trim(), clientPhone: phone.trim(),
      method, area: method === "delivery" ? area.trim() : "", note: note.trim(), lang,
    };
    // Saving must never block the sale: if it fails, WhatsApp still carries the order.
    try { await store.createOrder(o); } catch (e) { o.unsaved = true; }
    track("book", { name: "piece:" + o.productName, value: price || undefined });
    setBusy(false);
    onDone(o);
  };

  return (
    <div className="card order">
      <h2 className="order-title">{t("orderTitle")}</h2>
      <label>{t("orderName")}</label>
      <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      <label>{t("orderPhone")}</label>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01X XXXX XXXX" inputMode="tel" autoComplete="tel" dir="ltr" />
      <label>{t("orderHow")}</label>
      <div className="chips">
        {[["pickup", t("orderPickup")], ["delivery", t("orderDelivery")]].map(([k, lab]) => (
          <div key={k} role="button" tabIndex={0} className={"chip" + (method === k ? " on" : "")}
            onClick={() => setMethod(k)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setMethod(k)}>
            <div className="cs">{lab}</div>
          </div>
        ))}
      </div>
      {method === "delivery" && (
        <>
          <label>{t("orderArea")}</label>
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder={t("orderAreaPh")} />
          <small className="note">{+shop.deliveryFee > 0 ? t("deliveryFeeLine", { n: (+shop.deliveryFee).toLocaleString() }) : t("deliveryAsk")}</small>
        </>
      )}
      {+p.extraPrice > 0 && (p.extraName || p.extraNameAr) && (
        <div className="xtra">
          {p.extraImg && <img src={pieceImg(p.extraImg, IMG.swatch)} alt="" loading="lazy" />}
          <div className="xtra-txt">
            <b>{lang === "ar" ? (p.extraNameAr || p.extraName) : (p.extraName || p.extraNameAr)}</b>
            <span>{t("extraEach", { n: (+p.extraPrice).toLocaleString() })}</span>
          </div>
          <div className="xtra-qty" role="group" aria-label={p.extraName}>
            <button type="button" aria-label="−" onClick={() => setQty((q) => Math.max(0, q - 1))}>−</button>
            <output>{qty}</output>
            <button type="button" aria-label="+" onClick={() => setQty((q) => Math.min(6, q + 1))}>+</button>
          </div>
        </div>
      )}
      {qty > 0 && +p.price > 0 && <small className="note">{t("orderTotal", { n: ((+p.price) + qty * +p.extraPrice).toLocaleString() })}</small>}
      <label>{t("orderNote")}</label>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("orderNotePh")} rows={2} />
      <button className="cta full" disabled={busy} onClick={submit}>{busy ? t("orderSending") : t("orderSend")}</button>
      <small className="note">{t("factPay", { pct: shop.depositPct ?? 50 })}</small>
    </div>
  );
}

function OrderDone({ o, p, settings, onBack }) {
  const { lang, t } = useLang();
  const pct = settings.shop.depositPct ?? 50;
  const msg = t("waOrder", {
    product: o.productName,
    how: o.method === "delivery" ? t("orderDelivery") : t("orderPickup"),
    area: o.area ? " (" + o.area + ")" : "",
    name: o.clientName, id: o.ref,
    note: o.note ? t("waOrderNote", { note: o.note }) : "",
    price: o.price > 0 ? t("waOrderPrice", { n: o.price.toLocaleString(), dep: o.deposit.toLocaleString() }) : "",
  });
  const send = () => track("whatsapp", { name: "piece:" + o.productName, value: o.price || undefined });
  return (
    <div className="card order done" role="status">
      <h2 className="order-title">{t("orderDoneTitle")}</h2>
      <p className="done-ref">{t("orderRef", { id: o.ref })} · {biName(p, lang)}</p>
      <p>{t("orderDoneBody")}</p>
      <a className="btn wa full" href={waLink(settings.whatsapp, msg)} target="_blank" rel="noopener noreferrer" onClick={send}>{t("orderWa")}</a>
      <p className="done-pay">
        {o.price > 0 ? t("orderDoneDeposit", { n: o.deposit.toLocaleString(), pct }) : t("orderDoneNoPrice", { pct })}
      </p>
      {o.price > 0 && settings.instapayUrl && (
        <a className="cta cta-ghost full" href={settings.instapayUrl} target="_blank" rel="noopener noreferrer">{t("orderPayInsta")}</a>
      )}
      <button className="textlink" onClick={onBack}>{t("orderAnother")}</button>
    </div>
  );
}

function Piece({ p, settings, onBack, onZoom }) {
  const { lang, t } = useLang();
  const shop = settings.shop;
  const [done, setDone] = useState(null);
  useEffect(() => { track("view_style", { name: "piece:" + (p.name || p.nameAr), value: +p.price || undefined }); }, [p.id]);
  return (
    <div className="pview viewfade">
      <button className="textlink pback" onClick={onBack}>{t("backToPieces")}</button>
      <div className="pgrid">
        <Gallery p={p} onZoom={onZoom} />
        <div className="pinfo">
          <p className="pkind">{t("kind_" + (p.kind || "braids"))}</p>
          <h1 className="pname">{biName(p, lang)}</h1>
          <p className="pline">{biField(p, "line", lang)}</p>
          <p className="pmeta"><Price p={p} /></p>

          <h2 className="psub">{t("howClips")}</h2>
          <p className="pattach">{biField(p, "attach", lang)}</p>
          {p.before && p.after && <ClipStage before={p.before} after={p.after} />}

          <h2 className="psub">{t("whatYouGet")}</h2>
          <ul className="pget">
            <li>{t("getPiece")}</li>
            <li>{t("getBag")}</li>
            <li>{t("getHelp")}</li>
            <li>{+shop.leadDays > 0 ? t("leadDaysLine", { n: +shop.leadDays }) : t("leadAsk")}</li>
          </ul>

          <h2 className="psub">{t("careTitle")}</h2>
          <ul className="pget">
            <li>{t("careColour")}</li>
            <li>{t("careHair")}</li>
            <li>{t("careHeat")}</li>
            <li>{t("careLife")}</li>
            {(p.kind === "curly" || p.wavy) && <li>{t("careCurly")}</li>}
            <li>{t("careNoReturn")}</li>
          </ul>

          {done
            ? <OrderDone o={done} p={p} settings={settings} onBack={onBack} />
            : <OrderForm p={p} settings={settings} onDone={setDone} />}
        </div>
      </div>
    </div>
  );
}

export default function Shop() {
  const { lang, t } = useLang();
  const [settings, setSettings] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [zoom, setZoom] = useState(null);

  useEffect(() => {
    (async () => { await store.init(); setSettings(await store.getSettings()); })();
    const fromHash = () => setOpenId(window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : null);
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const shop = settings?.shop;
  const list = activePieces(shop);
  const open = list.find((p) => p.id === openId) || null;
  const go = (id) => {
    if (id) window.location.hash = id;
    else history.pushState("", document.title, window.location.pathname + window.location.search), setOpenId(null);
    window.scrollTo({ top: 0 });
  };
  const clipOn = !!(settings?.clipins?.enabled && (settings.clipins.types || []).length);
  const pct = shop?.depositPct ?? 50;

  return (
    <div className="site">
      <SiteNav active="shop" />
      <main className="shop wrapx">
        {!settings && <div className="lookgrid skel" aria-hidden="true">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skelcard" />)}</div>}

        {settings && open && <Piece key={open.id} p={open} settings={settings} onBack={() => go(null)} onZoom={setZoom} />}

        {settings && !open && (
          <>
            <header className="shophead">
              <h1 className="shop-title">{t("shopTitle")}</h1>
              <p className="shop-lede">{t("shopLede")}</p>
              <ul className="facts">
                <li>{t("factMade")}</li>
                <li>{t("factPay", { pct })}</li>
                <li>{t("factWhere")}</li>
              </ul>
            </header>

            {!list.length && (
              <div className="emptynote">
                {t("shopEmpty")}
                <div style={{ marginTop: 16 }}><a className="btn wa" href={waLink(settings.whatsapp, "")} target="_blank" rel="noopener noreferrer">{t("chatOnWa")}</a></div>
              </div>
            )}

            <div className="pcards">
              {list.map((p) => {
                const cover = productPhotos(p)[0];
                return (
                  <a key={p.id} className="pcard" href={"#" + p.id} onClick={(e) => { e.preventDefault(); go(p.id); }}>
                    <span className="pcard-img">
                      {cover && <img src={pieceImg(cover.src)} alt="" loading="lazy" />}
                      {cover?.ai && <AiTag />}
                    </span>
                    <span className="pcard-kind">{t("kind_" + (p.kind || "braids"))}</span>
                    <span className="pcard-name">{biName(p, lang)}</span>
                    <span className="pcard-line">{biField(p, "line", lang)}</span>
                    <Price p={p} />
                  </a>
                );
              })}
            </div>

            <ClipDemo shop={shop} />

            {clipOn && (
              <aside className="custom">
                <div>
                  <h2 className="sec-title">{t("customTitle")}</h2>
                  <p className="sec-sub">{t("customSub")}</p>
                </div>
                <a className="cta cta-ghost" href="/clip-ins">{t("customBtn")}</a>
              </aside>
            )}
            <p className="ainote">{t("aiNote")}</p>
          </>
        )}
      </main>
      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
