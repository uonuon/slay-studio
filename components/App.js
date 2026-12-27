"use client";
import { useEffect, useState } from "react";
import { store } from "@/lib/store";
import { firstWorkingDay } from "@/lib/util";
import { track } from "@/lib/analytics";
import { useLang, tName } from "@/lib/i18n";
import Hero from "./Hero";
import Gate from "./Gate";
import SiteNav from "./SiteNav";
import TopBar from "./TopBar";
import Home from "./Home";
import Booking from "./Booking";
import Confirm from "./Confirm";

export default function App({ seoFooter = null }) {
  const { lang, t } = useLang();
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("home");
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState(null);
  const [sel, setSel] = useState({});
  const [mode, setMode] = useState("studio"); // "studio" | "home"

  useEffect(() => {
    (async () => {
      await store.init();
      setServices(await store.getServices());
      const s = await store.getSettings();
      setSettings(s);
      setReady(true);
    })();
  }, []);

  const goBook = (family) => {
    track("view_style", { name: family.group, value: Math.min(...family.opts.map((o) => o.price)) });
    setSel({
      family,
      service: family.opts.length === 1 ? family.opts[0] : null,
      date: firstWorkingDay(settings),
      mode,
    });
    setView("book");
  };

  const onBooked = (b) => {
    setSel((s) => ({ ...s, booking: b }));
    setView("confirm");
  };

  const scrollToStyles = () => {
    const el = typeof document !== "undefined" && document.getElementById("styles");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };

  // One stable tree for loading AND loaded: Hero stays mounted in the same
  // position, so its entrance choreography plays exactly once. Only the
  // content below it swaps (skeleton → real styles).
  const loading = !ready || !settings;

  const clipOn = !!(settings?.clipins?.enabled && (settings.clipins.types || []).length > 0);
  const shopOn = !!(settings?.shop?.enabled && (settings.shop.products || []).some((p) => p.active !== false));

  return (
    <div className="site">
      {view === "home" && <Gate />}
      {view === "home" && <SiteNav onBook={scrollToStyles} shopOn={shopOn || loading} />}
      {view === "book" && <TopBar title={sel.family ? tName(sel.family.group, lang) : ""} onBack={() => setView("home")} />}
      {view === "confirm" && <TopBar onBack={() => setView("home")} />}

      {view === "home" && (
        <main className="home">
          <Hero onBook={scrollToStyles} shopOn={shopOn || loading} />
          {loading ? (
            <div className="wrapx">
              <div className="lookgrid skel" key="skel" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skelcard" />)}
              </div>
            </div>
          ) : (
            <Home services={services} settings={settings} onPick={goBook} mode={mode} setMode={setMode} clipOn={clipOn} />
          )}
          <div className="wrapx">{seoFooter}</div>
        </main>
      )}

      {view !== "home" && (
        <div className="shell">
          {view === "book" && (
            <div className="viewfade" key="book">
              <Booking
                sel={sel}
                setSel={setSel}
                settings={settings}
                onBack={() => setView("home")}
                onBooked={onBooked}
              />
            </div>
          )}

          {view === "confirm" && (
            <div className="viewfade" key="confirm">
              <div className="formcol">
                <Confirm booking={sel.booking} settings={settings} onHome={() => setView("home")} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
