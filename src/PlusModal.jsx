// "Upgrade to Plus" window: pick a plan, confirm age/parent permission, go to Stripe Checkout.
import { useState } from "react";
import { PLUS_PLANS, PLUS_PERKS, startCheckout } from "./plus";

const INK = "#1A1814", MUTED = "#6F6B63", GOLD = "#F5C842";

export default function PlusModal({ onClose, user, openAuth, status }) {
  const [plan, setPlan] = useState("yearly");
  const [founding, setFounding] = useState(true);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const canTrial = status?.canTrial !== false;
  const chosen = PLUS_PLANS.find(p => p.key === plan);
  const trial = canTrial && chosen.trial;

  const go = async () => {
    if (!user) { onClose(); openAuth?.("signup"); return; }
    if (!agree) { setErr("Please confirm the box above first."); return; }
    setBusy(true); setErr("");
    try { await startCheckout(plan, plan === "yearly" && founding); }
    catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Ace It Galaxy Plus" onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100002, background: "rgba(16,12,8,0.55)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "'DM Sans', sans-serif" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(560px, 100%)", maxHeight: "calc(100vh - 32px)", overflowY: "auto", background: "#fff", borderRadius: 20, padding: "26px 22px 20px", boxShadow: "0 24px 70px rgba(0,0,0,0.35)", textAlign: "left", color: INK, boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
          <img src="/mascots/ace-head.webp" alt="" width={40} height={40} style={{ borderRadius: "50%", background: "#FFF6DA" }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 900 }}>Ace It Galaxy <span style={{ color: "#C98A00" }}>Plus</span></div>
            <div style={{ fontSize: 13, color: MUTED }}>Study smarter with Ace's best AI.</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", fontSize: 18, color: MUTED, cursor: "pointer" }}>✕</button>
        </div>

        <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 18px", display: "grid", gap: 7 }}>
          {PLUS_PERKS.map(p => <li key={p} style={{ display: "flex", gap: 9, fontSize: 14 }}><span aria-hidden="true" style={{ color: "#1E8E4F", fontWeight: 900 }}>✓</span>{p}</li>)}
        </ul>

        <div role="radiogroup" aria-label="Choose a plan" style={{ display: "grid", gap: 10 }}>
          {PLUS_PLANS.map(p => {
            const on = p.key === plan;
            const showFounding = p.key === "yearly" && founding;
            return (
              <button key={p.key} role="radio" aria-checked={on} onClick={() => setPlan(p.key)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", padding: "13px 14px", borderRadius: 14, cursor: "pointer", background: on ? "#FFF8E1" : "#fff", border: `2px solid ${on ? GOLD : "#ECEAE4"}`, fontFamily: "inherit", color: INK }}>
                <span aria-hidden="true" style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${on ? "#C98A00" : "#C9C4B8"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{on && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#C98A00" }} />}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 800, fontSize: 15 }}>{p.name}</span>
                  {p.key === "yearly" && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, background: "#1A1814", color: GOLD, borderRadius: 999, padding: "2px 8px" }}>BEST VALUE</span>}
                  <span style={{ display: "block", fontSize: 12.5, color: MUTED, marginTop: 2 }}>{showFounding ? "About $3.33/month · best value" : p.note}{canTrial && p.trial ? " · 7-day free trial" : ""}</span>
                </span>
                <span style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {showFounding && <span style={{ display: "block", fontSize: 12, color: MUTED, textDecoration: "line-through" }}>{p.price}</span>}
                  <span style={{ fontWeight: 900, fontSize: 17 }}>{showFounding ? "$39.99" : p.price}</span>
                  <span style={{ fontSize: 12, color: MUTED }}>{p.per}</span>
                </span>
              </button>
            );
          })}
        </div>

        {plan === "yearly" && (
          <label style={{ display: "flex", gap: 9, alignItems: "flex-start", marginTop: 12, fontSize: 13, color: INK, cursor: "pointer" }}>
            <input type="checkbox" checked={founding} onChange={e => setFounding(e.target.checked)} style={{ marginTop: 2 }} />
            <span><b>Founding Member price:</b> $39.99/year for as long as you stay subscribed. Only for the first 100 students.</span>
          </label>
        )}

        <label style={{ display: "flex", gap: 9, alignItems: "flex-start", marginTop: 14, fontSize: 13, color: INK, cursor: "pointer", background: "#F7F6F2", borderRadius: 12, padding: "10px 12px" }}>
          <input type="checkbox" checked={agree} onChange={e => { setAgree(e.target.checked); setErr(""); }} style={{ marginTop: 2 }} />
          <span>I'm 18 or older, or my parent or guardian is paying and agrees to the <a href="/terms" target="_blank" rel="noreferrer" style={{ color: "#8A5A00" }}>Terms</a>.</span>
        </label>

        {err && <div role="alert" style={{ color: "#B42318", fontSize: 13, marginTop: 10 }}>{err}</div>}

        <button onClick={go} disabled={busy}
          style={{ width: "100%", marginTop: 14, padding: "14px 0", borderRadius: 12, border: "none", background: INK, color: "#fff", fontSize: 15, fontWeight: 800, cursor: busy ? "wait" : "pointer", fontFamily: "inherit" }}>
          {busy ? "Opening secure checkout…" : !user ? "Sign up to get Plus" : trial ? "Start 7-day free trial" : "Continue to payment"}
        </button>
        <p style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.5, margin: "10px 2px 0", textAlign: "center" }}>
          {trial ? "You won't be charged until your trial ends. " : ""}Renews automatically until you cancel. Cancel anytime in Settings.
          Payments are handled securely by Stripe; Ace It Galaxy never sees your card number.
        </p>
      </div>
    </div>
  );
}
