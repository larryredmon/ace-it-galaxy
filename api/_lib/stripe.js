// Stripe helpers for Ace It Galaxy Plus. Uses Stripe's REST API directly (no extra package).
// Files under api/_lib are not deployed as their own endpoints.
import crypto from "node:crypto";

// Set in Vercel (never in code): STRIPE_SECRET_KEY (sk_test_… while testing, sk_live_… at launch)
// and STRIPE_WEBHOOK_SECRET (whsec_…, from the webhook endpoint in the Stripe dashboard).
export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY;

// The three Plus plans. Every plan renews until the student cancels.
// Prices and products are created in Stripe automatically the first time they're needed
// (looked up by lookup_key), so nothing has to be set up by hand in the dashboard.
export const PLANS = {
  monthly:  { lookup: "aig_plus_monthly_699",   amount: 699,  interval: "month", count: 1,  label: "Plus · Monthly",  trial: true },
  semester: { lookup: "aig_plus_semester_1999", amount: 1999, interval: "month", count: 4,  label: "Plus · Semester", trial: false },
  yearly:   { lookup: "aig_plus_yearly_4999",   amount: 4999, interval: "year",  count: 1,  label: "Plus · Yearly",   trial: true },
};
export const TRIAL_DAYS = 7;
export const FOUNDING_COUPON = "AIG_FOUNDING_YEARLY";   // $10 off the yearly plan, forever, first 100 students
const PRODUCT_ID = "aig_plus";
// Tax category for Plus: "Software as a service (SaaS) - personal use". Managed Payments
// (Stripe as merchant of record) requires an eligible tax code on every product.
const TAX_CODE = "txcd_10103000";
// Pinned so Stripe's responses don't change shape under us. managed_payments needs 2026-02-25 or later.
const STRIPE_VERSION = "2026-02-25.clover";
// Managed Payments is on unless STRIPE_MANAGED_PAYMENTS is set to "false" in Vercel.
export const managedPayments = () => process.env.STRIPE_MANAGED_PAYMENTS !== "false";

// Flatten {a:{b:1}, c:[x]} into Stripe's form encoding: a[b]=1&c[0]=x
function form(obj, prefix = "", out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out.join("&");
}

export async function stripe(method, path, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}${method === "GET" && params ? `?${form(params)}` : ""}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": STRIPE_VERSION },
    body: method === "GET" ? undefined : form(params || {}),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Stripe ${res.status}`);
    err.code = data?.error?.code; err.status = res.status;
    throw err;
  }
  return data;
}

// Makes sure the Plus product exists and has its tax code (once per server instance).
let productReady = false;
async function ensureProduct() {
  if (productReady) return;
  let product = null;
  try { product = await stripe("GET", `products/${PRODUCT_ID}`); }
  catch (e) { if (e.status !== 404) throw e; }
  if (!product) await stripe("POST", "products", { id: PRODUCT_ID, name: "Ace It Galaxy Plus", description: "Smarter AI and more AI uses across Ace It Galaxy.", tax_code: TAX_CODE });
  else if (product.tax_code !== TAX_CODE && (product.tax_code?.id || null) !== TAX_CODE) await stripe("POST", `products/${PRODUCT_ID}`, { tax_code: TAX_CODE });
  productReady = true;
}

// Finds (or creates once) the Plus product and the price for a plan.
const priceCache = {};
export async function priceFor(planKey) {
  const plan = PLANS[planKey];
  if (!plan) throw new Error("Unknown plan");
  if (priceCache[planKey]) return priceCache[planKey];
  await ensureProduct();
  const found = await stripe("GET", "prices", { "lookup_keys[]": plan.lookup, active: "true", limit: 1 });
  if (found.data?.[0]) return (priceCache[planKey] = found.data[0].id);
  const price = await stripe("POST", "prices", {
    product: PRODUCT_ID, currency: "usd", unit_amount: plan.amount, lookup_key: plan.lookup, nickname: plan.label,
    recurring: { interval: plan.interval, interval_count: plan.count },
  });
  return (priceCache[planKey] = price.id);
}

// Founding Member discount: $10 off yearly ($49.99 → $39.99) for as long as they stay subscribed,
// limited to the first 100 students. Returns null once it's used up.
export async function foundingCoupon() {
  try {
    const c = await stripe("GET", `coupons/${FOUNDING_COUPON}`);
    return c.valid ? c.id : null;
  } catch (e) {
    if (e.status !== 404) throw e;
    const c = await stripe("POST", "coupons", { id: FOUNDING_COUPON, name: "Founding Member", amount_off: 1000, currency: "usd", duration: "forever", max_redemptions: 100 });
    return c.id;
  }
}

// Checks that a webhook really came from Stripe (Stripe-Signature header, 5-minute window).
export function verifyWebhook(rawBody, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(String(header).split(",").map(p => p.split("=")).filter(p => p.length === 2).map(([k, v]) => [k.trim(), v.trim()]));
  const sigs = String(header).split(",").filter(p => p.trim().startsWith("v1=")).map(p => p.trim().slice(3));
  const t = Number(parts.t);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

// Which plan a Stripe subscription is on (by the price's lookup key).
export function planFromSubscription(sub) {
  const lookup = sub?.items?.data?.[0]?.price?.lookup_key;
  return Object.keys(PLANS).find(k => PLANS[k].lookup === lookup) || null;
}
