// Server-only helpers for syncing bookings to Google Calendar.
// Auth: a Google Cloud service account (JSON key in GOOGLE_SERVICE_ACCOUNT_JSON)
// that the owner has shared her calendar with ("Make changes to events").
// No extra npm packages: the JWT is signed with Node's crypto.
import crypto from "crypto";

const TZ = "Africa/Cairo";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const API = "https://www.googleapis.com/calendar/v3";

export const calendarConfigured = () =>
  !!(process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GCAL_CALENDAR_ID);

let cached = { token: null, exp: 0 };

const b64url = (buf) =>
  Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

async function accessToken() {
  if (cached.token && Date.now() < cached.exp - 60_000) return cached.token;
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  }));
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${b64url(signer.sign(sa.private_key))}`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("token: " + (j.error_description || j.error || r.status));
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

// Calendar event ids must use base32hex chars (a-v, 0-9). Hex-encoding the
// booking id gives a stable id, so the same booking always maps to one event.
export const eventId = (bookingId) => "ss" + Buffer.from(String(bookingId)).toString("hex");

// "2026-12-16" + "17:30" + 90 min → local date-times in Cairo
function times(date, start, dur) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = start.split(":").map(Number);
  const fmt = (dt) => dt.toISOString().slice(0, 19); // treated as wall-clock time in TZ
  const s = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const e = new Date(s.getTime() + (+dur || 60) * 60_000);
  return { start: { dateTime: fmt(s), timeZone: TZ }, end: { dateTime: fmt(e), timeZone: TZ } };
}

const STATUS = {
  pending: { tag: "⏳", label: "Deposit pending", colorId: "5" },
  confirmed: { tag: "✅", label: "Confirmed", colorId: "10" },
  done: { tag: "✔️", label: "Done", colorId: "8" },
};

export function buildEvent(b) {
  const st = STATUS[b.status] || STATUS.pending;
  const price = +b.price || 0;
  const lines = [
    `Status: ${st.label}`,
    b.clientPhone && `Phone: ${b.clientPhone}`,
    price && `Price: ${price.toLocaleString("en-US")} EGP`,
    b.color && `Color: ${b.color}`,
    b.noExt && "Without extensions",
    b.promoCode && `Promo: ${b.promoCode} (${b.discountPct || 0}%)`,
    b.homeService && `Home service${b.address ? ": " + b.address : ""}`,
    "Booked on slay-studio.com — manage at https://slay-studio.com/admin",
  ].filter(Boolean);
  return {
    id: eventId(b.id),
    status: "confirmed", // Google's own event status (re-activates an event that was deleted)
    summary: `${st.tag} ${b.serviceName || "Booking"} · ${b.clientName || "Client"}`,
    description: lines.join("\n"),
    location: b.homeService && b.address ? b.address : "Slay Studio, Villa 19, Nargis 5, Fifth Settlement, New Cairo",
    colorId: st.colorId,
    ...times(b.date, b.start, b.dur),
    extendedProperties: { private: { slayBookingId: String(b.id) } },
  };
}

async function call(method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: { authorization: "Bearer " + (await accessToken()), "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return r;
}

const cal = () => "/calendars/" + encodeURIComponent(process.env.GCAL_CALENDAR_ID);

// Create only; an event that already exists is left alone (used for public bookings).
export async function insertEvent(b) {
  const r = await call("POST", cal() + "/events", buildEvent(b));
  if (r.ok || r.status === 409) return "created";
  throw new Error("insert " + r.status + ": " + (await r.text()).slice(0, 200));
}

// Create or overwrite (owner actions).
export async function upsertEvent(b) {
  const ev = buildEvent(b);
  const r = await call("PUT", cal() + "/events/" + ev.id, ev);
  if (r.ok) return "updated";
  if (r.status === 404) return insertEvent(b);
  throw new Error("update " + r.status + ": " + (await r.text()).slice(0, 200));
}

export async function deleteEvent(bookingId) {
  const r = await call("DELETE", cal() + "/events/" + eventId(bookingId));
  if (r.ok || r.status === 404 || r.status === 410) return "deleted";
  throw new Error("delete " + r.status + ": " + (await r.text()).slice(0, 200));
}
