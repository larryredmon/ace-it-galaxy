// Ace It Galaxy Plus on the website: plan status, Stripe Checkout and the manage-subscription page.
import { useEffect, useState } from "react";
import { auth, appCheckHeader } from "./firebase";

export const PLUS_PLANS = [
  { key: "monthly",  name: "Monthly",  price: "$6.99",  per: "/month",    note: "Cancel anytime",                 trial: true },
  { key: "semester", name: "Semester", price: "$19.99", per: "/4 months", note: "About $5/month · billed every 4 months", trial: false },
  { key: "yearly",   name: "Yearly",   price: "$49.99", per: "/year",     note: "About $4.17/month · best value",  trial: true },
];
export const PLUS_PERKS = [
  "Ace's smartest AI for flashcards, notes, Visual Notes and explanations",
  "300 AI uses a month instead of 20 a day",
  "Never paused when the site gets busy",
  "Every free tool stays free, with or without Plus",
];

async function call(method, body) {
  const u = auth.currentUser;
  if (!u) throw Object.assign(new Error("Please sign in first."), { code: "login" });
  const res = await fetch("/api/billing", {
    method,
    headers: { ...(await appCheckHeader()), Authorization: `Bearer ${await u.getIdToken()}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || "Something went wrong. Please try again.");
  return data;
}

let cached = null;
export async function getPlusStatus(force = false) {
  if (cached && !force) return cached;
  cached = await call("GET");
  window.dispatchEvent(new CustomEvent("ace-plus-status", { detail: cached }));
  return cached;
}

// The student's plan: null while loading, then { enabled, plan, status, periodEnd, ... }.
export function usePlusStatus(user) {
  const [status, setStatus] = useState(cached);
  useEffect(() => {
    const on = (e) => setStatus(e.detail);
    window.addEventListener("ace-plus-status", on);
    return () => window.removeEventListener("ace-plus-status", on);
  }, []);
  useEffect(() => {
    if (!user) return;
    getPlusStatus(true).then(setStatus).catch(() => {});
  }, [user]);
  return status;
}

export async function startCheckout(plan, founding = false) {
  const { url } = await call("POST", { action: "checkout", plan, founding });
  window.location.assign(url);
}
export async function openBillingPortal() {
  const { url } = await call("POST", { action: "portal" });
  window.location.assign(url);
}
// Opens the "Upgrade to Plus" window from anywhere on the site.
export const openPlus = () => window.dispatchEvent(new CustomEvent("ace-open-plus"));
export const fmtDate = (sec) => sec ? new Date(sec * 1000).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }) : "";
