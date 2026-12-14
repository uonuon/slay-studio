// POST /api/calendar-sync  { bookings: [...], idToken? }
// Mirrors bookings into the studio's Google Calendar.
//  - With the owner's Firebase ID token: create / update / delete freely.
//  - Without a token (a client booking on the public site): only CREATE, and only
//    if a matching slot really exists in Firestore — so nobody can write
//    arbitrary events into the calendar.
import { NextResponse } from "next/server";
import { FIREBASE_CONFIG, ADMIN_EMAIL } from "@/lib/config";
import { calendarConfigured, insertEvent, upsertEvent, deleteEvent, syncSchedule } from "@/lib/gcal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KEY = FIREBASE_CONFIG.apiKey;
const PROJECT = FIREBASE_CONFIG.projectId;

async function isOwner(idToken) {
  if (!idToken) return false;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken }),
    });
    if (!r.ok) return false;
    const email = (await r.json()).users?.[0]?.email || "";
    // Owner logins allowed to manage the calendar. Add more in Vercel as
    // OWNER_EMAILS="a@x.com,b@y.com" without changing code.
    const owners = [ADMIN_EMAIL, "support@slay-studio.com", ...(process.env.OWNER_EMAILS || "").split(",")]
      .map((e) => e.trim().toLowerCase()).filter(Boolean);
    return owners.includes(email.toLowerCase());
  } catch (e) { return false; }
}

// slots/{id} is publicly readable (see firestore.rules); it proves the booking exists.
async function slotMatches(b) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/slots/${encodeURIComponent(b.id)}?key=${KEY}`;
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) return false;
  const f = (await r.json()).fields || {};
  return f.date?.stringValue === b.date && f.start?.stringValue === b.start;
}

const valid = (b) =>
  b && typeof b.id === "string" && /^[\w-]{4,64}$/.test(b.id) &&
  /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") && /^\d{1,2}:\d{2}$/.test(b.start || "");

export async function POST(req) {
  if (!calendarConfigured()) return NextResponse.json({ ok: true, skipped: "calendar not configured" });
  let body;
  try { body = await req.json(); } catch (e) { return NextResponse.json({ ok: false }, { status: 400 }); }
  const list = (Array.isArray(body.bookings) ? body.bookings : []).filter(valid).slice(0, 100);
  const owner = await isOwner(body.idToken);

  const results = [];
  let schedule;
  if (owner && body.schedule && typeof body.schedule === "object") {
    const today = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 10); // Cairo date
    try { schedule = await syncSchedule(body.schedule, today); }
    catch (e) { console.error("calendar-sync schedule", e.message); schedule = "error"; }
  }
  for (const b of list) {
    try {
      if (owner) {
        results.push(b.status === "cancelled" ? await deleteEvent(b.id) : await upsertEvent(b));
      } else if (b.status === "pending" && (await slotMatches(b))) {
        results.push(await insertEvent(b));
      } else {
        results.push("ignored");
      }
    } catch (e) {
      console.error("calendar-sync", b.id, e.message);
      results.push("error");
    }
  }
  return NextResponse.json({ ok: true, results, schedule });
}
