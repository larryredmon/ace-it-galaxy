// Stripe tells us here when a subscription starts, renews, changes or ends, and we update
// the student's Plus status in Firestore (collection "plus", one document per student).
// In the Stripe dashboard: Developers → Webhooks → add https://www.aceitgalaxy.com/api/stripe-webhook
// with the events listed below, then put its signing secret in Vercel as STRIPE_WEBHOOK_SECRET.
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { adminApp } from "./_lib/guard.js";
import { stripe, verifyWebhook, planFromSubscription } from "./_lib/stripe.js";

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
    } else {
      // Checkout finished or a payment failed: read the subscription fresh so the status is current.
      const subId = typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id;
      if (subId) await saveSubscription(db, await stripe("GET", `subscriptions/${subId}`));
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    console.error("[stripe-webhook]", event.type, e.message);
    return res.status(500).json({ error: "Webhook handling failed" }); // Stripe retries automatically
  }
}
