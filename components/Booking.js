"use client";
import { useEffect, useMemo, useState } from "react";
import { LANE_META } from "@/lib/config";
import { store } from "@/lib/store";
import { availableStarts, dstr, hrs, t2m, todayStr, uid, toast, isDayFullyBlocked, findPromo, applyPromo, waLink } from "@/lib/util";
import { track } from "@/lib/analytics";
import { cldImg, IMG } from "@/lib/img";
import { useLang, tVariant, tName, dayShort, fmtDateL, fmtTime, biName } from "@/lib/i18n";
import Lightbox from "./Lightbox";

export default function Booking({ sel, setSel, settings, onBack, onBooked }) {
  const { lang, t } = useLang();
  const home = sel.mode === "home"; // home-service request: no price/slot/deposit, ends in WhatsApp
  const group = sel.family; // category object: { group, lane, opts: [{...service, variant}] }
  const groupImg = group.opts.find((o) => o.img)?.img;
  const [service, setService] = useState(sel.service || null);
  const [date, setDate] = useState(sel.date || todayStr());
  const [starts, setStarts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [start, setStart] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [color, setColor] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [promoInput, setPromoInput] = useState("");
  const [addr, setAddr] = useState("");
  const [noExt, setNoExt] = useState(false); // "without extensions" — only offered when the owner set that price
  const [agree, setAgree] = useState(false); // booking policy accepted
  const [picked, setPicked] = useState([]); // ids of chosen add-ons
  const addons = (settings.addons || []).filter((a) => a.active && (a.name || a.nameAr) && (!(a.groups || []).length || a.groups.includes(group.group)));
  const chosen = addons.filter((a) => picked.includes(a.id));
  const addonsSum = chosen.reduce((s, a) => s + (+a.price || 0), 0);

  const colors = useMemo(() => {
    if (!settings.colorsEnabled) return [];                 // colour feature off → no picker / no add-on
    const cs = (settings.colorSets || []).find((c) => c.id === service?.colorSet);
    return cs?.colors || [];
  }, [service, settings.colorSets, settings.colorsEnabled]);
  useEffect(() => { setColor(null); setNoExt(false); }, [service]);
  const promo = useMemo(() => findPromo(settings, promoInput), [settings, promoInput]);
  const canNoExt = home ? +service?.homeNoExtPrice > 0 : +service?.noExtPrice > 0;
  const studioPrice = noExt && canNoExt ? +service.noExtPrice : (service?.price || 0);
  const base = studioPrice + (color?.price || 0) + addonsSum;
  const total = applyPromo(base, promo);

  // 28-day strip
  const dates = useMemo(() => {
    const arr = [];
    const base = new Date();
    for (let i = 0; i < 28; i++) {
      const cur = new Date(base);
      cur.setDate(base.getDate() + i);
      const str = dstr(cur);
      arr.push({ str, dow: cur.getDay(), dn: cur.getDate(), work: settings.workDays.includes(cur.getDay()) && !isDayFullyBlocked(settings, str) });
    }
    return arr;
  }, [settings.workDays, settings.blocks]);

  useEffect(() => {
    let alive = true;
    if (!service) { setStarts([]); return; }
    setLoading(true); setStart(null);
    (async () => {
      const ivs = await store.dayIntervals(date);
      if (!alive) return;
      setStarts(availableStarts(date, service.dur, settings, ivs));
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [service, date, settings]);

  const submit = async () => {
    if (colors.length && !color) return toast(t("pickColorFirst"));
    if (!start) return toast(t("pickTimeFirst"));
    if (!name.trim() || !phone.trim()) return toast(t("addNamePhone"));
    if (!agree) return toast(t("policyFirst"));
    const b = {
      id: uid(), serviceId: service.id, serviceName: service.name, price: total, dur: service.dur,
      color: color?.name || "", colorHex: color?.hex || "",
      promoCode: promo?.code || "", discountPct: promo?.pct || 0,
      noExt: noExt && canNoExt, policyAccepted: true,
      addons: chosen.map((a) => ({ name: a.name || a.nameAr, price: +a.price || 0 })),
      date, start, clientName: name.trim(), clientPhone: phone.trim(), status: "pending", createdAt: Date.now(),
    };
    // Persist without the (heavy) image; pass it to the confirm screen in memory only.
    try {
      await store.createBooking(b);
      track("book", { name: service.name, value: service.price });
      onBooked({ ...b, img: service.img || groupImg || "" });
    } catch (e) { toast(t("slotTaken")); setStart(null); }
  };

  // Home-service request → open WhatsApp with style + preferred date + address.
  // No booking is saved; the owner adds it (with the agreed price) after chatting.
  const submitHome = () => {
    if (!name.trim() || !phone.trim()) return toast(t("addNamePhone"));
    if (!addr.trim()) return toast(t("addAddress"));
    const svcName = tName(service.name, lang) + (noExt && canNoExt ? " · " + t("noExt") : "");
    const msg = t("waHome", {
      service: svcName, price: homePrice > 0 ? ` — ${homePrice.toLocaleString()} ${t("egp")}` : "",
      date: fmtDateL(date, lang), address: addr.trim(),
      name: name.trim(), phone: phone.trim(),
    });
    track("whatsapp", { name: "home:" + service.name });
    if (typeof window !== "undefined") window.open(waLink(settings.whatsapp, msg), "_blank", "noopener");
  };

  // only the photos of the chosen size; before a size is picked, those of the first size.
  // A size with no photos of its own borrows the first one that has some.
  const photosOf = (o) => (o ? [o.img, ...(o.imgs || [])].filter(Boolean) : []);
  const firstWithPhotos = group.opts.find((o) => photosOf(o).length);
  const shots = Array.from(new Set(photosOf(service).length ? photosOf(service) : photosOf(firstWithPhotos)));
  const [shot, setShot] = useState(0);
  useEffect(() => { setShot(0); }, [service]);
  const styleImg = shots[Math.min(shot, shots.length - 1)] || service?.img || groupImg;

  const groups = [
    [t("morning"), (tm) => t2m(tm) < 720],
    [t("afternoon"), (tm) => t2m(tm) >= 720 && t2m(tm) < 1020],
    [t("evening"), (tm) => t2m(tm) >= 1020],
  ];

  const prices = group.opts.map((o) => o.price);
  const durs = group.opts.map((o) => o.dur);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  // home-service prices (owner-set, separate from studio price); may be unset (0)
  const homePrices = group.opts.map((o) => +o.homePrice || 0).filter((p) => p > 0);
  const homePrice = noExt && canNoExt ? +service.homeNoExtPrice : (+service?.homePrice || 0);
  const homePriceLabel = service
    ? (homePrice > 0 ? homePrice.toLocaleString() : "")
    : (homePrices.length ? (Math.min(...homePrices) === Math.max(...homePrices) ? Math.min(...homePrices).toLocaleString() : Math.min(...homePrices).toLocaleString() + "+") : "");
  // each size shows its own description; before a size is picked, the first size's
  const desc = (service ? service.description : group.opts[0]?.description) || group.opts.find((o) => o.description)?.description || "";
  const priceLabel = service ? total.toLocaleString() : (lo === hi ? lo.toLocaleString() : lo.toLocaleString() + "+");
  const durLabel = service
    ? t("aboutHours", { n: hrs(service.dur) })
    : (Math.min(...durs) === Math.max(...durs) ? t("aboutHours", { n: hrs(durs[0]) }) : t("aboutHrsRange", { a: hrs(Math.min(...durs)), b: hrs(Math.max(...durs)) }));

  return (
    <div className="bookgrid">
      <div className="book-media">
        {styleImg
          ? <div className="styleimg zoomable" style={{ backgroundImage: `url(${cldImg(styleImg, IMG.hero)})` }} onClick={() => setZoom(cldImg(styleImg, IMG.full))} />
          : <div className="styleimg ph">{LANE_META[group.lane]?.emoji || "✨"}</div>}
        {shots.length > 1 && (
          <div className="stylethumbs" role="tablist" aria-label={t("morePhotos")}>
            {shots.map((src, i) => (
              <button key={src} type="button" role="tab" aria-selected={i === shot} className={i === shot ? "on" : ""}
                style={{ backgroundImage: `url(${cldImg(src, IMG.swatch)})` }} onClick={() => setShot(i)} />
            ))}
          </div>
        )}
      </div>

      <div className="book-panel">
        <div className="steps">
          <span className="s">{t("stStyle")}</span><span className="ln" /><span className="s on">{t("stTime")}</span><span className="ln" /><span className="s">{t("stYou")}</span>
        </div>

        <div className="book-detail">
          <h2 className="book-name">{tName(group.group, lang)}</h2>
          {desc && <p className="book-desc">{desc}</p>}
          <div className="book-metaline">
            {home
              ? (homePriceLabel
                  ? <><span className="book-price">{homePriceLabel} <span className="cur">{t("egp")}</span></span><span className="book-dot">·</span></>
                  : <span className="book-homeprice">🏠 {t("priceAfterChat")}</span>)
              : <>
                  <span className="book-price">{priceLabel} <span className="cur">{t("egp")}</span></span>
                  {promo && service && <span className="book-was">{base.toLocaleString()}</span>}
                  <span className="book-dot">·</span>
                </>}
            <span className="book-dur">{durLabel}</span>
            {color && <><span className="book-dot">·</span><span className="book-dur">{color.name}</span></>}
          </div>
        </div>

      {group.opts.length > 1 && (
        <div className="card">
          <label>{t("chooseSize")}</label>
          <div className="chips">
            {group.opts.map((o) => (
              <div
                key={o.id}
                className={"chip" + (service && service.id === o.id ? " on" : "")}
                onClick={() => { setService(o); setSel((s) => ({ ...s, service: o })); }}
              >
                <div className="cs">{tVariant(o, lang)}</div>
                <div className="cp">{home ? (+o.homePrice ? `${(+o.homePrice).toLocaleString()} · ${hrs(o.dur)}h` : `${hrs(o.dur)}h`) : `${o.price.toLocaleString()} · ${hrs(o.dur)}h`}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {service && canNoExt && (
        <div className="card">
          <label>{t("extLabel")}</label>
          <div className="chips">
            {[[false, t("withExt"), home ? +service.homePrice : service.price], [true, t("noExt"), home ? +service.homeNoExtPrice : +service.noExtPrice]].map(([v, lab, p]) => (
              <div key={lab} className={"chip" + (noExt === v ? " on" : "")} onClick={() => setNoExt(v)}>
                <div className="cs">{lab}</div>
                <div className="cp">{p > 0 ? `${p.toLocaleString()} ${t("egp")}` : t("priceAfterChat")}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {service && !home && addons.length > 0 && (
        <div className="card">
          <label>{t("addonsTitle")}</label>
          <div className="chips">
            {addons.map((a) => {
              const on = picked.includes(a.id);
              return (
                <div key={a.id} role="checkbox" aria-checked={on} tabIndex={0} className={"chip" + (on ? " on" : "")}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== a.id) : [...p, a.id]))}
                  onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.currentTarget.click(); } }}>
                  <div className="cs">{biName(a, lang)}</div>
                  <div className="cp">{+a.price > 0 ? `+${(+a.price).toLocaleString()} ${t("egp")}` : "+0"}</div>
                </div>
              );
            })}
          </div>
          <small className="note">{t("addonsNote")}</small>
        </div>
      )}

      {!service ? (
        <div className="empty">{t("pickSizeFirst")}</div>
      ) : home ? (
        <>
          <div className="card glass">
            <label>{t("preferredDate")}</label>
            <div className="datestrip">
              {dates.map((d, di) => (
                <div
                  key={d.str}
                  className={"dchip" + (d.work ? "" : " off") + (d.str === date ? " on" : "")}
                  style={{ "--i": di }}
                  tabIndex={d.work ? 0 : -1}
                  onClick={() => d.work && setDate(d.str)}
                >
                  <div className="dw">{dayShort(d.dow, lang)}</div>
                  <div className="dn">{d.dn}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card glass">
            <label>{t("homeAddress")}</label>
            <textarea value={addr} onChange={(e) => setAddr(e.target.value)} placeholder={t("homeAddressPh")} rows={2} />
            <label style={{ marginTop: 12, display: "block" }}>{t("yourName")}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("fullName")} />
            <label style={{ marginTop: 12, display: "block" }}>{t("waNumber")}</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01X XXXX XXXX" inputMode="tel" />
            <button className="btn wa full glass" style={{ marginTop: 15 }} onClick={submitHome}>{t("chatOnWa")}</button>
            {!homePrice ? <small className="note">{t("priceAfterChat")}</small> : null}
          </div>
        </>
      ) : (
        <>
          {colors.length > 0 && (
            <div className="card">
              <label>{t("chooseColor")}</label>
              <div className="swatches">
                {colors.map((c) => (
                  <button key={c.id} type="button" className={"sw" + (color?.id === c.id ? " on" : "")} onClick={() => setColor(c)}>
                    {c.img
                      ? <span className="sw-dot img" style={{ backgroundImage: `url(${cldImg(c.img, IMG.swatch)})` }} />
                      : <span className="sw-dot" style={{ background: c.hex }} />}
                    <span className="sw-name">{c.name}{c.price > 0 ? <span className="sw-add"> +{c.price.toLocaleString()}</span> : null}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card glass">
            <label>{t("pickDate")}</label>
            <div className="datestrip">
              {dates.map((d, di) => (
                <div
                  key={d.str}
                  className={"dchip" + (d.work ? "" : " off") + (d.str === date ? " on" : "")}
                  style={{ "--i": di }}
                  tabIndex={d.work ? 0 : -1}
                  onClick={() => d.work && setDate(d.str)}
                >
                  <div className="dw">{dayShort(d.dow, lang)}</div>
                  <div className="dn">{d.dn}</div>
                </div>
              ))}
            </div>

            <div>
              {loading ? (
                <div className="slotgrid" style={{ marginTop: 14 }}>
                  <div className="skel" /><div className="skel" /><div className="skel" />
                </div>
              ) : starts.length === 0 ? (
                <div className="empty"><span className="big">📅</span>{t("noTimes")}</div>
              ) : (
                groups.map(([lab, test]) => {
                  const g = starts.filter(test);
                  if (!g.length) return null;
                  return (
                    <div key={lab}>
                      <div className="sgroup">{lab}</div>
                      <div className="slotgrid">
                        {g.map((tm, ti) => (
                          <div
                            key={tm}
                            className={"slot" + (start === tm ? " sel" : "")}
                            style={{ "--i": ti }}
                            tabIndex={0}
                            onClick={() => { if (!start) track("begin_booking", { name: service.name, value: service.price }); setStart(tm); }}
                          >
                            {fmtTime(tm, lang)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {start && (
            <div className="card glass">
              <div className="steps">
                <span className="s">{t("stStyle")}</span><span className="ln" /><span className="s">{t("stTime")}</span><span className="ln" /><span className="s on">{t("stYou")}</span>
              </div>
              <label style={{ marginTop: 6, display: "block" }}>{t("yourName")}</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("fullName")} />
              <label style={{ marginTop: 12, display: "block" }}>{t("waNumber")}</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01X XXXX XXXX" inputMode="tel" />
              <div className="promo-box">
                <label className="promo-label">{t("promoCode")}</label>
                <input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder={t("promoPh")} autoCapitalize="characters" style={{ textTransform: "uppercase" }} />
                {promoInput.trim() && (
                  promo
                    ? <div className="promo-ok">{t("promoApplied", { pct: promo.pct })} · {t("youSave", { n: (base - total).toLocaleString() })}</div>
                    : <div className="promo-bad">{t("promoInvalid")}</div>
                )}
              </div>
              <div className="policy-box">
                <div className="policy-title">{t("policyTitle")}</div>
                <ul>
                  <li>{t("policy1")}</li>
                  <li>{t("policy2")}</li>
                  <li>{t("policy3")}</li>
                </ul>
                <label className="checkrow">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>{t("policyAgree")}</span>
                </label>
              </div>
              <button className={"pink full" + (agree ? "" : " is-off")} style={{ marginTop: 15 }} onClick={submit}>{t("confirmBooking")}</button>
              <small className="note">{t("depositNote", { pct: settings.depositPct })}</small>
            </div>
          )}
        </>
      )}
      </div>

      <Lightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
