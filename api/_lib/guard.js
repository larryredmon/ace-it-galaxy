// Shared guard for AI endpoints: only signed-in students, with a daily cap.
// Files under api/_lib are not deployed as their own endpoints.
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAppCheck } from "firebase-admin/app-check";

// Daily AI allowance per student, counted in "uses". Most requests cost 1; file uploads cost more
// because reading a whole PDF is the most expensive thing the site does. Change in Vercel: AI_DAILY_LIMIT.
export const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 20;
const TIME_ZONE = "America/Chicago";

// Ace It Galaxy Plus: a monthly allowance instead of a daily one (Vercel: PLUS_MONTHLY_LIMIT).
// A student counts as Plus while their Stripe subscription is active, in its free trial, or
// briefly past due (Stripe retries the card for a few days before canceling).
export const PLUS_MONTHLY_LIMIT = Number(process.env.PLUS_MONTHLY_LIMIT) || 300;
const PLUS_STATUSES = ["active", "trialing", "past_due"];
export async function getPlus(db, uid) {
  const snap = await db.collection("plus").doc(uid).get();
  if (!snap.exists) return null;
  const p = snap.data();
  const active = PLUS_STATUSES.includes(p.status) && (!p.periodEnd || p.periodEnd * 1000 > Date.now() - 3 * 86400000);
  return { ...p, active };
}

// Site-wide safety budget: the most AI uses ALL students together can spend in one day
// (Central time). If a post goes viral, AI pauses for the day instead of running up the bill.
// Change in Vercel without a code change: AI_SITE_DAILY_LIMIT.
export const SITE_DAILY_LIMIT = Number(process.env.AI_SITE_DAILY_LIMIT) || 500;
const SITE_SHARDS = 10;                 // spread the counter so busy moments don't collide
let siteCache = { day: "", count: 0, at: 0 };
async function siteUsed(db, day) {
  if (siteCache.day === day && Date.now() - siteCache.at < 20000) return siteCache.count;
  const refs = Array.from({ length: SITE_SHARDS }, (_, i) => db.collection("aceUsage").doc(`_site_${day}_${i}`));
  const snaps = await db.getAll(...refs);
  const count = snaps.reduce((n, s) => n + (s.exists ? s.data().count || 0 : 0), 0);
  siteCache = { day, count, at: Date.now() };
  return count;
}

export function adminApp() {
  if (getApps().length) return getApps()[0];
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return initializeApp({ credential: cert(JSON.parse(json)) });
}

function fail(res, status, type, message) {
  res.status(status).json({ error: { type, message } });
  return null;
}

// Bot protection: checks the App Check token the site sends. While APPCHECK_ENFORCE isn't
// "true" (Vercel env var), missing/invalid tokens are only logged, so nothing breaks during rollout.
export async function checkAppCheck(req, res) {
  const enforce = process.env.APPCHECK_ENFORCE === "true";
  const token = req.headers["x-firebase-appcheck"];
  let ok = false;
  if (token) {
    try { await getAppCheck(adminApp()).verifyToken(String(token)); ok = true; } catch { ok = false; }
  }
  if (ok) return true;
  console.log("[app-check]", token ? "invalid" : "missing", req.url, enforce ? "blocked" : "allowed");
  if (!enforce) return true;
  fail(res, 401, "app_check", "Please refresh the page and try again.");
  return false;
}

// Returns the verified Firebase user, or null after sending an error response.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: TIME_ZONE });

function sendUsage(res, used, limit = DAILY_LIMIT, period = "day") {
  res.setHeader("X-AI-Used", String(Math.min(used, limit)));
  res.setHeader("X-AI-Limit", String(limit));
  res.setHeader("X-AI-Period", period);
}
const month = () => today().slice(0, 7);

// Today's usage for a student, without counting a use (for the "AI uses today" display).
export async function getUsage(uid) {
  const db = getFirestore(adminApp());
  const plus = await getPlus(db, uid).catch(() => null);
  if (plus?.active) {
    const snap = await db.collection("aceUsage").doc(`${uid}_m_${month()}`).get();
    return { used: Math.min(snap.exists ? snap.data().count || 0 : 0, PLUS_MONTHLY_LIMIT), limit: PLUS_MONTHLY_LIMIT, period: "month", plus: true };
  }
  const snap = await db.collection("aceUsage").doc(`${uid}_${today()}`).get();
  return { used: Math.min(snap.exists ? snap.data().count || 0 : 0, DAILY_LIMIT), limit: DAILY_LIMIT, period: "day", plus: false };
}

export async function guard(req, res, { cost = 1 } = {}) {
  let app;
  try {
    app = adminApp();
  } catch (e) {
    console.error("guard setup:", e.message);
    return fail(res, 503, "unavailable", "AI is temporarily unavailable. Please try again later.");
  }

  if (!(await checkAppCheck(req, res))) return null;
  const match = (req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return fail(res, 401, "login_required", "Please sign in to use AI features.");

  let user;
  try {
    user = await getAuth(app).verifyIdToken(match[1]);
  } catch {
    return fail(res, 401, "login_required", "Your session expired. Please sign in again.");
  }

  // One counter document per student per day (Central time); Plus students get one per month.
  const day = today();
  const db = getFirestore(app);
  let plus = null;
  try { plus = await getPlus(db, user.uid); } catch (e) { console.error("plus lookup:", e.message); }
  const isPlus = !!plus?.active;
  user.plus = isPlus;
  const limit = isPlus ? PLUS_MONTHLY_LIMIT : DAILY_LIMIT;

  try {
    // Paying students are never paused by the site-wide budget; it protects against free traffic spikes.
    if (!isPlus && (await siteUsed(db, day)) + cost > SITE_DAILY_LIMIT) {
      console.log("[site-limit] reached", day, SITE_DAILY_LIMIT);
      return fail(res, 429, "site_limit", "Ace is taking a breather: so many students are studying today that the AI is paused until midnight Central time. Your flash cards, notes and everything else still work.");
    }
  } catch (e) {
    console.error("site counter:", e.message); // if the check itself fails, don't block students
  }
  const ref = db.collection("aceUsage").doc(isPlus ? `${user.uid}_m_${month()}` : `${user.uid}_${day}`);
  try {
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const count = snap.exists ? snap.data().count || 0 : 0;
      if (count + cost > limit) return { ok: false, count };
      tx.set(ref, { uid: user.uid, day: isPlus ? month() : day, count: count + cost, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return { ok: true, count: count + cost };
    });
    sendUsage(res, result.count, limit, isPlus ? "month" : "day");
    if (result.ok) {
      const shard = db.collection("aceUsage").doc(`_site_${day}_${Math.floor(Math.random() * SITE_SHARDS)}`);
      shard.set({ day, count: FieldValue.increment(cost) }, { merge: true }).catch(e => console.error("site counter add:", e.message));
      if (siteCache.day === day) siteCache.count += cost;
    }
    if (!result.ok) {
      const left = Math.max(limit - result.count, 0);
      if (isPlus) return fail(res, 429, "monthly_limit", left > 0
        ? `This needs ${cost} AI uses and you have ${left} left this month. Plus uses reset on the 1st.`
        : `You've used all ${limit} of this month's Plus AI uses. They reset on the 1st.`);
      return fail(res, 429, "daily_limit", left > 0
        ? `This needs ${cost} AI uses and you have ${left} left today. They reset at midnight Central time.`
        : `You've used all ${DAILY_LIMIT} of today's AI uses. They reset at midnight Central time, or get more with Plus.`);
    }
  } catch (e) {
    console.error("usage counter:", e.message);
    return fail(res, 503, "unavailable", "AI is temporarily unavailable. Please try again later.");
  }

  return user;
}

// Verifies the student's login without counting toward the AI limit (for non-AI actions).
export async function verifyUser(req, res) {
  let app;
  try { app = adminApp(); }
  catch (e) {
    console.error("verifyUser setup:", e.message);
    return fail(res, 503, "unavailable", "This is temporarily unavailable. Please try again later.");
  }
  if (!(await checkAppCheck(req, res))) return null;
  const match = (req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return fail(res, 401, "login_required", "Please sign in first.");
  try { return await getAuth(app).verifyIdToken(match[1]); }
  catch { return fail(res, 401, "login_required", "Your session expired. Please sign in again."); }
}
