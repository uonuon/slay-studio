"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { store } from "@/lib/store";
import { uid, waLink, toast, normPhone } from "@/lib/util";
import { uploadImage, cldImg, IMG } from "@/lib/img";
import { useLang } from "@/lib/i18n";
import { ORDER_STATUSES, PAID_STATUSES, DEFAULT_SHOP, depositOf } from "@/lib/products";

const thumb = (src) => (src && src.startsWith("/") ? src : cldImg(src, IMG.swatch));
const egp = (n) => (Math.round(+n || 0)).toLocaleString();
const sameMonth = (ms) => {
  const d = new Date(ms), n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
};
const costOf = (o, costs) => (o.cost != null ? +o.cost || 0 : +costs[o.productId] || 0);

// Loads orders (live when Firebase is on) and the private material costs.
export function useOrders() {
  const [orders, setOrders] = useState([]);
  const [costs, setCosts] = useState({});
  const [blocked, setBlocked] = useState(false);
  const reload = async () => {
    try { setOrders(await store.listOrders()); setBlocked(false); } catch (e) { setBlocked(true); }
  };
  useEffect(() => {
    reload();
    store.getShopCosts().then(setCosts).catch(() => {});
    const unsub = store.subscribeOrders(setOrders, () => setBlocked(true));
    return () => unsub && unsub();
  }, []);
  return { orders, costs, setCosts, blocked, reload };
}

export function monthTotals(orders, costs) {
  const paid = orders.filter((o) => PAID_STATUSES.includes(o.status) && sameMonth(o.createdAt));
  const revenue = paid.reduce((s, o) => s + (+o.price || 0), 0);
  const cost = paid.reduce((s, o) => s + costOf(o, costs), 0);
  const open = orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length;
  return { count: paid.length, revenue, profit: revenue - cost, open };
}

function Tiles({ orders, costs }) {
  const { t } = useLang();
  const m = monthTotals(orders, costs);
  return (
    <div className="tiles">
      <div className="tile"><div className="num">{m.count}</div><div className="lab">{t("ordCount")}</div></div>
      <div className="tile"><div className="num">{egp(m.revenue)}</div><div className="lab">{t("ordRevenue")}</div></div>
      <div className="tile"><div className="num">{egp(m.profit)}</div><div className="lab">{t("ordProfitLab")}</div></div>
    </div>
  );
}

// Shown on the Money tab.
export function ProductsMoney() {
  const { t } = useLang();
  const { orders, costs, blocked } = useOrders();
  if (blocked) return null;
  return (
    <>
      <h2 className="sect">{t("productsMonth")}</h2>
      <Tiles orders={orders} costs={costs} />
    </>
  );
}

function NumField({ label, value, onSave }) {
  const [v, setV] = useState(String(value || ""));
  useEffect(() => { setV(String(value || "")); }, [value]);
  return (
    <label className="ordnum">
      <span>{label}</span>
      <input value={v} inputMode="numeric" dir="ltr" placeholder="0"
        onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={() => { if ((+v || 0) !== (+value || 0)) onSave(+v || 0); }} />
    </label>
  );
}

function OrderCard({ o, costs, settings, onChanged }) {
  const { t } = useLang();
  const [ask, setAsk] = useState(false);
  const patch = async (p) => {
    try { await store.updateOrder(o.id, p); onChanged(); } catch (e) { toast("⚠︎"); }
  };
  const cost = costOf(o, costs);
  const price = +o.price || 0;
  const date = new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <div className="card ordcard">
      <div className="ordhead">
        <div>
          <div className="ordname">{o.clientName} <span className="ordref">#{o.ref}</span></div>
          <div className="ordmeta">{o.productName}</div>
          <div className="ordmeta">
            {date} · {o.method === "delivery" ? t("ordDelivery") + (o.area ? ": " + o.area : "") : t("ordPickup")}
          </div>
          {o.note && <div className="ordnote">{o.note}</div>}
        </div>
        <a className="ghost sm" href={waLink(normPhone(o.clientPhone), "")} target="_blank" rel="noreferrer">{t("ordChat")}</a>
      </div>
      <div className="ordsteps" role="group" aria-label={o.productName}>
        {ORDER_STATUSES.map((s) => (
          <button key={s} className={"matcat" + (o.status === s ? " on" : "")} onClick={() => o.status !== s && patch({ status: s })}>
            {s === "deposit" ? t("ord_deposit").replace("50", String(settings.shop?.depositPct ?? 50)) : t("ord_" + s)}
          </button>
        ))}
      </div>
      <div className="ordmoney">
        <NumField label={t("ordPrice")} value={price} onSave={(n) => patch({ price: n, deposit: depositOf(n, settings.shop || DEFAULT_SHOP) })} />
        <NumField label={t("ordCost")} value={cost} onSave={(n) => patch({ cost: n })} />
        <div className="ordnum"><span>{t("ordProfit")}</span><b>{price ? egp(price - cost) : "—"}</b></div>
        {ask ? (
          <span className="ordask">
            <small>{t("ordDeleteAsk")}</small>
            <button className="danger sm" onClick={async () => { await store.delOrder(o.id); onChanged(); }}>{t("ordDelete")}</button>
            <button className="ghost sm" onClick={() => setAsk(false)}>✕</button>
          </span>
        ) : (
          <button className="ghost sm orddel" onClick={() => setAsk(true)}>{t("ordDelete")}</button>
        )}
      </div>
    </div>
  );
}

function AddOrder({ settings, costs, onDone }) {
  const { t } = useLang();
  const products = settings.shop?.products || [];
  const [pid, setPid] = useState(products[0]?.id || "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [price, setPrice] = useState("");
  const [method, setMethod] = useState("pickup");
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const p = products.find((x) => x.id === pid);
  useEffect(() => { setPrice(p && p.price ? String(p.price) : ""); }, [pid]);
  const save = async () => {
    if (!name.trim() || !p) return toast("⚠︎");
    const id = uid(); const pr = +price || 0;
    try {
      await store.createOrder({
        id, ref: id.slice(-5).toUpperCase(), createdAt: Date.now(), status: "new", source: "manual",
        productId: p.id, productName: p.name || p.nameAr, kind: p.kind || "",
        price: pr, deposit: depositOf(pr, settings.shop || DEFAULT_SHOP), cost: +costs[p.id] || 0,
        clientName: name.trim(), clientPhone: phone.trim(), method, area: method === "delivery" ? area.trim() : "", note: note.trim(),
      });
      toast(t("saved")); onDone();
    } catch (e) { toast("⚠︎"); }
  };
  return (
    <div className="card">
      <small className="note">{t("ordAddHint")}</small>
      <label>{t("ordProduct")}</label>
      <select value={pid} onChange={(e) => setPid(e.target.value)}>
        {products.map((x) => <option key={x.id} value={x.id}>{x.name || x.nameAr}</option>)}
      </select>
      <label>{t("clientName")}</label>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <label>{t("orderPhone")}</label>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" dir="ltr" />
      <label>{t("ordPrice")}</label>
      <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" dir="ltr" />
      <div className="ordsteps" style={{ marginTop: 12 }}>
        <button className={"matcat" + (method === "pickup" ? " on" : "")} onClick={() => setMethod("pickup")}>{t("ordPickup")}</button>
        <button className={"matcat" + (method === "delivery" ? " on" : "")} onClick={() => setMethod("delivery")}>{t("ordDelivery")}</button>
      </div>
      {method === "delivery" && (<><label>{t("orderArea")}</label><input value={area} onChange={(e) => setArea(e.target.value)} /></>)}
      <label>{t("orderNote")}</label>
      <input value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="pink" style={{ marginTop: 14 }} onClick={save}>{t("ordSave")}</button>
    </div>
  );
}

export function OrdersPanel({ settings }) {
  const { t } = useLang();
  const { orders, costs, blocked, reload } = useOrders();
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const sorted = useMemo(() => [...orders].sort((a, b) => b.createdAt - a.createdAt), [orders]);
  const shown = sorted.filter((o) => filter === "all" || o.status === filter);
  const open = monthTotals(orders, costs).open;
  return (
    <div className="panelcol">
      <div className="sched-top"><button className="pink" onClick={() => setAdding((v) => !v)}>＋ {t("ordAdd")}</button></div>
      {blocked && <div className="card"><div className="meta" style={{ color: "var(--warn)" }}>⚠︎ {t("ordersRulesWarn")}</div></div>}
      {adding && <AddOrder settings={settings} costs={costs} onDone={() => { setAdding(false); reload(); }} />}
      <h2 className="sect">{t("ordMonth")}</h2>
      <Tiles orders={orders} costs={costs} />
      {orders.length > 0 && (
        <div className="matcats">
          <button className={"matcat" + (filter === "all" ? " on" : "")} onClick={() => setFilter("all")}>{t("ordAll")} · {orders.length}</button>
          {ORDER_STATUSES.map((s) => {
            const n = orders.filter((o) => o.status === s).length;
            return n ? <button key={s} className={"matcat" + (filter === s ? " on" : "")} onClick={() => setFilter(s)}>{t("ord_" + s)} · {n}</button> : null;
          })}
        </div>
      )}
      {open > 0 && <small className="note">{open} {t("ordOpen")}</small>}
      {!blocked && orders.length === 0 && !adding && <div className="card"><div className="empty"><span className="big">🎀</span>{t("ordersEmpty")}</div></div>}
      {shown.map((o) => <OrderCard key={o.id} o={o} costs={costs} settings={settings} onChanged={reload} />)}
    </div>
  );
}

export function Pics({ label, list, onChange, cover, one }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const files = Array.from(e.target.files || []); e.target.value = "";
    if (!files.length) return; setBusy(true);
    try { const urls = []; for (const f of files) urls.push(await uploadImage(f)); onChange(one ? urls.slice(-1) : [...list, ...urls]); }
    catch (err) { toast("⚠︎"); }
    setBusy(false);
  };
  return (
    <div style={{ marginTop: 10 }}>
      <small className="note">{label}</small>
      <input ref={ref} type="file" accept="image/*" multiple={!one} onChange={pick} style={{ display: "none" }} />
      <div className="cliptype-pics">
        {list.map((src, i) => (
          <div key={src + i} className="cliptype-pic" style={{ backgroundImage: `url(${thumb(src)})` }}>
            <button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))}>✕</button>
            {cover && (i === 0
              ? <span className="pic-cover">{cover}</span>
              : <button type="button" className="pic-first" title={cover} aria-label={cover} onClick={() => onChange([src, ...list.filter((_, j) => j !== i)])}>↑</button>)}
          </div>
        ))}
        <button type="button" className="sw-imgbtn" disabled={busy} onClick={() => ref.current?.click()}>{busy ? "…" : "＋"}</button>
      </div>
    </div>
  );
}

function PieceRow({ p, cost, onPatch, onCost, onRemove }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(false);
  const txt = (key, ph, dir) => (
    <input value={p[key] || ""} onChange={(e) => onPatch({ [key]: e.target.value })} placeholder={ph} dir={dir} style={{ marginTop: 8 }} />
  );
  return (
    <div className="card" style={{ background: "var(--card-2)" }}>
      <div className="collapse" onClick={() => setOpen(!open)}>
        <div className="svcn" style={{ color: "var(--ink)" }}>
          {p.name || p.nameAr || "—"} <small className="note" style={{ display: "inline" }}>{p.price ? egp(p.price) + " EGP" : t("priceOnWa")}{p.active === false ? " · ✕" : ""}</small>
        </div>
        <span style={{ color: "var(--faint)", fontSize: 18 }}>{open ? "－" : "＋"}</span>
      </div>
      {open && (
        <div style={{ marginTop: 10 }}>
          <label className="checkrow">
            <input type="checkbox" checked={p.active !== false} onChange={(e) => onPatch({ active: e.target.checked })} />
            <span>{t("shopActive")}</span>
          </label>
          {txt("name", t("nameEnLabel"), "ltr")}
          {txt("nameAr", t("nameArLabel"), "rtl")}
          <div className="ordmoney" style={{ marginTop: 10 }}>
            <label className="ordnum"><span>{t("ordPrice")}</span>
              <input value={p.price || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => onPatch({ price: +e.target.value.replace(/[^\d]/g, "") || 0 })} /></label>
            <label className="ordnum"><span>{t("shopListPrice")}</span>
              <input value={p.listPrice || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => onPatch({ listPrice: +e.target.value.replace(/[^\d]/g, "") || 0 })} /></label>
            <label className="ordnum"><span>{t("ordCost")} 🔒</span>
              <input value={cost || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => onCost(+e.target.value.replace(/[^\d]/g, "") || 0)} /></label>
            <div className="ordnum"><span>{t("ordProfit")}</span><b>{p.price ? egp(p.price - (cost || 0)) : "—"}</b></div>
          </div>
          {txt("line", t("shopLineEn"), "ltr")}
          {txt("lineAr", t("shopLineAr"), "rtl")}
          {txt("attach", t("shopAttachEn"), "ltr")}
          {txt("attachAr", t("shopAttachAr"), "rtl")}
          <small className="note" style={{ marginTop: 10 }}>{t("shopExtra")}</small>
          {txt("extraName", t("nameEnLabel"), "ltr")}
          {txt("extraNameAr", t("nameArLabel"), "rtl")}
          <label className="ordnum" style={{ marginTop: 8 }}><span>{t("ordPrice")}</span>
            <input value={p.extraPrice || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => onPatch({ extraPrice: +e.target.value.replace(/[^\d]/g, "") || 0 })} /></label>
          <Pics label={t("shopRealPics")} list={p.real || []} onChange={(real) => onPatch({ real })} cover={t("picCover")} />
          <Pics label={t("shopAiPics")} list={p.ai || []} onChange={(ai) => onPatch({ ai })} />
          <Pics one label={t("picBefore")} list={p.before ? [p.before] : []} onChange={(l) => onPatch({ before: l[0] || "" })} />
          <Pics one label={t("picAfter")} list={p.after ? [p.after] : []} onChange={(l) => onPatch({ after: l[0] || "" })} />
          {(p.extraName || p.extraNameAr) && <Pics one label={t("picExtra")} list={p.extraImg ? [p.extraImg] : []} onChange={(l) => onPatch({ extraImg: l[0] || "" })} />}
          <div style={{ marginTop: 12 }}>
            {ask
              ? <><button className="danger sm" onClick={onRemove}>{t("remove")}</button> <button className="ghost sm" onClick={() => setAsk(false)}>✕</button></>
              : <button className="ghost sm" onClick={() => setAsk(true)}>{t("remove")}</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export function ShopPanel({ settings, setSettings }) {
  const { t } = useLang();
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify({ ...DEFAULT_SHOP, ...(settings.shop || {}) })));
  const [costs, setCosts] = useState({});
  const [costsOk, setCostsOk] = useState(true);
  useEffect(() => { store.getShopCosts().then(setCosts).catch(() => setCostsOk(false)); }, []);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const upd = (i, patch) => setDraft((d) => ({ ...d, products: d.products.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const num = (key, label) => (
    <label className="ordnum"><span>{label}</span>
      <input value={draft[key] || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => set({ [key]: +e.target.value.replace(/[^\d]/g, "") || 0 })} /></label>
  );
  const save = async () => {
    const products = draft.products
      .filter((p) => ((p.name || "") + (p.nameAr || "")).trim())
      .map((p) => ({ ...p, name: (p.name || "").trim(), nameAr: (p.nameAr || "").trim(), price: +p.price || 0 }));
    const shop = { ...draft, depositPct: Math.min(100, +draft.depositPct || 0), products };
    const ns = { ...settings, shop };
    try { await store.saveSettings(ns); setSettings(ns); setDraft(JSON.parse(JSON.stringify(shop))); }
    catch (e) { return toast("⚠︎"); }
    try { await store.saveShopCosts(costs); setCostsOk(true); toast(t("saved")); }
    catch (e) { setCostsOk(false); toast(t("saved")); }
  };
  return (
    <div className="panelcol">
      <small className="note" style={{ marginBottom: 4 }}>{t("shopHint")}</small>
      {!costsOk && <div className="card"><div className="meta" style={{ color: "var(--warn)" }}>⚠︎ {t("shopCostsWarn")}</div></div>}
      <div className="card glass">
        <label className="checkrow">
          <input type="checkbox" checked={!!draft.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
          <span>{t("shopShow")}</span>
        </label>
        <div className="ordmoney shopnums" style={{ marginTop: 12 }}>
          {num("depositPct", t("shopDeposit"))}
          {num("leadDays", t("shopLead"))}
          {num("deliveryFee", t("shopFee"))}
        </div>
      </div>
      {draft.products.map((p, i) => (
        <PieceRow key={p.id} p={p} cost={costs[p.id]} onPatch={(patch) => upd(i, patch)}
          onCost={(n) => setCosts((c) => ({ ...c, [p.id]: n }))}
          onRemove={() => setDraft((d) => ({ ...d, products: d.products.filter((_, j) => j !== i) }))} />
      ))}
      <button className="ghost sm" onClick={() => setDraft((d) => ({ ...d, products: [...d.products, { id: "p-" + uid().slice(-6), kind: "braids", active: false, price: 0, name: "", nameAr: "", real: [], ai: [] }] }))}>＋ {t("shopAddPiece")}</button>
      <button className="pink" onClick={save}>{t("save")}</button>
    </div>
  );
}

// Booking add-ons (glitter, accessories…): price, on/off, and which styles show them.
export function AddonsPanel({ settings, setSettings, services }) {
  const { t } = useLang();
  const [list, setList] = useState(() => JSON.parse(JSON.stringify(settings.addons || [])));
  const groups = useMemo(() => Array.from(new Set((services || []).map((s) => s.group || String(s.name).split(" · ")[0]))), [services]);
  const upd = (i, patch) => setList((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = async () => {
    const addons = list.filter((a) => ((a.name || "") + (a.nameAr || "")).trim()).map((a) => ({ ...a, name: (a.name || "").trim(), nameAr: (a.nameAr || "").trim(), price: +a.price || 0 }));
    const ns = { ...settings, addons };
    try { await store.saveSettings(ns); setSettings(ns); setList(JSON.parse(JSON.stringify(addons))); toast(t("saved")); } catch (e) { toast("⚠︎"); }
  };
  return (
    <div className="panelcol">
      <small className="note" style={{ marginBottom: 4 }}>{t("addonsHint")}</small>
      {list.map((a, i) => (
        <div key={a.id} className="card" style={{ background: "var(--card-2)" }}>
          <label className="checkrow">
            <input type="checkbox" checked={!!a.active} onChange={(e) => upd(i, { active: e.target.checked })} />
            <span>{t("addonOn")}</span>
          </label>
          <input value={a.name || ""} onChange={(e) => upd(i, { name: e.target.value })} placeholder={t("nameEnLabel")} dir="ltr" style={{ marginTop: 8 }} />
          <input value={a.nameAr || ""} onChange={(e) => upd(i, { nameAr: e.target.value })} placeholder={t("nameArLabel")} dir="rtl" style={{ marginTop: 8 }} />
          <div className="ordmoney" style={{ marginTop: 10 }}>
            <label className="ordnum"><span>{t("ordPrice")}</span>
              <input value={a.price || ""} inputMode="numeric" dir="ltr" placeholder="0" onChange={(e) => upd(i, { price: +e.target.value.replace(/[^\d]/g, "") || 0 })} /></label>
            <button className="ghost sm orddel" onClick={() => setList((l) => l.filter((_, j) => j !== i))}>{t("remove")}</button>
          </div>
          <small className="note" style={{ marginTop: 10 }}>{t("addonStyles")}</small>
          <div className="matcats">
            <button className={"matcat" + (!(a.groups || []).length ? " on" : "")} onClick={() => upd(i, { groups: [] })}>{t("addonAll")}</button>
            {groups.map((g) => {
              const on = (a.groups || []).includes(g);
              return <button key={g} className={"matcat" + (on ? " on" : "")} onClick={() => upd(i, { groups: on ? a.groups.filter((x) => x !== g) : [...(a.groups || []), g] })}>{g}</button>;
            })}
          </div>
        </div>
      ))}
      <button className="ghost sm" onClick={() => setList((l) => [...l, { id: "a-" + uid().slice(-6), name: "", nameAr: "", price: 0, active: false, groups: [] }])}>＋ {t("addonNew")}</button>
      <button className="pink" onClick={save}>{t("save")}</button>
    </div>
  );
}
