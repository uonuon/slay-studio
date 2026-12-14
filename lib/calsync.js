// Client side: mirror bookings into Google Calendar via /api/calendar-sync.
// Fire-and-forget — a calendar hiccup must never block a booking.
import { auth } from "./firebase";

const LIGHT = ["id", "serviceName", "price", "dur", "color", "noExt", "promoCode", "discountPct",
  "homeService", "address", "date", "start", "clientName", "clientPhone", "status"];
const slim = (b) => Object.fromEntries(LIGHT.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

export async function syncCalendar(bookings) {
  try {
    const list = (Array.isArray(bookings) ? bookings : [bookings]).filter(Boolean).map(slim);
    if (!list.length) return;
    const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
    for (let i = 0; i < list.length; i += 25) {
      await fetch("/api/calendar-sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bookings: list.slice(i, i + 25), idToken }),
        keepalive: list.length <= 25, // let a single sync finish even if the page navigates away
      });
    }
  } catch (e) { /* ignore — the dashboard re-syncs upcoming bookings on load */ }
}

// Time-off blocks + weekly closed days → calendar (owner only). Skips the call
// when nothing schedule-related changed since the last sync in this session.
export async function syncSchedule(settings, force = false) {
  try {
    if (!auth?.currentUser || !settings) return;
    const schedule = { blocks: settings.blocks || [], workDays: settings.workDays || [] };
    const key = JSON.stringify(schedule);
    if (!force && sessionStorage.getItem("ss_calsched") === key) return;
    sessionStorage.setItem("ss_calsched", key);
    const idToken = await auth.currentUser.getIdToken();
    await fetch("/api/calendar-sync", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ bookings: [], schedule, idToken }),
    });
  } catch (e) { /* ignore */ }
}
