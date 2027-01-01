// Ace It Galaxy Plus billing (Stripe).
//   GET  /api/billing                      → the signed-in student's plan
//   POST /api/billing {action:"checkout", plan:"monthly"|"semester"|"yearly", founding?:true}
//                                          → { url } of a Stripe Checkout page
//   POST /api/billing {action:"portal"}    → { url } of the Stripe page to manage or cancel
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { adminApp, verifyUser, getPlus } from "./_lib/guard.js";
import { stripe, stripeEnabled, PLANS, TRIAL_DAYS, priceFor, foundingCoupon, managedPayments } from "./_lib/stripe.js";

const siteUrl = (req) => {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "www.aceitgalaxy.com");
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
};

async function customerFor(db, uid, plus) {
  if (plus?.customerId) return plus.customerId;
  const u = await getAuth(adminApp()).getUser(uid);
  const c = await stripe("POST", "customers", { email: u.email || undefined, name: u.displayName || undefined, metadata: { uid } });
  await db.collection("plus").doc(uid).set({ customerId: c.id, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return c.id;
}

// While testing, Plus is only visible to the emails in PLUS_TESTERS (comma-separated, Vercel).
// At launch, set PLUS_PUBLIC=true to show it to everyone.
const visibleTo = (user) => process.env.PLUS_PUBLIC === "true" ||
  String(process.env.PLUS_TESTERS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean).includes(String(user.email || "").toLowerCase());

export default async function handler(req, res) {
  const off = () => req.method === "GET"
    ? res.status(200).json({ enabled: false, plan: null })
    : res.status(503).json({ error: { message: "Plus isn't available yet. Check back soon!" } });
  if (!stripeEnabled()) return off();
  const user = await verifyUser(req, res);
  if (!user) return;
  if (!visibleTo(user)) return off();
  const db = getFirestore(adminApp());

  try {
    const plus = await getPlus(db, user.uid);

    if (req.method === "GET") {
      return res.status(200).json({
        enabled: true,
        plan: plus?.active ? plus.plan : null,
        status: plus?.status || null,
        periodEnd: plus?.periodEnd || null,
        cancelAtPeriodEnd: !!plus?.cancelAtPeriodEnd,
        trialEnd: plus?.trialEnd || null,
        canTrial: !plus?.trialUsed,
      });
    }
    if (req.method !== "POST") return res.status(405).json({ error: { message: "Method not allowed" } });

    const { action, plan: planKey, founding } = req.body || {};
    const base = siteUrl(req);

    if (action === "portal") {
      if (!plus?.customerId) return res.status(400).json({ error: { message: "You don't have a Plus subscription yet." } });
      const s = await stripe("POST", "billing_portal/sessions", { customer: plus.customerId, return_url: `${base}/settings` });
      return res.status(200).json({ url: s.url });
    }

    if (action === "checkout") {
      const plan = PLANS[planKey];
      if (!plan) return res.status(400).json({ error: { message: "Please pick a plan." } });
      if (plus?.active) return res.status(400).json({ error: { message: "You already have Plus. You can change plans from Settings → Manage subscription." } });
      const customer = await customerFor(db, user.uid, plus);
      const params = {
        mode: "subscription",
        customer,
        client_reference_id: user.uid,
        line_items: [{ price: await priceFor(planKey), quantity: 1 }],
        subscription_data: { metadata: { uid: user.uid, plan: planKey } },
        metadata: { uid: user.uid, plan: planKey },
        success_url: `${base}/?plus=success`,
        cancel_url: `${base}/?plus=cancel`,
      };
      // One free trial per student, on the monthly and yearly plans.
      if (plan.trial && !plus?.trialUsed) params.subscription_data.trial_period_days = TRIAL_DAYS;
      const coupon = founding && planKey === "yearly" ? await foundingCoupon() : null;
      if (coupon) params.discounts = [{ coupon }];
      else params.allow_promotion_codes = "true";
      // Stripe as merchant of record: handles sales tax/VAT, fraud and disputes.
      if (managedPayments()) params.managed_payments = { enabled: "true" };
      const s = await stripe("POST", "checkout/sessions", params);
      return res.status(200).json({ url: s.url, founding: !!coupon });
    }

    return res.status(400).json({ error: { message: "Unknown action" } });
  } catch (e) {
    console.error("[billing]", e.message);
    return res.status(500).json({ error: { message: "Couldn't reach the payment service. Please try again in a minute." } });
  }
}
