"use client";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { track } from "@/lib/analytics";

// The entry screen: the visitor first picks braids at the studio or the
// clip-in pieces. Shown once per visit on the home page; the nav links reach
// the other side afterwards. A hash link (/#styles) skips it.
export const gateSeen = () => {
  try { return !!sessionStorage.getItem("ss_gate"); } catch (e) { return false; }
};
const markSeen = (v) => { try { sessionStorage.setItem("ss_gate", v); } catch (e) {} };

export default function Gate({ shopHref = "/shop" }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(true);
  const [pick, setPick] = useState(null); // "studio" | "shop"
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (gateSeen() || window.location.hash) { setOpen(false); return; }
    document.documentElement.classList.add("gate-open");
    return () => document.documentElement.classList.remove("gate-open");
  }, []);
  useEffect(() => { if (!open) document.documentElement.classList.remove("gate-open"); }, [open]);

  if (!open) return null;

  const choose = (which) => (e) => {
    e.preventDefault();
    if (pick) return;
    setPick(which); markSeen(which);
    track("gate", { name: which });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (which === "shop") {
      setTimeout(() => window.location.assign(shopHref), still ? 0 : 650);
    } else {
      setTimeout(() => setOut(true), still ? 0 : 650);
      setTimeout(() => setOpen(false), still ? 0 : 1150);
    }
  };

  return (
    <div className={"gate2" + (pick ? " picked pick-" + pick : "") + (out ? " out" : "")} role="dialog" aria-label={t("gAsk")}>
      <div className="gate2-top">
        <img src="/logo-slay-dark.png" alt="Slay Studio" width="719" height="542" />
        <p>{t("gAsk")}</p>
        <div className="langtoggle" role="group" aria-label="Language">
          <button className={lang === "ar" ? "on" : ""} onClick={() => setLang("ar")}>ع</button>
          <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button>
        </div>
      </div>
      <div className="gate2-panels">
        <a className="gate2-panel p-studio" href="/#styles" onClick={choose("studio")}>
          <img src="/gate-studio.jpg" alt="" fetchPriority="high" />
          <span className="gate2-copy">
            <span className="gate2-title">{t("gStudioT")}</span>
            <span className="gate2-sub">{t("gStudioS")}</span>
            <span className="gate2-cta">{t("gStudioC")}</span>
          </span>
        </a>
        <a className="gate2-panel p-shop" href={shopHref} onClick={choose("shop")}>
          <img src="/gate-shop.jpg" alt="" fetchPriority="high" />
          <span className="gate2-copy">
            <span className="gate2-title">{t("gShopT")}</span>
            <span className="gate2-sub">{t("gShopS")}</span>
            <span className="gate2-cta">{t("gShopC")}</span>
          </span>
        </a>
      </div>
    </div>
  );
}
