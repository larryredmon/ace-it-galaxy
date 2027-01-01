// Stripe tells us here when a subscription starts, renews, changes or ends, and we update
// the student's Plus status in Firestore (collection "plus", one document per student).
// In the Stripe dashboard: Developers → Webhooks → add https://www.aceitgalaxy.com/api/stripe-webhook
// with the events listed below, then put its signing secret in Vercel as STRIPE_WEBHOOK_SECRET.
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { adminApp } from "./_lib/guard.js";
import { stripe, verifyWebhook, planFromSubscription, FOUNDING_COUPON } from "./_lib/stripe.js";

const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.payment_failed"];

// The signature check needs the exact bytes Stripe sent, so read the raw stream before anything
// touches req.body (Vercel only parses the body when req.body is first read).
async function rawBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  if (chunks.length) return Buffer.concat(chunks).toString("utf8");
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  return "";
}

// The Founding Member discount ($10 off) is only for the yearly plan. If a founding student
// switches to monthly or semester in the billing portal, take the discount off so it doesn't
// make those plans nearly free.
async function dropFoundingIfNotYearly(sub) {
  const plan = planFromSubscription(sub);
  if (!plan || plan === "yearly" || sub.status === "canceled") return;
  const fresh = await stripe("GET", `subscriptions/${sub.id}`, { "expand[]": "discounts" });
  const list = Array.isArray(fresh.discounts) ? fresh.discounts : [];
  const couponOf = (d) => d?.source?.coupon?.id || d?.source?.coupon || d?.coupon?.id || d?.coupon;
  if (!list.some(d => couponOf(d) === FOUNDING_COUPON)) return;
  const keep = list.filter(d => couponOf(d) !== FOUNDING_COUPON).map(d => ({ discount: d.id }));
  await stripe("POST", `subscriptions/${sub.id}`, keep.length ? { discounts: keep } : { discounts: "" });
  console.log("[stripe-webhook] founding discount removed (plan is", plan + ")", sub.id);
}

async function saveSubscription(db, sub) {
  const uid = sub.metadata?.uid;
  if (!uid) { console.warn("[stripe-webhook] subscription without uid", sub.id); return; }
  const item = sub.items?.data?.[0] || {};
  await db.collection("plus").doc(uid).set({
    status: sub.status,
    plan: planFromSubscription(sub),
    subscriptionId: sub.id,
    customerId: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    periodEnd: item.current_period_end || sub.current_period_end || null,
    cancelAtPeriodEnd: !!sub.cancel_at_period_end,
    trialEnd: sub.trial_end || null,
    ...(sub.trial_end ? { trialUsed: true } : {}),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log("[stripe-webhook]", uid, sub.status, planFromSubscription(sub));
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const body = await rawBody(req);
  if (!verifyWebhook(body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET)) {
    console.warn("[stripe-webhook] bad signature");
    return res.status(400).json({ error: "Invalid signature" });
  }
  const event = JSON.parse(body);
  if (!EVENTS.includes(event.type)) return res.status(200).json({ received: true });
  try {
    const db = getFirestore(adminApp());
    const obj = event.data.object;
    if (event.type.startsWith("customer.subscription.")) {
      await saveSubscription(db, obj);
      if (event.type === "customer.subscription.updated") {
        try { await dropFoundingIfNotYearly(obj); } catch (e) { console.error("[stripe-webhook] founding check", e.message); }
      }
    } else {
      // Checkout finished or a payment failed: read the subscription fresh so the status is current.
      // (Newer Stripe versions put an invoice's subscription under parent.subscription_details.)
      const ref = obj.subscription || obj.parent?.subscription_details?.subscription;
      const subId = typeof ref === "string" ? ref : ref?.id;
      if (subId) await saveSubscription(db, await stripe("GET", `subscriptions/${subId}`));
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    console.error("[stripe-webhook]", event.type, e.message);
    return res.status(500).json({ error: "Webhook handling failed" }); // Stripe retries automatically
  }
}
