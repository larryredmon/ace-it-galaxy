import { SEO_CONTENT, SEO_APP_ORDER, PAGE_META, LANDING_FAQS } from "./seo/content.js";
import { Markdown } from "./markdown.jsx";
import { lazy, useRef, useState, useEffect, Component, Suspense, Fragment } from "react";
import StudyWithAce from "./StudyWithAce.jsx";
import { getDoc, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, auth, APPLE_SIGNIN_ENABLED, googleProvider, appleProvider, appCheckHeader } from "./firebase";
import { signInWithEmailAndPassword, linkWithCredential, createUserWithEmailAndPassword, updateProfile, sendEmailVerification, signInWithPopup, GoogleAuthProvider, OAuthProvider, signInWithRedirect, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence, getRedirectResult, onAuthStateChanged } from "firebase/auth";
import { cloudSync } from "./cloudSync";
import { AceHead, PA_COLOR, PA_DARK, PA_GLOW, aceRemember, aiFetch, readAceMemory, tpSync, useInstallApp } from "./shared.jsx";
import { Icon, useAiUsage } from "./shared.jsx";

const FlashCardsApp = lazy(() => import("./apps/FlashCardsApp.jsx"));
const BrainMapApp = lazy(() => import("./apps/BrainMapApp.jsx"));
const TextSimplifierApp = lazy(() => import("./apps/TextSimplifierApp.jsx"));
const PersonalAssistantApp = lazy(() => import("./apps/PersonalAssistantApp.jsx"));
const SettingsApp = lazy(() => import("./apps/SettingsApp.jsx"));
const NotesApp = lazy(() => import("./apps/NotesApp.jsx"));
const TrackerApp = lazy(() => import("./apps/TrackerApp.jsx"));
const JournalApp = lazy(() => import("./apps/JournalApp.jsx"));
const CourseHubApp = lazy(() => import("./apps/CourseHubApp.jsx"));
const PrivacyPolicyPage = lazy(() => import("./apps/LegalPages.jsx").then(m => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import("./apps/LegalPages.jsx").then(m => ({ default: m.TermsOfServicePage })));

const StudyBuddyApp = lazy(() => import("./apps/StudyBuddyApp.jsx"));
const PlusModal = lazy(() => import("./PlusModal.jsx"));
import { usePlusStatus, getPlusStatus } from "./plus";

// ── Error reporting: crashes are sent to /api/log-error and show up in Vercel's logs ──
const reportedErrors = new Set();

function reportError(error, source = "window", extra = "") {
  try {
    const message = String(error?.message || error || "Unknown error").slice(0, 500);
    const key = source + message;
    if (reportedErrors.has(key) || reportedErrors.size > 20) return;
    reportedErrors.add(key);
    const body = JSON.stringify({
      message, source,
      stack: String(error?.stack || "").slice(0, 2000),
      extra: String(extra || "").slice(0, 1000),
      url: location.pathname, ua: navigator.userAgent.slice(0, 200), at: new Date().toISOString(),
    });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/log-error", new Blob([body], { type: "application/json" }));
    else fetch("/api/log-error", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {}
}

if (typeof window !== "undefined" && !window.__aceErrorHooks) {
  window.__aceErrorHooks = true;
  window.addEventListener("error", (e) => { if (e?.error || e?.message) reportError(e.error || e.message, "window"); });
  window.addEventListener("unhandledrejection", (e) => reportError(e?.reason, "promise"));
}

// ── Feedback: stars + message, sent to /api/feedback. Open from anywhere with
//    window.dispatchEvent(new CustomEvent("tp-open-feedback", { detail: { source: "settings" } }))
function FeedbackModal({ source, onClose }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const send = async () => {
    setState("sending");
    try {
      const headers = { "Content-Type": "application/json", ...(await appCheckHeader()) };
      if (auth.currentUser) headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
      const res = await fetch("/api/feedback", { method: "POST", headers, body: JSON.stringify({ stars, message, page: window.location.pathname, source }) });
      setState(res.ok ? "done" : "error");
      try { localStorage.setItem("tp_feedback_asked", "1"); } catch { /* ignore */ }
    } catch { setState("error"); }
  };
  const share = async () => {
    const data = { title: "Ace It Galaxy", text: "Free AI study tools — flash cards, notes, an AI study owl and more.", url: "https://www.aceitgalaxy.com" };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); setState("copied"); } } catch { /* cancelled */ }
  };
  const ink = "#1A1814", muted = "#6F6B63";
  return (
    <div role="dialog" aria-modal="true" aria-label="Send feedback" onClick={onClose}
      style={{ position:"fixed", inset:0, zIndex:100002, background:"rgba(6,4,14,0.55)", display:"flex", alignItems:"center", justifyContent:"center", padding:16, fontFamily:"'DM Sans',sans-serif" }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"min(420px, 100%)", background:"#fff", borderRadius:16, padding:"24px 22px", boxShadow:"0 20px 60px rgba(0,0,0,0.3)", textAlign:"left" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
          <img src="/mascots/ace-head.webp" alt="" width={40} height={40} />
          <div style={{ flex:1 }}>
            <div style={{ fontSize:17, fontWeight:700, color:ink }}>{state === "done" || state === "copied" ? "Thanks a ton!" : "How's Ace It Galaxy working for you?"}</div>
            <div style={{ fontSize:13, color:muted }}>{state === "done" || state === "copied" ? "Ace reads every message." : "Your feedback shapes what we build next."}</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background:"none", border:"none", fontSize:18, color:muted, cursor:"pointer" }}>✕</button>
        </div>
        {state === "done" || state === "copied" ? (
          <>
            {stars >= 4 && <p style={{ fontSize:14, color:ink, lineHeight:1.6, margin:"0 0 14px" }}>Know someone who'd like it? Sharing is the biggest help for a free app.</p>}
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
              {stars >= 4 && <button onClick={share} style={{ background:"#F5C842", border:"none", borderRadius:8, padding:"10px 16px", fontSize:13, fontWeight:700, color:ink, cursor:"pointer" }}>{state === "copied" ? "✓ Link copied" : "Share with a friend"}</button>}
              <button onClick={onClose} style={{ background:ink, border:"none", borderRadius:8, padding:"10px 16px", fontSize:13, fontWeight:700, color:"#fff", cursor:"pointer" }}>Done</button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display:"flex", gap:6, justifyContent:"center", margin:"6px 0 14px" }}>
              {[1,2,3,4,5].map(s => (
                <button key={s} aria-label={`${s} star${s > 1 ? "s" : ""}`} onClick={() => setStars(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
                  style={{ background:"none", border:"none", fontSize:34, lineHeight:1, cursor:"pointer", color: s <= (hover || stars) ? "#F5C842" : "#E2DED6", padding:2 }}>★</button>
              ))}
            </div>
            <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={2000} rows={4}
              placeholder={stars && stars <= 3 ? "What should we fix or add?" : "Anything you love, or wish it did? (optional)"}
              style={{ width:"100%", boxSizing:"border-box", border:"1px solid #DAD6CE", borderRadius:10, padding:"10px 12px", fontSize:14, fontFamily:"inherit", color:ink, resize:"vertical", outline:"none" }} />
            {state === "error" && <div role="alert" style={{ fontSize:13, color:"#B42318", marginTop:8 }}>Couldn't send. Check your connection and try again.</div>}
            <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:14 }}>
              <button onClick={onClose} style={{ background:"#fff", border:"1px solid #DAD6CE", borderRadius:8, padding:"10px 16px", fontSize:13, fontWeight:600, color:ink, cursor:"pointer" }}>Not now</button>
              <button onClick={send} disabled={state === "sending" || (!stars && !message.trim())}
                style={{ background:ink, border:"none", borderRadius:8, padding:"10px 16px", fontSize:13, fontWeight:700, color:"#fff", cursor:"pointer", opacity: (!stars && !message.trim()) ? 0.4 : 1 }}>{state === "sending" ? "Sending…" : "Send"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// A one-time, gentle "how's it going?" after a student has used the site on 3 different days.
function FeedbackNudge({ onRate, onClose }) {
  return (
    <div role="status" style={{ position:"fixed", left:"50%", bottom:24, transform:"translateX(-50%)", zIndex:100000, width:"min(420px, calc(100vw - 32px))", display:"flex", alignItems:"center", gap:12, background:"#1A1814", color:"#F7F6F2", borderRadius:14, padding:"12px 14px", boxShadow:"0 12px 40px rgba(0,0,0,0.35)", fontFamily:"'DM Sans',sans-serif", fontSize:14 }}>
      <img src="/mascots/ace-head.webp" alt="" width={34} height={34} style={{ borderRadius:"50%", background:"#fff", flexShrink:0 }} />
      <div style={{ flex:1, lineHeight:1.4 }}>Enjoying Ace It Galaxy so far?</div>
      <button onClick={onRate} style={{ background:"#F5C842", border:"none", borderRadius:8, padding:"8px 12px", fontSize:13, fontWeight:700, color:"#1A1814", cursor:"pointer", whiteSpace:"nowrap" }}>Rate it</button>
      <button onClick={onClose} aria-label="Dismiss" style={{ background:"none", border:"none", color:"rgba(255,255,255,0.5)", fontSize:16, cursor:"pointer" }}>✕</button>
    </div>
  );
}

function AiNotice({ message, onClose, action }) {
  return (
    <div role="status" style={{ position:"fixed", left:"50%", bottom:24, transform:"translateX(-50%)", zIndex:100001, maxWidth:"min(440px, calc(100vw - 32px))", display:"flex", alignItems:"center", gap:12, padding:"12px 14px", borderRadius:14, background:"#0F1B33", color:"#F7F6F2", boxShadow:"0 12px 40px rgba(0,0,0,0.35)", border:"1px solid rgba(245,200,66,0.35)", fontFamily:"'DM Sans',sans-serif", fontSize:13, lineHeight:1.5 }}>
      <img src="/mascots/ace-head.webp" alt="" width={32} height={32} style={{ width:32, height:32, borderRadius:"50%", background:"#fff", flexShrink:0 }} />
      <div style={{ flex:1 }}>{message}</div>
      {action && <button onClick={() => { action.onClick(); onClose(); }} style={{ background:"#F5C842", color:"#1A1814", border:"none", borderRadius:8, padding:"7px 11px", fontSize:12.5, fontWeight:800, cursor:"pointer", whiteSpace:"nowrap", fontFamily:"inherit" }}>{action.label}</button>}
      <button onClick={onClose} aria-label="Dismiss" style={{ background:"none", border:"none", color:"rgba(255,255,255,0.5)", fontSize:16, cursor:"pointer", lineHeight:1 }}>✕</button>
    </div>
  );
}

function AppChunkFallback() {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#06040E", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 28, fontWeight: 900, color: "#F5C842", letterSpacing: -0.5 }}>Ace It ✦</div>
    </div>
  );
}

function aceMemoryContext() {
  const m = readAceMemory();
  if (!m.enabled || !m.notes.length) return "";
  return "\n\n═══ WHAT ACE REMEMBERS ABOUT THIS STUDENT (from past chats) ═══\n" + m.notes.map(n => "- " + n.text).join("\n");
}

// Refined, curated palette — desaturated sophistication with precise accents
// Apps hidden for now (code and students' saved data are kept). Remove an id here to bring it back.
const HIDDEN_APPS = ["coursehub", "journal", "assistant"];
const ALL_PLANETS = [
  { id: 1,  appId: "flashcards",   name: "Flash Cards",       symbol: "✦", color: "#C8B8FF", glow: "#9B7FFF", size: 48, orbitRadius: 110, speed: 45, desc: "Build decks, flip cards, master anything." },
  { id: 2,  appId: "notes",        name: "Notes",             symbol: "⬡", color: "#F0D080", glow: "#D4A830", size: 42, orbitRadius: 152, speed: 52, desc: "Write, record and organize notes. Upload any material and AI turns it into clean study notes." },
  { id: 16, appId: "tracker",      name: "Calendar",           symbol: "◷", color: "#6ED9B8", glow: "#2BAE7E", size: 36, orbitRadius: 290, speed: 38, desc: "Your planner, calendar and to-do list in one place." },
  { id: 3,  appId: "brainmap",     name: "Brain Map",         symbol: "✺", color: "#F0A8C0", glow: "#D4607A", size: 46, orbitRadius: 195, speed: 38, desc: "Visualize ideas and connect concepts." },
  { id: 4,  appId: "simplifier",   name: "Text Simplifier",   symbol: "≋", color: "#6ED9B8", glow: "#2BAE7E", size: 44, orbitRadius: 238, speed: 60, desc: "Break down complex text instantly." },
  { id: 10, appId: "assistant",    name: "Personal Assistant",symbol: "⊕", color: "#90C8F8", glow: "#4898E8", size: 42, orbitRadius: 470, speed: 42, desc: "Your 24/7 AI study and life companion." },
  { id: 13, appId: "studybuddy",   name: "Study Buddy",       symbol: "❋", color: "#FFA8D0", glow: "#FF5CA8", size: 44, orbitRadius: 582, speed: 44, desc: "Find study partners and study together online." },
  { id: 14, appId: "settings",     name: "Settings",          symbol: null, color: "#B8C8E8", glow: "#7090C0", size: 36, orbitRadius: 622, speed: 38, desc: "Customize your learning experience." },
  { id: 15, appId: "journal",      name: "Journal",           symbol: null, color: "#E8C4F0", glow: "#B060D0", size: 43, orbitRadius: 660, speed: 46, desc: "Write freely. Reflect deeply." },
  { id: 17, appId: "coursehub",    name: "Course Hub",        symbol: "◎", color: "#6ED9B8", glow: "#2BAE7E", size: 46, orbitRadius: 740, speed: 34, desc: "Upload your coursework once. Get flash cards, brain maps, and study plans automatically." },
];
const PLANETS = ALL_PLANETS.filter(p => !HIDDEN_APPS.includes(p.appId));


// Planet colors and icons, shared by the galaxy and the phone grid.
// Rounded-square path (app-icon shape), with a fallback for browsers without ctx.roundRect.
const aigRoundRect=(c,x,y,w,h,r)=>{if(c.roundRect){c.roundRect(x,y,w,h,r);return;}c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
const mixHex=(h,t,k)=>{const a=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),b=[1,3,5].map(i=>parseInt(t.slice(i,i+2),16));return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('');};
// Planet icons: bold, filled, two-tone. "M" = main shape (white), "A" = accent (a deep shade of the planet color).
const ICON_PATHS={
  flashcards:"<rect x=\"6\" y=\"3\" width=\"14\" height=\"10\" rx=\"2\" transform=\"rotate(-9 13 8)\" fill=\"M\" opacity=\".5\"/><rect x=\"3\" y=\"7.5\" width=\"16.5\" height=\"11.5\" rx=\"2.3\" fill=\"M\"/><path d=\"M6.6 11.6h9.3M6.6 14.9h5.8\" stroke=\"A\" stroke-width=\"1.7\" stroke-linecap=\"round\"/>",
  notes:"<path d=\"M6 2.5h8.6L19.5 7.4V19.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z\" fill=\"M\"/><path d=\"M14.6 2.5V6.4a1 1 0 0 0 1 1h3.9z\" fill=\"A\" opacity=\".45\"/><path d=\"M7.6 11.2h8.3M7.6 14.3h8.3M7.6 17.4h5\" stroke=\"A\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>",
  tracker:"<rect x=\"3\" y=\"4.5\" width=\"18\" height=\"17\" rx=\"2.6\" fill=\"M\"/><path d=\"M5.6 4.5h12.8A2.6 2.6 0 0 1 21 7.1v2.6H3V7.1a2.6 2.6 0 0 1 2.6-2.6z\" fill=\"A\"/><path d=\"M8 2.5v4.2M16 2.5v4.2\" stroke=\"M\" stroke-width=\"2.1\" stroke-linecap=\"round\"/><path d=\"M8.4 15.2l2.5 2.5 4.8-4.8\" stroke=\"A\" stroke-width=\"2.1\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>",
  brainmap:"<path d=\"M12 12L5 5.8M12 12l7-6.2M12 12l-6.6 6.8M12 12l7 6.4\" stroke=\"M\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><circle cx=\"12\" cy=\"12\" r=\"4.3\" fill=\"M\"/><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"A\"/><circle cx=\"5\" cy=\"5.8\" r=\"2.6\" fill=\"M\"/><circle cx=\"19\" cy=\"5.8\" r=\"2.6\" fill=\"M\"/><circle cx=\"5.4\" cy=\"18.8\" r=\"2.6\" fill=\"M\"/><circle cx=\"19\" cy=\"18.4\" r=\"2.6\" fill=\"M\"/>",
  simplifier:"<path d=\"M3.5 5.5h10.5M3.5 9.6h7.5M3.5 13.7h4.6\" stroke=\"M\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M10 20.8l8.3-8.3\" stroke=\"M\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M17.3 13.5l1-1\" stroke=\"A\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M18.4 2.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z\" fill=\"M\"/>",
  assistant:"<path d=\"M12 3.2c5 0 9.1 3.4 9.1 7.6S17 18.4 12 18.4c-1.06 0-2.08-.15-3.03-.43L4.3 20.3l1.15-3.75C3.95 15.2 2.9 13.1 2.9 10.8c0-4.2 4.1-7.6 9.1-7.6z\" fill=\"M\"/><path d=\"M12 6.4l1.15 3.05 3.05 1.15-3.05 1.15L12 14.8l-1.15-3.05L7.8 10.6l3.05-1.15z\" fill=\"A\"/>",
  studybuddy:"<circle cx=\"16.2\" cy=\"8.4\" r=\"2.9\" fill=\"M\" opacity=\".65\"/><path d=\"M15.4 20.4v-.6c0-1.9-.7-3.7-1.9-5 .7-.4 1.6-.7 2.6-.7 2.9 0 5.2 2.4 5.2 5.3v1z\" fill=\"M\" opacity=\".65\"/><circle cx=\"8.6\" cy=\"7.8\" r=\"3.4\" fill=\"M\"/><path d=\"M2.4 20.4v-.4c0-3.5 2.8-6.3 6.2-6.3s6.2 2.8 6.2 6.3v.4z\" fill=\"M\"/>",
  settings:"<g fill=\"M\"><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(0 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(45 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(90 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(135 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(180 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(225 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(270 12 12)\"/><rect x=\"10.3\" y=\"1.9\" width=\"3.4\" height=\"4.6\" rx=\"1.1\" transform=\"rotate(315 12 12)\"/><circle cx=\"12\" cy=\"12\" r=\"6.9\"/></g><circle cx=\"12\" cy=\"12\" r=\"2.8\" fill=\"A\"/>",
  journal:"<path d=\"M6.2 2.8h11.6a1.6 1.6 0 0 1 1.6 1.6v15.2a1.6 1.6 0 0 1-1.6 1.6H6.2a2.1 2.1 0 0 1-2.1-2.1V4.9a2.1 2.1 0 0 1 2.1-2.1z\" fill=\"M\"/><path d=\"M7.3 2.8v18.4\" stroke=\"A\" stroke-width=\"1.3\" opacity=\".45\"/><path d=\"M12 2.8h4.3v7.6l-2.15-1.6L12 10.4z\" fill=\"A\"/>",
  coursehub:"<path d=\"M12 4L1.6 9.1 12 14.2l10.4-5.1z\" fill=\"M\"/><path d=\"M6 11.6v3.9c0 1.8 2.7 3.2 6 3.2s6-1.4 6-3.2v-3.9l-6 2.95z\" fill=\"M\" opacity=\".8\"/><path d=\"M20.6 9.8v5.1\" stroke=\"M\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><circle cx=\"20.6\" cy=\"15.9\" r=\"1.4\" fill=\"A\"/>",
};
const planetIconSvg = (p, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.28))">${(ICON_PATHS[p.appId] || "").replace(/"M"/g, '"#ffffff"').replace(/"A"/g, `"${mixHex(p.glow || p.color, "#000000", 0.15)}"`)}</svg>`;
// An app-icon tile with its icon, for places outside the galaxy canvas (phone grid, app popup).
function PlanetBadge({ app, size = 44 }) {
  return (
    <div aria-hidden="true" style={{ width:size, height:size, borderRadius:"26%", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0,
      background:`linear-gradient(180deg, ${mixHex(app.color, "#ffffff", 0.12)} 0%, ${mixHex(app.glow || app.color, "#000000", 0.08)} 100%)`,
      boxShadow:"0 2px 6px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.16)" }}
      dangerouslySetInnerHTML={{ __html: planetIconSvg(app, Math.round(size * 0.57)) }} />
  );
}

const TILT = 0.34;

function Stars() {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const count = isMobile ? 40 : 160;
  const stars = useRef(
    Array.from({ length: count }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() < 0.15 ? Math.random() * 1.8 + 1.2 : Math.random() * 0.9 + 0.3,
      opacity: Math.random() * 0.5 + 0.15,
      twinkle: Math.random() * 6 + 4,
      delay: Math.random() * 5,
    }))
  );
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
      {stars.current.map((s, i) => (
        <div key={i} style={{
          position: "absolute", left: `${s.x}%`, top: `${s.y}%`,
          width: s.size, height: s.size, borderRadius: "50%",
          background: i % 7 === 0 ? "#e8d8ff" : i % 5 === 0 ? "#c8e8ff" : "#ffffff",
          opacity: s.opacity,
          animation: isMobile ? "none" : `starPulse ${s.twinkle}s ease-in-out infinite alternate`,
          animationDelay: `${s.delay}s`,
        }} />
      ))}
    </div>
  );
}

function Sun() {
  return (
    <div style={{
      position: "absolute", left: "50%", top: "50%",
      transform: "translate(-50%, -50%)", zIndex: 15,
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      {/* Outermost corona ring */}
      <div style={{
        position: "absolute", width: 174, height: 174, borderRadius: "50%",
        border: "1px solid rgba(210, 180, 100, 0.12)",
        animation: "coronaPulse 4s ease-in-out infinite",
      }} />
      <div style={{
        position: "absolute", width: 148, height: 148, borderRadius: "50%",
        border: "1px solid rgba(210, 180, 100, 0.18)",
        animation: "coronaPulse 4s ease-in-out infinite 0.8s",
      }} />
      {/* Sun body — clean sphere */}
      <div style={{
        width: 110, height: 110, borderRadius: "50%",
        background: "radial-gradient(circle at 38% 32%, #FFF8E8, #F5D96A, #D4A820, #9B6C00)",
        boxShadow: "0 0 30px rgba(212,168,32,0.45), 0 0 70px rgba(212,168,32,0.2), 0 0 120px rgba(212,168,32,0.08)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        position: "relative", zIndex: 1,
      }}>
        {/* Subtle surface shading */}
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: "radial-gradient(circle at 65% 65%, rgba(0,0,0,0.18) 0%, transparent 60%)",
        }} />
        <div style={{
          position: "relative", zIndex: 1,
          display: "flex", flexDirection: "column", alignItems: "center", gap: 1,
        }}>
          <span style={{
            fontFamily: "'Montserrat', sans-serif", fontSize: 11, fontWeight: 800,
            color: "rgba(20,10,0,0.85)", letterSpacing: 2,
            textTransform: "uppercase", lineHeight: 1,
            paddingLeft: 2,
          }}>TEACHER'S</span>
          <span style={{
            fontFamily: "'Montserrat', sans-serif", fontSize: 13, fontWeight: 800,
            color: "rgba(20,10,0,0.85)", letterSpacing: 2,
            textTransform: "uppercase", lineHeight: 1,
            paddingLeft: 2,
          }}>PET</span>
        </div>
      </div>
      {/* Wordmark below */}
      <div style={{
        marginTop: 14, display: "flex", alignItems: "center", gap: 8,
      }}>
        <div style={{ width: 24, height: 1, background: "rgba(212,168,32,0.35)" }} />
        <span style={{
          fontFamily: "'DM Sans', sans-serif", fontSize: 9, fontWeight: 500,
          color: "rgba(212,168,32,0.55)", letterSpacing: 5, textTransform: "uppercase",
        }}>Galaxy</span>
        <div style={{ width: 24, height: 1, background: "rgba(212,168,32,0.35)" }} />
      </div>
    </div>
  );
}

function OrbitRing({ orbitRadius, highlight }) {
  const rx = orbitRadius;
  const ry = orbitRadius * TILT;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, pointerEvents: "none" }}>
      <svg style={{ position: "absolute", left: -rx, top: -ry, overflow: "visible", pointerEvents: "none" }}
        width={rx * 2} height={ry * 2}>
        <ellipse cx={rx} cy={ry} rx={rx} ry={ry} fill="none"
          stroke={highlight ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.04)"}
          strokeWidth={highlight ? "1" : "0.75"}
          strokeDasharray={highlight ? "none" : "2 4"}
        />
      </svg>
    </div>
  );
}

// ── Galaxy app icons (clean SVG line icons) ──────────────────────────────────
function AppIcon({ appId, size = 20, color = "rgba(255,255,255,0.92)" }) { /* v2 */
  const s = size;
  const props = { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", style: { display: "block", filter: `drop-shadow(0 0 4px ${color}88)` } };
  switch (appId) {
    case "flashcards": return (
      <svg {...props}>
        <rect x="3" y="5" width="18" height="13" rx="2"/>
        <path d="M7 9h10M7 13h6"/>
        <path d="M16 13l2 2 3-3" strokeWidth="1.8"/>
      </svg>
    );
    case "notes": return (
      <svg {...props}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="8" y1="13" x2="16" y2="13"/>
        <line x1="8" y1="17" x2="13" y2="17"/>
      </svg>
    );
    case "tracker": return (
      <svg {...props}>
        <rect x="3" y="4" width="18" height="18" rx="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
        <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
      </svg>
    );
    case "brainmap": return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3"/>
        <circle cx="4" cy="6" r="2"/>
        <circle cx="20" cy="6" r="2"/>
        <circle cx="4" cy="18" r="2"/>
        <circle cx="20" cy="18" r="2"/>
        <line x1="9.5" y1="10.5" x2="5.5" y2="7.5"/>
        <line x1="14.5" y1="10.5" x2="18.5" y2="7.5"/>
        <line x1="9.5" y1="13.5" x2="5.5" y2="16.5"/>
        <line x1="14.5" y1="13.5" x2="18.5" y2="16.5"/>
      </svg>
    );
    case "simplifier": return (
      <svg {...props}>
        <path d="M4 6h16M4 10h10M4 14h12M4 18h8"/>
        <circle cx="19" cy="16" r="3"/>
        <path d="M17.5 14.5l3 3"/>
      </svg>
    );
    case "assistant": return (
      <svg {...props}>
        <path d="M12 2a8 8 0 0 1 8 8c0 3-1.6 5.6-4 7.1V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.9A8 8 0 0 1 12 2z"/>
        <line x1="9" y1="21" x2="15" y2="21"/>
        <path d="M9.5 10a2.5 2.5 0 0 1 5 0c0 1.5-2.5 3-2.5 3"/>
        <circle cx="12" cy="16" r=".5" fill={color}/>
      </svg>
    );
    case "studybuddy": return (
      <svg {...props}>
        <circle cx="9" cy="7" r="3"/>
        <circle cx="15" cy="7" r="3"/>
        <path d="M3 21v-2a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2"/>
        <line x1="12" y1="12" x2="12" y2="15"/>
      </svg>
    );
    case "settings": return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3"/>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>
    );
    case "journal": return (
      <svg {...props}>
        <path d="M4 4h16v16H4z" rx="2"/>
        <path d="M8 2v4M16 2v4M4 10h16"/>
        <path d="M8 14l2 2 4-4"/>
      </svg>
    );
    case "coursehub": return (
      <svg {...props}>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
      </svg>
    );
    default: return <svg {...props}><circle cx="12" cy="12" r="8"/></svg>;
  }
}

function Planet({ planet, onClick, isActive }) {
  const angleRef = useRef(-(planet.id * 3.7));
  const lastTimeRef = useRef(null);
  const hoverRef = useRef(false);
  const [state, setState] = useState({ x: 0, y: 0, depthScale: 1, opacity: 1, zIndex: 10 });
  const [hover, setHover] = useState(false);

  const handleMouseEnter = () => { hoverRef.current = true;  setHover(true);  };
  const handleMouseLeave = () => { hoverRef.current = false; setHover(false); };

  useEffect(() => {
    const speedRad = (2 * Math.PI) / (planet.speed * 1000);
    let rafId;
    const animate = (time) => {
      // Only advance the angle when not hovered — planet freezes under the cursor
      if (lastTimeRef.current !== null && !hoverRef.current) {
        angleRef.current += speedRad * (time - lastTimeRef.current);
      }
      lastTimeRef.current = time;
      const angle = angleRef.current;
      const x = Math.cos(angle) * planet.orbitRadius;
      const y = Math.sin(angle) * planet.orbitRadius * TILT;
      const depth = (Math.sin(angle) + 1) / 2;
      const depthScale = 0.48 + depth * 1.04;
      const opacity = 0.78 + depth * 0.22;
      const zIndex = Math.round(depth * 90);
      setState({ x, y, depthScale, opacity, zIndex });
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [planet.speed, planet.orbitRadius]);

  const finalScale = state.depthScale * (hover ? 1.1 : 1);
  const resolvedZ = isActive || hover ? 300 : state.zIndex;

  return (
    <>
      <OrbitRing orbitRadius={planet.orbitRadius} highlight={hover || isActive} />
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => onClick(planet)}
        style={{
          position: "absolute",
          left: `calc(50% + ${state.x}px)`,
          top: `calc(50% + ${state.y}px)`,
          transform: `translate(-50%, -50%) scale(${finalScale})`,
          width: planet.size,
          height: planet.size,
          borderRadius: "50%",
          // Refined sphere — subtle, not garish
          background: `radial-gradient(circle at 38% 32%, ${planet.color}f8, ${planet.color}90, ${planet.color}28)`,
          border: `1px solid ${planet.color}50`,
          boxShadow: hover || isActive
            ? `0 0 18px ${planet.glow}55, 0 0 40px ${planet.glow}22, inset 0 0 12px rgba(255,255,255,0.15)`
            : `0 0 8px ${planet.glow}28, inset 0 0 8px rgba(255,255,255,0.06)`,
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          opacity: state.opacity,
          zIndex: resolvedZ,
          transition: "box-shadow 0.25s ease, border-color 0.25s ease",
        }}
      >
        {/* Surface shading */}
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: "radial-gradient(circle at 65% 68%, rgba(0,0,0,0.25) 0%, transparent 58%)",
          pointerEvents: "none",
        }} />
        {/* App icon */}
        <div style={{ position: "relative", zIndex: 1 }}>
          <AppIcon appId={planet.appId} size={planet.size * 0.44} color="rgba(255,255,255,0.92)" />
        </div>

        {/* Label — always readable, minimal, no pill */}
        <div style={{
          position: "absolute",
          top: "calc(100% + 7px)",
          left: "50%",
          transform: "translateX(-50%)",
          pointerEvents: "none",
          whiteSpace: "nowrap",
          textAlign: "center",
        }}>
          <span style={{
            display: "block",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 10,
            fontWeight: 500,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            color: hover || isActive ? planet.color : "rgba(255,255,255,0.75)",
            transition: "color 0.25s ease",
          }}>
            {planet.name}
          </span>
        </div>
      </div>
    </>
  );
}

// Panel slide-in from left (Apple-style: frosted glass, hairlines, quiet type)
const SB_FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'DM Sans', system-ui, sans-serif";
function SidebarIcon({ appId, color }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {appId==="flashcards"&&<><rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h6"/></>}
      {appId==="notes"&&<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/></>}
      {appId==="tracker"&&<><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}
      {appId==="brainmap"&&<><circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><line x1="9.5" y1="10.5" x2="5.5" y2="7.5"/><line x1="14.5" y1="10.5" x2="18.5" y2="7.5"/><line x1="9.5" y1="13.5" x2="5.5" y2="16.5"/><line x1="14.5" y1="13.5" x2="18.5" y2="16.5"/></>}
      {appId==="simplifier"&&<><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/><line x1="4" y1="18" x2="11" y2="18"/></>}
      {appId==="assistant"&&<><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.5-5.4A8.5 8.5 0 1 1 21 12z"/></>}
      {appId==="studybuddy"&&<><circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/><path d="M15 14.2a4 4 0 0 1 6 3.5V20"/></>}
      {appId==="journal"&&<><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></>}
      {appId==="settings"&&<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>}
      {appId==="coursehub"&&<><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>}
    </svg>
  );
}
function SidebarRow({ children, onClick, active, ariaLabel }) {
  return (
    <button onClick={onClick} aria-label={ariaLabel}
      style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "0 10px", height: 38, background: active ? "rgba(255,255,255,0.10)" : "transparent", border: "none", borderRadius: 9, cursor: "pointer", textAlign: "left", transition: "background 0.18s ease", fontFamily: SB_FONT }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}>
      {children}
    </button>
  );
}
function Sidebar({ isOpen, onClose, planets, onSelect, activePlanet, user, openAuth, onLogout, recentApps = [], onLaunch }) {
  const installApp = useInstallApp();
  const aiUsage = useAiUsage(isOpen && !!user);
  const label = { fontSize: 12, fontWeight: 600, color: "rgba(235,235,245,0.42)", padding: "0 10px 6px", fontFamily: SB_FONT, textAlign: "left", letterSpacing: 0 };
  return (
    <>
      <div onClick={onClose} aria-hidden="true" style={{
        position: "fixed", inset: 0, zIndex: 98,
        background: "rgba(0,0,0,0.35)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
        opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? "auto" : "none",
        transition: "opacity 0.35s ease",
      }} />
      <nav aria-label="Apps" style={{
        position: "fixed", left: 0, top: 0, bottom: 0, width: 288, maxWidth: "86vw",
        background: "rgba(28,28,32,0.72)",
        backdropFilter: "saturate(180%) blur(30px)", WebkitBackdropFilter: "saturate(180%) blur(30px)",
        borderRight: "0.5px solid rgba(255,255,255,0.12)",
        boxShadow: isOpen ? "0 20px 60px rgba(0,0,0,0.45)" : "none",
        transform: isOpen ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.45s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.45s ease",
        zIndex: 99, display: "flex", flexDirection: "column", overflow: "hidden",
        fontFamily: SB_FONT, textAlign: "left", WebkitFontSmoothing: "antialiased",
      }}>
        {/* Header */}
        <div style={{ padding: "18px 16px 10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 17, fontWeight: 600, color: "rgba(255,255,255,0.95)", letterSpacing: -0.2 }}>
            Ace It <span style={{ color: "#F5D96A" }}>Galaxy</span>
          </div>
          <button aria-label="Close menu" onClick={onClose} style={{ background: "rgba(255,255,255,0.08)", border: "none", color: "rgba(255,255,255,0.6)", width: 28, height: 28, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.16)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}>
            <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>
          </button>
        </div>

        {/* Account */}
        <div style={{ padding: "6px 10px 12px" }}>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px", borderRadius: 12, background: "rgba(255,255,255,0.05)" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", flexShrink: 0, background: "linear-gradient(135deg,#9B7FFF,#F5D96A)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 600, color: "rgba(0,0,0,0.75)" }}>{user.avatar}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.95)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                <div style={{ fontSize: 12, color: "rgba(235,235,245,0.5)", marginTop: 2 }}>
                  {aiUsage ? `${aiUsage.period === "month" ? "Plus · AI uses this month" : "AI uses today"}: ${aiUsage.used} of ${aiUsage.limit}` : "Signed in"}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, padding: "0 4px" }}>
              <button onClick={() => { openAuth("login"); onClose(); }} style={{ flex: 1, height: 36, borderRadius: 980, background: "#F5D96A", border: "none", fontSize: 13, fontWeight: 600, color: "#1d1d1f", cursor: "pointer", fontFamily: SB_FONT }}>Log in</button>
              <button onClick={() => { openAuth("signup"); onClose(); }} style={{ flex: 1, height: 36, borderRadius: 980, background: "rgba(255,255,255,0.08)", border: "none", fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.9)", cursor: "pointer", fontFamily: SB_FONT }}>Sign up</button>
            </div>
          )}
        </div>

        <div style={{ height: 0.5, background: "rgba(255,255,255,0.1)", margin: "0 20px" }} />

        {/* Apps list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 10px 8px" }}>
          {[
            { label: "Study Tools", ids: ["flashcards","notes","tracker","brainmap","simplifier","coursehub"].filter(id => !HIDDEN_APPS.includes(id)) },
            { label: "AI & Social", ids: ["assistant","studybuddy"].filter(id => !HIDDEN_APPS.includes(id)) },
            { label: "Personal",    ids: ["journal","settings"].filter(id => !HIDDEN_APPS.includes(id)) },
          ].map(cat => {
            const catPlanets = cat.ids.map(id => planets.find(p => p.appId === id)).filter(Boolean);
            if (!catPlanets.length) return null;
            return (
              <div key={cat.label} style={{ marginBottom: 16 }}>
                <div style={label}>{cat.label}</div>
                {catPlanets.map(p => (
                  <SidebarRow key={p.id} active={activePlanet && activePlanet.appId === p.appId}
                    onClick={() => { onLaunch && onLaunch(p.appId); onClose(); }}>
                    <SidebarIcon appId={p.appId} color={p.color} />
                    <span style={{ fontSize: 14, fontWeight: 400, color: "rgba(255,255,255,0.88)" }}>{p.name}</span>
                  </SidebarRow>
                ))}
              </div>
            );
          })}
        </div>

        {/* Bottom */}
        <div style={{ padding: "8px 10px 14px", borderTop: "0.5px solid rgba(255,255,255,0.1)" }}>
          {installApp.state !== "installed" && (
            <SidebarRow onClick={async () => { if (installApp.state === "ready") { await installApp.install(); } else { onLaunch && onLaunch("settings"); } onClose(); }}>
              <img src="/icons/icon-192.png" alt="" width={18} height={18} style={{ borderRadius: 4 }} />
              <span style={{ fontSize: 14, color: "rgba(255,255,255,0.88)" }}>Get the app</span>
            </SidebarRow>
          )}
          {user && (
            <SidebarRow onClick={onLogout}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(235,235,245,0.55)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span style={{ fontSize: 14, color: "rgba(235,235,245,0.6)" }}>Sign out</span>
            </SidebarRow>
          )}
          <div style={{ fontSize: 11, color: "rgba(235,235,245,0.28)", padding: "8px 10px 0" }}>© 2026 Ace It Galaxy</div>
        </div>
      </nav>
    </>
  );
}

// ─── Shared Nav Dropdown ─────────────────────────────────────────────────────

const NAV_LINKS = {
  Features: [
    { label: "Smart Decks",        desc: "Organize your study material"     },
    { label: "Spaced Repetition",  desc: "Study at the perfect moment"      },
    { label: "Progress Tracking",  desc: "See your mastery grow"            },
    { label: "AI Generation",      desc: "Auto-create cards from any text"  },
    { label: "Offline Mode",       desc: "Study anywhere, anytime"          },
    { label: "Collaboration",      desc: "Study with your group"            },
  ],
  "How It Works": [
    { label: "Create a Deck",     desc: "Build your first flash card set"   },
    { label: "Study & Flip",      desc: "Review at your own pace"           },
    { label: "Track Mastery",     desc: "Watch your progress build"         },
    { label: "Watch a Demo",      desc: "See it in action"                  },
  ],
  Pricing: [
    { label: "Free Tier",         desc: "Get started at no cost"            },
    { label: "Pro — $9/mo",       desc: "Unlimited decks & AI features"     },
    { label: "Team — $6/mo",      desc: "Per seat, for study groups"        },
    { label: "Compare Plans",     desc: "See all features side by side"     },
  ],
};

function NavDropdown({ links, label, color = "#C8B8FF", glow = "#9B7FFF" }) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  const show = () => { clearTimeout(timerRef.current); setOpen(true); };
  const hide = () => { timerRef.current = setTimeout(() => setOpen(false), 120); };

  return (
    <div style={{ position: "relative" }} onMouseEnter={show} onMouseLeave={hide}>
      {/* Trigger */}
      <div style={{
        display: "flex", alignItems: "center", gap: 5,
        fontSize: 12, fontWeight: 500, cursor: "pointer",
        color: open ? "#fff" : "rgba(255,255,255,0.38)",
        letterSpacing: 0.5, transition: "color 0.18s",
        userSelect: "none",
      }}>
        {label}
        <span style={{
          fontSize: 8, display: "inline-block",
          transform: open ? "rotate(180deg)" : "rotate(0deg)",
          transition: "transform 0.22s ease",
          color: open ? color : "rgba(255,255,255,0.3)",
        }}>▾</span>
      </div>

      {/* Panel */}
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 14px)", left: "50%",
          transform: "translateX(-50%)",
          background: "rgba(8,6,20,0.97)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderTop: `2px solid ${color}`,
          borderRadius: 8,
          minWidth: 240,
          padding: "8px 6px",
          backdropFilter: "blur(20px)",
          boxShadow: `0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.3), 0 0 40px ${glow}18`,
          zIndex: 200,
          animation: "ddFadeIn 0.18s ease both",
        }}>
          {/* Arrow notch */}
          <div style={{
            position: "absolute", top: -6, left: "50%", transform: "translateX(-50%)",
            width: 10, height: 10, background: color,
            clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)",
          }} />

          {links.map(({ label: lbl, desc }, i) => (
            <div key={lbl} style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "10px 12px", borderRadius: 6, cursor: "pointer",
              transition: "background 0.15s",
            }}
              onMouseEnter={e => e.currentTarget.style.background = `${color}12`}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <div style={{
                width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                background: color, opacity: 0.5,
              }} />
              <div>
                <div style={{
                  fontFamily: "'Montserrat', sans-serif", fontSize: 12, fontWeight: 600,
                  color: "rgba(255,255,255,0.82)", letterSpacing: 0.2,
                }}>{lbl}</div>
                <div style={{
                  fontFamily: "'DM Sans', sans-serif", fontSize: 10, fontWeight: 300,
                  color: "rgba(255,255,255,0.28)", marginTop: 1,
                }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


// ── Floating AI Assistant Widget ──────────────────────────────────────────────
function FloatingAssistant({ avatar, visible, user, onOpen, aiContext }) {
  const [expanded, setExpanded]  = useState(false);
  const [pos, setPos] = useState(() => ({
    // Phones: a smaller button tucked into the bottom corner so it doesn't cover buttons
    x: (typeof window !== "undefined" ? window.innerWidth : 400) - (typeof window !== "undefined" && window.innerWidth < 640 ? 56 : 80),
    y: (typeof window !== "undefined" ? window.innerHeight : 700) - (typeof window !== "undefined" && window.innerWidth < 640 ? 64 : 80),
  }));
  const [dragging, setDragging]  = useState(false);
  const [messages, setMessages]  = useState([]);
  const [input, setInput]        = useState("");
  const [loading, setLoading]    = useState(false);
  const dragRef  = useRef(null);
  const endRef   = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const onMouseDown = (e) => {
    e.preventDefault();
    const startX = e.clientX - pos.x;
    const startY = e.clientY - pos.y;
    setDragging(true);
    const move = (mv) => {
      setPos({ x: Math.max(0, Math.min(window.innerWidth-64, mv.clientX - startX)), y: Math.max(0, Math.min(window.innerHeight-64, mv.clientY - startY)) });
    };
    const up = () => { setDragging(false); window.removeEventListener("mousemove",move); window.removeEventListener("mouseup",up); };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup",  up);
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    const userMsg = { role:"user", content:msg };
    const history = [...messages, userMsg];
    setMessages(history);
    setLoading(true);
    try {
      const aceContext = (aiContext || `The student's name is ${user?.name||"there"}.` + aceMemoryContext());
      const res  = await aiFetch("/api/ace", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ mode:"mini", context: aceContext, messages: history.map(m=>({role:m.role,content:m.content})) }) });
      const data = await res.json();
      const replyText = data.content?.find(b=>b.type==="text")?.text;
      setMessages(h => [...h, { role:"assistant", content: replyText || data.error?.message || "Sorry, try again." }]);
      if (replyText) aceRemember([...history, { role:"assistant", content: replyText }]);
    } catch { setMessages(h => [...h, { role:"assistant", content:"Connection error. Please try again." }]); }
    finally { setLoading(false); }
  };

  if (!visible) return null;

  const btnSize = typeof window !== "undefined" && window.innerWidth < 640 ? 44 : 56;

  return (
    <div style={{ position:"fixed", zIndex:9999, left:pos.x, top:pos.y, userSelect:"none" }}>
      <style>{`@keyframes fa-pop{from{opacity:0;transform:scale(0.85)}to{opacity:1;transform:scale(1)}} @keyframes fa-bounce2{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-5px)}}`}</style>

      {/* Expanded panel */}
      {expanded && (
        <div style={{ position:"absolute", bottom: btnSize + 10, right: 0, width:"min(320px, calc(100vw - 24px))", background:"#fff", borderRadius:18, boxShadow:"0 16px 60px rgba(10,22,40,0.22), 0 0 0 1px rgba(72,152,232,0.12)", overflow:"hidden", animation:"fa-pop 0.22s ease both", display:"flex", flexDirection:"column" }}>
          {/* Panel header */}
          <div style={{ background:`linear-gradient(135deg, ${PA_DARK}, #1A3A6A)`, padding:"14px 16px", display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:34, height:34, borderRadius:"50%", background:"rgba(255,255,255,0.1)", display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden" }}>
              <AceHead size={34}/>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:800, color:"#fff", fontFamily:"'Playfair Display', serif" }}>Ace</div>
              <div style={{ fontSize:10, color:`${PA_COLOR}cc`, fontWeight:600 }}>● Online</div>
            </div>
            {onOpen && <button onClick={() => onOpen()} style={{ background:"rgba(255,255,255,0.1)", border:"none", borderRadius:7, padding:"5px 10px", fontSize:11, color:"rgba(255,255,255,0.7)", cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>Open Full ↗</button>}
            <button aria-label="Close" onClick={() => setExpanded(false)} style={{ background:"none", border:"none", fontSize:16, color:"rgba(255,255,255,0.4)", cursor:"pointer", lineHeight:1 }}>✕</button>
          </div>

          {/* Messages */}
          <div style={{ height:260, overflowY:"auto", padding:"12px 14px", display:"flex", flexDirection:"column", gap:10, background:"#F9FCFF" }}>
            {messages.length === 0 && (
              <div style={{ textAlign:"center", paddingTop:20 }}>
                <img src="/mascots/ace-owl.webp" alt="Ace the owl" width={64} height={94} style={{ display:"block", margin:"0 auto 8px" }} />
                <div style={{ fontSize:13, fontWeight:700, color:"#0A1628", marginBottom:4 }}>Hi {user?.name?.split(" ")[0] || "there"}!</div>
                <div style={{ fontSize:11, color:"#6A7888", lineHeight:1.6 }}>I'm Ace, your study owl. I can explain things, quiz you, or help you plan. What are we tackling today?</div>
                <div style={{ display:"flex", flexDirection:"column", gap:6, marginTop:14 }}>
                  {["Quiz me on my flashcards","Explain a concept","Help me focus","Build a study plan"].map(s => (
                    <button key={s} onClick={() => sendMessage(s)} style={{ padding:"7px 10px", borderRadius:8, border:`1px solid #D8ECFF`, background:"#fff", fontSize:11, color:PA_GLOW, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m,i) => (
              <div key={i} style={{ display:"flex", gap:8, alignItems:"flex-start", flexDirection: m.role==="user"?"row-reverse":"row" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", flexShrink:0, overflow:"hidden", background: m.role==="user" ? `linear-gradient(135deg,${PA_DARK},${PA_GLOW})` : `linear-gradient(135deg,${PA_GLOW},${PA_COLOR})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {m.role==="user" ? <span style={{fontSize:11,color:"#fff",fontWeight:800}}>{user?.avatar||"U"}</span> : <AceHead size={26}/>}
                </div>
                <div style={{ maxWidth:"78%", padding:"8px 11px", borderRadius: m.role==="user"?"12px 12px 3px 12px":"12px 12px 12px 3px", background: m.role==="user"?`linear-gradient(135deg,${PA_GLOW},#3A80D8)`:"#fff", border: m.role==="user"?"none":"1px solid #E4EEF8", fontSize:12, lineHeight:1.65, color: m.role==="user"?"#fff":"#1A1814" }}>
                  {m.role==="user" ? m.content : <Markdown text={m.content} accent={PA_GLOW} size={13} lineHeight={1.6} />}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", background:`linear-gradient(135deg,${PA_GLOW},${PA_COLOR})`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <AceHead size={26}/>
                </div>
                <div style={{ padding:"10px 14px", borderRadius:"12px 12px 12px 3px", background:"#fff", border:"1px solid #E4EEF8", display:"flex", gap:5 }}>
                  {[0,0.2,0.4].map((d,i) => <div key={i} style={{ width:7, height:7, borderRadius:"50%", background:PA_COLOR, animation:`fa-bounce2 1.2s ${d}s infinite` }} />)}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div style={{ padding:"10px 12px", borderTop:"1px solid #E4EEF8", background:"#fff", display:"flex", gap:8 }}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")sendMessage();}} placeholder="Ask me anything…"
              style={{ flex:1, padding:"9px 12px", border:`1.5px solid ${input?PA_GLOW:"#D8ECFF"}`, borderRadius:10, fontSize:12, outline:"none", fontFamily:"'DM Sans',sans-serif", color:"#1A1814", background:"#F9FCFF", transition:"border-color 0.15s" }}
              onFocus={e=>e.target.style.borderColor=PA_GLOW} onBlur={e=>{if(!input)e.target.style.borderColor="#D8ECFF";}} />
            <button onClick={() => sendMessage()} disabled={!input.trim()||loading} style={{ width:36, height:36, borderRadius:9, border:"none", background:input.trim()&&!loading?`linear-gradient(135deg,${PA_GLOW},${PA_COLOR})`:"#E4EEF8", cursor:input.trim()&&!loading?"pointer":"default", fontSize:14, color:input.trim()&&!loading?"#fff":"#A8B4C0", flexShrink:0 }}>↑</button>
          </div>
        </div>
      )}

      {/* Floating button */}
      <div
        onMouseDown={onMouseDown}
        onClick={() => { if (!dragging) setExpanded(e => !e); }}
        style={{ width:btnSize, height:btnSize, borderRadius:"50%", cursor:"grab", display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", boxShadow:`0 6px 28px ${PA_GLOW}55, 0 2px 8px rgba(0,0,0,0.2)`, background:"#fff", border:`3px solid ${expanded?PA_COLOR:"rgba(255,255,255,0.3)"}`, transition:"border-color 0.2s, box-shadow 0.2s", position:"relative" }}
        title="Ask Ace"
      >
        <AceHead size={btnSize - 6} />
        {/* Pulse ring when closed */}
        {!expanded && <div style={{ position:"absolute", inset:-4, borderRadius:"50%", border:`2px solid ${PA_GLOW}`, animation:"fa-bounce2 2s infinite", opacity:0.4, pointerEvents:"none" }} />}
      </div>
    </div>
  );
}

// ─── Auth Modal ──────────────────────────────────────────────────────────────
// Turn a Firebase user from Google/Apple sign-in into our user object, creating the profile doc if new.
async function socialUserData(u) {
  const fallback = (u.email || "").split("@")[0];
  const nameFromProvider = u.displayName || (fallback.includes("privaterelay") ? "" : fallback);
  let name = nameFromProvider || "Student";
  let ageConfirmed = true; // if Firestore can't be read, don't block sign-in
  try {
    const snap = await getDoc(doc(db, "users", u.uid));
    if (snap.exists() && snap.data().name) { name = snap.data().name; ageConfirmed = snap.data().ageConfirmed === true; }
    else { await setDoc(doc(db, "users", u.uid), { name, email: u.email || null, createdAt: serverTimestamp(), plan: "free" }, { merge: true }); ageConfirmed = false; }
  } catch {}
  return { uid: u.uid, name, email: u.email || "", avatar: name[0].toUpperCase(), ageConfirmed };
}

function socialErrorMessage(err, providerName) {
  switch (err?.code) {
    case "auth/account-exists-with-different-credential":
      return "You already have an account with this email using a different sign-in method. Sign in that way first.";
    case "auth/unauthorized-domain":
      return `${providerName} sign-in isn't allowed on this web address yet.`;
    case "auth/operation-not-allowed":
      return `${providerName} sign-in isn't turned on yet.`;
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return `${providerName} sign-in failed. Please try again.`;
  }
}

// ── Age check: shown once to any signed-in account that hasn't confirmed 13+ ─────
function AgeGate({ uid, onConfirmed, onUnderage }) {
  const [busy, setBusy] = useState(false);
  const yes = async () => {
    setBusy(true);
    try { await setDoc(doc(db, "users", uid), { ageConfirmed: true }, { merge: true }); } catch {}
    onConfirmed();
  };
  const no = async () => {
    setBusy(true);
    let deleted = false;
    try {
      const token = await auth.currentUser?.getIdToken(true);
      const res = token ? await fetch("/api/delete-account", { method: "POST", headers: { Authorization: `Bearer ${token}` } }) : null;
      deleted = !!res?.ok;
    } catch {}
    onUnderage(deleted);
  };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 100002, background: "rgba(6,4,14,0.75)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "'DM Sans',sans-serif" }}>
      <div role="dialog" aria-modal="true" style={{ background: "#fff", borderRadius: 16, padding: "28px 26px", maxWidth: 380, width: "100%", textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
        <img src="/mascots/ace-owl.webp" alt="" width={80} height={117} style={{ width: 80, height: "auto", margin: "0 auto 14px", display: "block" }} />
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 23, fontWeight: 900, color: "#1A1814", marginBottom: 10 }}>One quick question</h3>
        <p style={{ fontSize: 14, color: "#5A5752", lineHeight: 1.6, marginBottom: 22 }}>Ace It Galaxy is for students 13 and older. Are you 13 or older?</p>
        <button onClick={yes} disabled={busy} style={{ width: "100%", padding: "13px 0", borderRadius: 8, border: "none", background: "#1A1814", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", marginBottom: 10 }}>Yes, I'm 13 or older</button>
        <button onClick={no} disabled={busy} style={{ width: "100%", padding: "12px 0", borderRadius: 8, border: "1.5px solid #E8E5E0", background: "#fff", color: "#3A3830", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>No, I'm under 13</button>
      </div>
    </div>
  );
}

function AuthModal({ onClose, onAuth, initialMode = "login" }) {
  const [mode, setMode]         = useState(initialMode);
  const [step, setStep]         = useState("form");
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [errors, setErrors]     = useState({});
  const [loading, setLoading]   = useState(false);
  const [resetSent, setResetSent] = useState(false);
  // Google/Apple sign-in for an email that already has a password account: ask for the password once, then connect them
  const [linkPending, setLinkPending] = useState(null); // { email, credential, providerName }
  const [linkPass, setLinkPass] = useState("");
  const [isTeen, setIsTeen] = useState(false);           // "I'm 13 or older" box on sign-up

  const switchMode = (m) => { setMode(m); setErrors({}); setPassword(""); setConfirm(""); setResetSent(false); setLinkPending(null); };

  const handleLinkSubmit = async () => {
    if (!linkPass) { setErrors({ general: "Enter your Ace It Galaxy password." }); return; }
    setLoading(true); setErrors({});
    try {
      const cred = await signInWithEmailAndPassword(auth, linkPending.email, linkPass);
      try { await linkWithCredential(cred.user, linkPending.credential); } catch (e) { if (e?.code !== "auth/provider-already-linked") throw e; }
      const userData = await socialUserData(cred.user);
      setStep("success");
      setTimeout(() => onAuth(userData), 900);
    } catch (err) {
      const msg = (err?.code === "auth/wrong-password" || err?.code === "auth/invalid-credential") ? "That password isn't right. Try again, or use “Forgot password?”."
                : err?.code === "auth/too-many-requests" ? "Too many attempts. Wait a minute and try again."
                : "Couldn't connect your accounts. Please try again.";
      setErrors({ general: msg });
      setLoading(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const passStrength = (p) => {
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8)           s++;
    if (/[A-Z]/.test(p))         s++;
    if (/[0-9]/.test(p))         s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };
  const strength      = passStrength(password);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = ["", "#E85D3F", "#F5C842", "#4F6EF7", "#2BAE7E"][strength];

  const validate = () => {
    const e = {};
    if (mode === "signup" && !name.trim())         e.name     = "Name is required";
    if (!email.trim())                             e.email    = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email))        e.email    = "Enter a valid email";
    if (!password)                                 e.password = "Password is required";
    else if (password.length < 8)                 e.password = "At least 8 characters";
    if (mode === "signup" && password !== confirm) e.confirm  = "Passwords don't match";
    if (mode === "signup" && !isTeen)              e.age      = "You must be 13 or older to create an account";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true); setErrors({});
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, "users", cred.user.uid), { name, email, createdAt: serverTimestamp(), plan: "free", ageConfirmed: true });
        sendEmailVerification(cred.user).catch(() => {}); // verified emails can't be taken over by a Google sign-in
        setStep("success");
        setTimeout(() => onAuth({ uid: cred.user.uid, name, email, avatar: name[0].toUpperCase() }), 1400);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const snap = await getDoc(doc(db, "users", cred.user.uid));
        const displayName = snap.exists() ? snap.data().name : cred.user.displayName || email.split("@")[0];
        setStep("success");
        setTimeout(() => onAuth({ uid: cred.user.uid, name: displayName, email, avatar: displayName[0].toUpperCase() }), 1400);
      }
    } catch (err) {
      const msg = err.code === "auth/email-already-in-use" ? "An account with this email already exists."
                : err.code === "auth/user-not-found"       ? "No account found with this email."
                : err.code === "auth/wrong-password"       ? "Incorrect password. Try again."
                : err.code === "auth/invalid-credential"   ? "Incorrect email or password."
                : err.code === "auth/too-many-requests"    ? "Too many attempts. Try again later."
                : "Something went wrong. Please try again.";
      setErrors({ general: msg });
      setLoading(false);
    }
  };

  // Popup sign-in works in Safari and Chrome even when they block third-party storage
  // (redirect sign-in often silently fails there). Falls back to redirect if the popup is blocked.
  const handleSocial = async (provider, providerName) => {
    setLoading(true); setErrors({});
    try {
      const result = await signInWithPopup(auth, provider);
      const userData = await socialUserData(result.user);
      setStep("success");
      setTimeout(() => onAuth(userData), 900);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user" || err?.code === "auth/cancelled-popup-request" || err?.code === "auth/user-cancelled") {
        setLoading(false); return;
      }
      if (err?.code === "auth/account-exists-with-different-credential") {
        const credential = providerName === "Google" ? GoogleAuthProvider.credentialFromError(err) : OAuthProvider.credentialFromError(err);
        const pendingEmail = err?.customData?.email;
        if (credential && pendingEmail) {
          setLinkPending({ email: pendingEmail, credential, providerName });
          setEmail(pendingEmail); setLinkPass(""); setMode("login"); setLoading(false);
          return;
        }
      }
      if (err?.code === "auth/popup-blocked") {
        try { await signInWithRedirect(auth, provider); return; } catch (e2) { err = e2; }
      }
      console.warn("[auth]", providerName, err?.code);
      setErrors({ general: socialErrorMessage(err, providerName) });
      setLoading(false);
    }
  };
  const handleGoogle = () => handleSocial(googleProvider, "Google");
  const handleApple  = () => handleSocial(appleProvider, "Apple");

  const handleForgotPassword = async () => {
    if (!email.trim()) { setErrors({ email: "Enter your email above first" }); return; }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch {
      setErrors({ general: "Could not send reset email. Check your email address." });
    } finally { setLoading(false); }
  };

  const inputStyle = (field) => ({
    width: "100%", padding: "12px 14px",
    border: `1.5px solid ${errors[field] ? "#E85D3F" : "#E8E5E0"}`,
    borderRadius: 8, fontSize: 14, color: "#1A1814", outline: "none",
    fontFamily: "'DM Sans', sans-serif", background: "#FAFAF8", transition: "border-color 0.18s",
  });

  return (
    <div role="dialog" aria-modal="true" aria-label={mode === "login" ? "Sign in" : "Create account"} style={{ position: "fixed", inset: 0, zIndex: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,8,24,0.75)", backdropFilter: "blur(8px)", zIndex: 0 }} />
      <div style={{ position: "relative", zIndex: 1, width: "min(90vw,860px)", maxHeight: "95vh", display: "flex", flexDirection: "row", borderRadius: 20, overflow: "auto", boxShadow: "0 40px 120px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)", animation: "modalIn 0.32s cubic-bezier(0.16,1,0.3,1) forwards" }}>
        <style>{`@media(max-width:640px){.auth-left-panel{display:none!important}.auth-right-panel{border-radius:20px!important;width:100%!important}}`}</style>
        {/* LEFT */}
        <div style={{ width: 340, flexShrink: 0, background: "linear-gradient(160deg, #0D0B20 0%, #060412 100%)", padding: "52px 44px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", overflow: "hidden", minWidth: 0 }} className="auth-left-panel">
          <div style={{ position: "absolute", top: -80, left: -80, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(155,127,255,0.12) 0%, transparent 70%)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -60, right: -60, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(245,200,66,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 48 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "#F5C842", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 900, color: "#1A1814" }}>A</span>
              </div>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 800, color: "#F7F6F2", letterSpacing: 1 }}>ACE IT</span>
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 30, fontWeight: 900, color: "#F7F6F2", lineHeight: 1.2, marginBottom: 16 }}>
              {mode === "login" ? "Welcome back." : "Start your journey."}
            </h2>
            <p style={{ fontSize: 14, color: "rgba(247,246,242,0.45)", lineHeight: 1.7, fontWeight: 300 }}>
              {mode === "login" ? "Sign in to access your Galaxy, flashcard decks, and study tools." : "Create a free account and start mastering your subjects today."}
            </p>
          </div>
          <div style={{ marginBottom: 32 }}>
            <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderTop: "2px solid #C8B8FF", borderRadius: 12, padding: "18px 20px", marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: "rgba(200,184,255,0.7)", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>Ace It Flash Cards</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 800, color: "#F7F6F2", marginBottom: 6 }}>Ace It Flash Cards</div>
              <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}><div style={{ height: "100%", width: "65%", background: "#C8B8FF", borderRadius: 2 }} /></div>
            </div>
          </div>
          <div style={{ fontSize: 11, color: "rgba(247,246,242,0.2)", letterSpacing: 1 }}>© 2026 Ace It</div>
        </div>

        {/* RIGHT */}
        <div className="auth-right-panel" style={{ flex: 1, background: "#fff", padding: "40px 44px", display: "flex", flexDirection: "column", position: "relative", overflowY: "auto", maxHeight: "90vh" }}>
          <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 18, right: 18, background: "#F7F6F2", border: "none", borderRadius: 6, width: 30, height: 30, cursor: "pointer", fontSize: 13, color: "#6B675F", display: "flex", alignItems: "center", justifyContent: "center" }}
            onMouseEnter={e => { e.currentTarget.style.background = "#ECEAE4"; }} onMouseLeave={e => { e.currentTarget.style.background = "#F7F6F2"; }}>✕</button>

          {step !== "success" && linkPending ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 900, color: "#1A1814", marginBottom: 10 }}>Connect {linkPending.providerName}</h3>
              <p style={{ fontSize: 14, color: "#5A5752", lineHeight: 1.6, marginBottom: 20 }}>
                <strong>{linkPending.email}</strong> already has an Ace It Galaxy account. Enter its password once to connect {linkPending.providerName}. After that, you can sign in either way.
              </p>
              {errors.general && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#E85D3F", fontWeight: 500 }}>{errors.general}</div>}
              {resetSent && <div style={{ background: "#F0FFF4", border: "1px solid #86EFAC", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#166534", fontWeight: 500 }}>✓ Password reset email sent — check your inbox.</div>}
              <label style={{ fontSize: 12, fontWeight: 700, color: "#3A3830", marginBottom: 6 }}>Password</label>
              <input type="password" value={linkPass} autoFocus onChange={e => setLinkPass(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleLinkSubmit(); }}
                placeholder="Your Ace It Galaxy password" style={{ padding: "12px 14px", borderRadius: 8, border: "1.5px solid #E8E5E0", background: "#F7F6F2", fontSize: 14, marginBottom: 10, outline: "none" }} />
              <button onClick={handleForgotPassword} disabled={loading} style={{ alignSelf: "flex-end", background: "none", border: "none", color: "#4F6EF7", fontSize: 12, fontWeight: 600, cursor: "pointer", marginBottom: 18 }}>Forgot password?</button>
              <button onClick={handleLinkSubmit} disabled={loading} style={{ padding: "13px 0", borderRadius: 8, border: "none", background: "#1A1814", color: "#fff", fontSize: 14, fontWeight: 700, cursor: loading ? "default" : "pointer", opacity: loading ? 0.7 : 1 }}>
                {loading ? "Connecting…" : `Connect ${linkPending.providerName} & sign in`}
              </button>
              <button onClick={() => { setLinkPending(null); setErrors({}); }} disabled={loading} style={{ marginTop: 10, background: "none", border: "none", color: "#6B675F", fontSize: 13, cursor: "pointer" }}>Cancel</button>
            </div>
          ) : step === "success" ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#2BAE7E", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, marginBottom: 24, boxShadow: "0 0 0 8px #2BAE7E18" }}>✓</div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 900, color: "#1A1814", marginBottom: 10 }}>{mode === "login" ? "Welcome back!" : "Account created!"}</h3>
              <p style={{ fontSize: 14, color: "#6B675F" }}>Taking you in…</p>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", background: "#F7F6F2", borderRadius: 10, padding: 4, marginBottom: 32, gap: 4 }}>
                {[["login", "Sign In"], ["signup", "Create Account"]].map(([m, label]) => (
                  <button key={m} onClick={() => switchMode(m)} style={{ flex: 1, padding: "9px 0", borderRadius: 7, border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "all 0.2s", background: mode === m ? "#fff" : "transparent", color: mode === m ? "#1A1814" : "#8C8880", boxShadow: mode === m ? "0 1px 6px rgba(0,0,0,0.08)" : "none" }}>{label}</button>
                ))}
              </div>

              {errors.general && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#E85D3F", fontWeight: 500 }}>{errors.general}</div>}
              {resetSent && <div style={{ background: "#F0FFF4", border: "1px solid #86EFAC", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#166534", fontWeight: 500 }}>✓ Password reset email sent — check your inbox.</div>}

              <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
                <button onClick={handleGoogle} disabled={loading} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px 0", borderRadius: 8, border: "1.5px solid #E8E5E0", background: "#fff", color: "#3A3830", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#F7F6F2"} onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                  <span style={{ fontSize: 15, fontWeight: 900 }}>G</span> Continue with Google
                </button>
                <button onClick={APPLE_SIGNIN_ENABLED ? handleApple : undefined} disabled={loading || !APPLE_SIGNIN_ENABLED} title={APPLE_SIGNIN_ENABLED ? "" : "Coming soon"} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px 0", borderRadius: 8, border: "1.5px solid #1A1814", background: "#1A1814", color: "#F7F6F2", fontSize: 12, fontWeight: 600, cursor: APPLE_SIGNIN_ENABLED ? "pointer" : "not-allowed", opacity: APPLE_SIGNIN_ENABLED ? 1 : 0.5, fontFamily: "'DM Sans', sans-serif" }}>
                  {APPLE_SIGNIN_ENABLED ? "Continue with Apple" : "Apple (coming soon)"}
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
                <div style={{ flex: 1, height: 1, background: "#ECEAE4" }} />
                <span style={{ fontSize: 11, color: "#7A766E", fontWeight: 500 }}>or continue with email</span>
                <div style={{ flex: 1, height: 1, background: "#ECEAE4" }} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 20 }}>
                {mode === "signup" && (
                  <div>
                    <label htmlFor="auth-name" style={{ fontSize: 12, fontWeight: 700, color: "#5A5752", display: "block", marginBottom: 6, textAlign: "left" }}>Full Name</label>
                    <input id="auth-name" autoComplete="name" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Larry Johnson" style={inputStyle("name")}
                      onFocus={e => e.target.style.borderColor = "#4F6EF7"} onBlur={e => e.target.style.borderColor = errors.name ? "#E85D3F" : "#E8E5E0"} />
                    {errors.name && <div style={{ fontSize: 11, color: "#E85D3F", marginTop: 4 }}>{errors.name}</div>}
                  </div>
                )}
                <div>
                  <label htmlFor="auth-email" style={{ fontSize: 12, fontWeight: 700, color: "#5A5752", display: "block", marginBottom: 6, textAlign: "left" }}>Email Address</label>
                  <input id="auth-email" autoComplete="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" style={inputStyle("email")}
                    onFocus={e => e.target.style.borderColor = "#4F6EF7"} onBlur={e => e.target.style.borderColor = errors.email ? "#E85D3F" : "#E8E5E0"} />
                  {errors.email && <div style={{ fontSize: 11, color: "#E85D3F", marginTop: 4 }}>{errors.email}</div>}
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <label htmlFor="auth-password" style={{ fontSize: 12, fontWeight: 700, color: "#5A5752" }}>Password</label>
                    {mode === "login" && <span onClick={handleForgotPassword} style={{ fontSize: 11, color: "#4F6EF7", cursor: "pointer", fontWeight: 600 }}>{loading ? "Sending…" : "Forgot password?"}</span>}
                  </div>
                  <div style={{ position: "relative" }}>
                    <input id="auth-password" autoComplete={mode === "signup" ? "new-password" : "current-password"} type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSubmit()} placeholder={mode === "signup" ? "Min. 8 characters" : "Your password"} style={{ ...inputStyle("password"), paddingRight: 42 }}
                      onFocus={e => e.target.style.borderColor = "#4F6EF7"} onBlur={e => e.target.style.borderColor = errors.password ? "#E85D3F" : "#E8E5E0"} />
                    <button onClick={() => setShowPass(s => !s)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#7A766E", padding: 2 }}>{showPass ? <Icon e="🙈" /> : <Icon e="👁" />}</button>
                  </div>
                  {errors.password && <div style={{ fontSize: 11, color: "#E85D3F", marginTop: 4 }}>{errors.password}</div>}
                  {mode === "signup" && password && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: "flex", gap: 3, marginBottom: 4 }}>
                        {[1,2,3,4].map(i => <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= strength ? strengthColor : "#ECEAE4", transition: "background 0.3s" }} />)}
                      </div>
                      <span style={{ fontSize: 10, color: strengthColor, fontWeight: 600 }}>{strengthLabel}</span>
                    </div>
                  )}
                </div>
                {mode === "signup" && (
                  <div>
                    <label htmlFor="auth-confirm" style={{ fontSize: 12, fontWeight: 700, color: "#5A5752", display: "block", marginBottom: 6, textAlign: "left" }}>Confirm Password</label>
                    <div style={{ position: "relative" }}>
                      <input id="auth-confirm" autoComplete="new-password" type={showConf ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat your password" style={{ ...inputStyle("confirm"), paddingRight: 42 }}
                        onFocus={e => e.target.style.borderColor = "#4F6EF7"} onBlur={e => e.target.style.borderColor = errors.confirm ? "#E85D3F" : "#E8E5E0"} />
                      <button onClick={() => setShowConf(s => !s)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#7A766E", padding: 2 }}>{showConf ? <Icon e="🙈" /> : <Icon e="👁" />}</button>
                    </div>
                    {errors.confirm && <div style={{ fontSize: 11, color: "#E85D3F", marginTop: 4 }}>{errors.confirm}</div>}
                  </div>
                )}
              </div>

              <button onClick={handleSubmit} disabled={loading} style={{ width: "100%", padding: "13px 0", borderRadius: 9, border: "none", background: "#1A1814", color: "#F7F6F2", fontSize: 14, fontWeight: 700, cursor: loading ? "default" : "pointer", letterSpacing: 0.5, transition: "all 0.2s", opacity: loading ? 0.7 : 1, marginBottom: 18 }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.opacity = "0.86"; }} onMouseLeave={e => e.currentTarget.style.opacity = loading ? "0.7" : "1"}>
                {loading ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
              </button>
              {mode === "signup" && (
                <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, fontSize: 12, color: errors.age ? "#E85D3F" : "#5A5752", cursor: "pointer" }}>
                  <input type="checkbox" checked={isTeen} onChange={e => { setIsTeen(e.target.checked); setErrors(er => ({ ...er, age: undefined })); }} />
                  I'm 13 or older{errors.age ? " — required to create an account" : ""}
                </label>
              )}

              {mode === "signup" && (
                <p style={{ fontSize: 11, color: "#7A766E", textAlign: "center", lineHeight: 1.6 }}>
                  By creating an account you agree to our <span onClick={()=>{ window.dispatchEvent(new CustomEvent("tpLegal",{detail:"terms"})); }} style={{ color: "#4F6EF7", cursor: "pointer" }}>Terms</span> and <span onClick={()=>{ window.dispatchEvent(new CustomEvent("tpLegal",{detail:"privacy"})); }} style={{ color: "#4F6EF7", cursor: "pointer" }}>Privacy Policy</span>.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Ace It Notes ─────────────────────────────────────────────────────────

const EN_COLOR  = "#D4A830";

const EN_LIGHT  = "#F0D080";

const EN_DARK   = "#8B6914";

const EN_BG     = "#FDFCF7";

const EN_FORMATS = [
  { id:"h1",    label:"H1",    icon:"H₁" },
  { id:"h2",    label:"H2",    icon:"H₂" },
  { id:"bold",  label:"Bold",  icon:"B"  },
  { id:"italic",label:"Italic",icon:"I"  },
  { id:"ul",    label:"List",  icon:"≡"  },
  { id:"ol",    label:"Ordered",icon:"1." },
];

// ─── Landing / Welcome Page ───────────────────────────────────────────────────


// ─── Per-app SEO landing pages (shown to logged-out visitors on app routes) ───
function SeoGlyph({ appId, color, size = 20 }) {
  const P = {
    flashcards: <><rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h6"/></>,
    notes: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></>,
    brainmap: <><circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><line x1="9.5" y1="10.5" x2="5.5" y2="7.5"/><line x1="14.5" y1="10.5" x2="18.5" y2="7.5"/><line x1="9.5" y1="13.5" x2="5.5" y2="16.5"/><line x1="14.5" y1="13.5" x2="18.5" y2="16.5"/></>,
    simplifier: <><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/><line x1="4" y1="18" x2="10" y2="18"/></>,
    tracker: <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>,
    assistant: <><path d="M12 2a8 8 0 0 1 8 8c0 3-1.6 5.6-4 7.1V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.9A8 8 0 0 1 12 2z"/><line x1="9" y1="21" x2="15" y2="21"/></>,
    studybuddy: <><circle cx="9" cy="7" r="3"/><circle cx="15" cy="7" r="3"/><path d="M3 21v-2a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2"/></>,
    coursehub: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>,
    journal: <><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></>,
  };
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{P[appId]}</svg>);
}

function AppSEOLanding({ appId, onEnter, openAuth, onLegal, onHome }) {
  const c = SEO_CONTENT[appId];
  useEffect(() => { try { window.scrollTo(0, 0); } catch {} }, [appId]);
  // FAQ structured data for this page is written into the HTML at build time (scripts/seo-prerender.js).
  if (!c) return null;
  const accent = c.color;
  const others = SEO_APP_ORDER.filter(id => id !== appId);
  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#06040E", color: "#F7F6F2", minHeight: "100vh", overflowX: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;0,900;1,800&family=DM+Sans:wght@300;400;500;600;700&family=Montserrat:wght@700;800;900&display=swap" rel="stylesheet" />
      <style>{`
        .seo-fade { animation: fade-up 0.7s ease both; }
        @keyframes fade-up { from { opacity:0; transform:translateY(20px);} to {opacity:1; transform:translateY(0);} }
        .seo-btn { transition: transform 0.2s, box-shadow 0.2s; }
        .seo-btn:hover { transform: translateY(-2px); }
        .seo-card { transition: transform 0.2s, border-color 0.2s; }
        .seo-card:hover { transform: translateY(-4px); }
        .seo-tool:hover { border-color: rgba(255,255,255,0.25) !important; }
        @media (max-width: 720px) {
          .seo-hero-title { font-size: 40px !important; }
          .seo-section { padding: 56px 22px !important; }
          .seo-grid { grid-template-columns: 1fr !important; }
          .seo-intro-grid { grid-template-columns: 1fr !important; gap: 28px !important; }
          .seo-cta-row { flex-direction: column !important; }
          .seo-cta-row a, .seo-cta-row button { width: 100% !important; }
        }
      `}</style>

      {/* NAV */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 500, height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", background: "rgba(6,4,14,0.9)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <a href="/" onClick={(e) => { e.preventDefault(); onHome?.(); }} style={{ fontFamily: "'Montserrat',sans-serif", fontSize: 16, fontWeight: 900, color: "#F5D96A", letterSpacing: 2, textDecoration: "none" }}>ACE IT</a>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => openAuth("login")} style={{ background: "none", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "rgba(255,255,255,0.7)" }}>Log in</button>
          <button onClick={() => openAuth("signup")} className="seo-btn" style={{ background: "linear-gradient(135deg,#F5C842,#E8A82A)", border: "none", borderRadius: 8, padding: "8px 20px", fontSize: 13, fontWeight: 800, cursor: "pointer", color: "#1A1814", boxShadow: "0 4px 20px rgba(245,200,66,0.3)" }}>Get started free</button>
        </div>
      </nav>

      {/* HERO */}
      <section className="seo-section" style={{ minHeight: "88vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "120px 40px 72px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 640, height: 640, borderRadius: "50%", background: `radial-gradient(circle, ${accent}14 0%, transparent 70%)`, top: "-8%", left: "50%", transform: "translateX(-50%)", pointerEvents: "none" }} />
        <a href="/" onClick={(e) => { e.preventDefault(); onHome?.(); }} className="seo-fade" style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", textDecoration: "none", marginBottom: 22, display: "inline-block" }}>← All 10 study tools</a>
        <div className="seo-fade" style={{ display: "inline-flex", alignItems: "center", gap: 9, background: `${accent}14`, border: `1px solid ${accent}33`, borderRadius: 20, padding: "6px 16px", marginBottom: 26 }}>
          <SeoGlyph appId={appId} color={accent} size={15} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: accent }}>{c.kicker}</span>
        </div>
        <h1 className="seo-fade seo-hero-title" style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(38px,6vw,72px)", fontWeight: 900, lineHeight: 1.06, letterSpacing: -1.5, marginBottom: 22, maxWidth: 860, color: "#F7F6F2" }}>{c.h1}</h1>
        <p className="seo-fade" style={{ fontSize: "clamp(16px,2vw,19px)", fontWeight: 300, color: "rgba(247,246,242,0.62)", lineHeight: 1.75, maxWidth: 620, marginBottom: 42 }}>{c.tagline}</p>
        <div className="seo-fade seo-cta-row" style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={() => openAuth("signup")} className="seo-btn" style={{ background: "linear-gradient(135deg,#F5C842,#E8A82A)", border: "none", borderRadius: 12, padding: "16px 40px", fontSize: 17, fontWeight: 800, cursor: "pointer", color: "#1A1814", boxShadow: "0 8px 36px rgba(245,200,66,0.4)", fontFamily: "'Montserrat',sans-serif" }}>Get started free →</button>
          <button onClick={() => onEnter?.()} className="seo-btn" style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 12, padding: "16px 34px", fontSize: 16, fontWeight: 600, cursor: "pointer", color: "rgba(255,255,255,0.8)" }}>Try {c.name} free</button>
        </div>
        <div className="seo-fade" style={{ marginTop: 40, fontSize: 13, color: "rgba(255,255,255,0.5)", display: "flex", gap: 22, justifyContent: "center", flexWrap: "wrap" }}>
          <span><span style={{ color: "#6ED9B8" }}>✓</span> No credit card</span>
          <span><span style={{ color: "#6ED9B8" }}>✓</span> Free for students</span>
          <span><span style={{ color: "#6ED9B8" }}>✓</span> Part of 10 connected tools</span>
        </div>
      </section>

      {/* WHAT IT IS (longer intro for search engines and curious students) */}
      {c.intro && (
        <section className="seo-section" style={{ padding: "80px 40px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="seo-intro-grid" style={{ textAlign: "left", maxWidth: 1040, margin: "0 auto", display: "grid", gridTemplateColumns: c.uses ? "minmax(0,1.5fr) minmax(0,1fr)" : "1fr", gap: 48, alignItems: "start" }}>
            <div>
              <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(26px,3.5vw,40px)", fontWeight: 900, marginBottom: 22, color: "#F7F6F2" }}>What is {c.name}?</h2>
              {c.intro.map((t, i) => <p key={i} style={{ fontSize: 16, color: "rgba(247,246,242,0.68)", lineHeight: 1.8, margin: "0 0 16px" }}>{t}</p>)}
            </div>
            {c.uses && (
              <div style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${accent}26`, borderRadius: 18, padding: "26px 26px 18px" }}>
                <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: 19, fontWeight: 800, color: "#F7F6F2", margin: "0 0 14px" }}>Great for</h3>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {c.uses.map((t, i) => (
                    <li key={i} style={{ display: "flex", gap: 10, fontSize: 14.5, color: "rgba(247,246,242,0.72)", lineHeight: 1.55, marginBottom: 12 }}>
                      <span style={{ color: accent, fontWeight: 800 }}>✓</span><span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* FEATURES */}
      <section className="seo-section" style={{ padding: "88px 40px", borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.01)" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(26px,3.5vw,40px)", fontWeight: 900, textAlign: "center", marginBottom: 48, color: "#F7F6F2" }}>Why students use {c.name}</h2>
          <div className="seo-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
            {c.features.map((f, i) => (
              <div key={i} className="seo-card" style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${accent}22`, borderTop: `3px solid ${accent}`, borderRadius: 16, padding: "30px 26px" }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: `${accent}18`, border: `1px solid ${accent}30`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                  <SeoGlyph appId={appId} color={accent} size={20} />
                </div>
                <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: 19, fontWeight: 800, color: "#F7F6F2", marginBottom: 10, margin: "0 0 10px" }}>{f.t}</h3>
                <p style={{ fontSize: 14, color: "rgba(247,246,242,0.62)", lineHeight: 1.75, margin: 0 }}>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="seo-section" style={{ padding: "88px 40px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(26px,3.5vw,40px)", fontWeight: 900, textAlign: "center", marginBottom: 48, color: "#F7F6F2" }}>How it works</h2>
          <div className="seo-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
            {c.steps.map((s, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 16, padding: "30px 26px" }}>
                <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 13, fontWeight: 800, color: `${accent}CC`, letterSpacing: 2, marginBottom: 14 }}>STEP 0{i + 1}</div>
                <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: 19, fontWeight: 800, color: "#F7F6F2", lineHeight: 1.3, margin: "0 0 10px" }}>{s.t}</h3>
                <p style={{ fontSize: 14, color: "rgba(247,246,242,0.62)", lineHeight: 1.75, margin: 0 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="seo-section" style={{ padding: "88px 40px", borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.01)" }}>
        <div style={{ maxWidth: 780, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(26px,3.5vw,40px)", fontWeight: 900, textAlign: "center", marginBottom: 44, color: "#F7F6F2" }}>Frequently asked questions</h2>
          {c.faqs.map((f, i) => (
            <div key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "22px 0" }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: "#F7F6F2", margin: "0 0 8px" }}>{f.q}</h3>
              <p style={{ fontSize: 15, color: "rgba(247,246,242,0.62)", lineHeight: 1.7, margin: 0 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CROSS-LINK: the rest of the toolkit */}
      <section className="seo-section" style={{ padding: "88px 40px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ maxWidth: 1040, margin: "0 auto", textAlign: "center" }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(24px,3vw,36px)", fontWeight: 900, marginBottom: 12, color: "#F7F6F2" }}>The rest of your toolkit</h2>
          <p style={{ fontSize: 16, fontWeight: 300, color: "rgba(247,246,242,0.55)", maxWidth: 520, margin: "0 auto 40px", lineHeight: 1.7 }}>{c.name} is one of 10 free tools in Ace It Galaxy — and they all work together.</p>
          <div className="seo-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {others.map(id => {
              const o = SEO_CONTENT[id];
              return (
                <a key={id} href={`/${id}`} className="seo-tool" style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.03)", border: `1px solid ${o.color}22`, borderLeft: `3px solid ${o.color}`, borderRadius: 12, padding: "16px 18px", textDecoration: "none", textAlign: "left" }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: `${o.color}18`, border: `1px solid ${o.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <SeoGlyph appId={id} color={o.color} size={17} />
                  </div>
                  <span style={{ fontFamily: "'Playfair Display',serif", fontSize: 15, fontWeight: 800, color: "#F7F6F2" }}>{o.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="seo-section" style={{ padding: "96px 40px", textAlign: "center", borderTop: "1px solid rgba(255,255,255,0.05)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 560, height: 560, borderRadius: "50%", background: "radial-gradient(circle, rgba(245,200,66,0.06) 0%, transparent 70%)", top: "50%", left: "50%", transform: "translate(-50%,-50%)", pointerEvents: "none" }} />
        <div style={{ position: "relative", maxWidth: 620, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(30px,4.5vw,52px)", fontWeight: 900, letterSpacing: -1, lineHeight: 1.1, marginBottom: 20, color: "#F7F6F2" }}>Start using {c.name} free.</h2>
          <p style={{ fontSize: 17, fontWeight: 300, color: "rgba(247,246,242,0.55)", lineHeight: 1.8, margin: "0 auto 40px", maxWidth: 460 }}>Free to start. Create a free account and get all 9 study tools in one place.</p>
          <div className="seo-cta-row" style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => openAuth("signup")} className="seo-btn" style={{ background: "linear-gradient(135deg,#F5C842,#E8A82A)", border: "none", borderRadius: 12, padding: "18px 46px", fontSize: 18, fontWeight: 800, cursor: "pointer", color: "#1A1814", boxShadow: "0 8px 40px rgba(245,200,66,0.4)", fontFamily: "'Montserrat',sans-serif" }}>Get started free →</button>
          </div>
          <div style={{ marginTop: 18, fontSize: 13, color: "rgba(255,255,255,0.45)" }}>No credit card required · Free to use · Start in 30 seconds</div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "28px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <a href="/" onClick={(e) => { e.preventDefault(); onHome?.(); }} style={{ fontFamily: "'Montserrat',sans-serif", fontSize: 14, fontWeight: 900, color: "#F5D96A", letterSpacing: 2, textDecoration: "none" }}>ACE IT</a>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)" }}>© 2026 Ace It Galaxy · Built for students.</div>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {[["Shared decks", "decks"], ["Privacy Policy", "privacy"], ["Terms of Service", "terms"], ["Contact", "contact"]].map(([l, key]) => (
            <a key={l} href={key === "contact" ? "mailto:support@aceitgalaxy.com" : `/${key}`} style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", cursor: "pointer", textDecoration: "none" }}
              onClick={(e) => { if (key === "contact" || key === "decks") return; e.preventDefault(); onLegal?.(key); window.history.pushState({ screen: `legal-${key}` }, "", `/${key}`); }}>{l}</a>
          ))}
        </div>
      </footer>
    </div>
  );
}

// A small looping preview of Quick Build for the landing page: notes in, flashcards out.
// Pure animation (no AI call). With reduced motion it shows the finished state.
const QB_DEMO_NOTES = "Photosynthesis happens in the chloroplast. The light reactions make ATP and NADPH in the thylakoid membrane. The Calvin cycle uses them in the stroma to turn CO\u2082 into glucose.";
const QB_DEMO_CARDS = [
  { q: "Where does photosynthesis happen?", a: "In the chloroplast" },
  { q: "What do the light reactions make?", a: "ATP and NADPH" },
  { q: "Where does the Calvin cycle happen?", a: "In the stroma" },
];
function QuickBuildDemo() {
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // 0 typing notes · 1 building · 2-4 cards appear · 5 first card flips · then loop
  const [step, setStep] = useState(reduce ? 5 : 0);
  const [typed, setTyped] = useState(reduce ? QB_DEMO_NOTES.length : 0);
  useEffect(() => {
    if (reduce) return;
    let t;
    if (step === 0) {
      if (typed < QB_DEMO_NOTES.length) t = setTimeout(() => setTyped(n => Math.min(QB_DEMO_NOTES.length, n + 3)), 28);
      else t = setTimeout(() => setStep(1), 500);
    } else if (step < 5) t = setTimeout(() => setStep(s => s + 1), step === 1 ? 1100 : 450);
    else t = setTimeout(() => { setStep(0); setTyped(0); }, 3800);
    return () => clearTimeout(t);
  }, [step, typed, reduce]);

  const shown = Math.max(0, Math.min(3, step - 1));
  return (
    <div aria-label="Example: notes about photosynthesis turned into three flashcards" role="img"
      style={{ textAlign:"left", background:"linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.025))", border:"1px solid rgba(255,255,255,0.1)", borderRadius:24, padding:22, boxShadow:"0 30px 80px rgba(0,0,0,0.45), 0 0 0 1px rgba(245,200,66,0.04)", backdropFilter:"blur(8px)" }}>
      {/* window bar */}
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
        <span style={{ width:9, height:9, borderRadius:"50%", background:"rgba(255,255,255,0.14)" }} />
        <span style={{ width:9, height:9, borderRadius:"50%", background:"rgba(255,255,255,0.14)" }} />
        <span style={{ width:9, height:9, borderRadius:"50%", background:"rgba(255,255,255,0.14)" }} />
        <span style={{ marginLeft:8, fontSize:11, fontWeight:700, letterSpacing:1.6, textTransform:"uppercase", color:"#D4A830" }}>Flash Cards · Quick Build</span>
      </div>

      {/* notes box */}
      <div style={{ fontSize:11, fontWeight:600, color:"rgba(247,246,242,0.45)", marginBottom:6 }}>Your notes</div>
      <div style={{ background:"rgba(0,0,0,0.28)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:"13px 15px", fontSize:13.5, lineHeight:1.6, color:"rgba(247,246,242,0.82)", minHeight:94 }}>
        {QB_DEMO_NOTES.slice(0, typed)}
        {step === 0 && <span style={{ display:"inline-block", width:2, height:15, background:"#F5C842", marginLeft:1, verticalAlign:"-2px", animation:"pulse-glow 0.9s ease-in-out infinite" }} />}
      </div>

      {/* build bar */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", margin:"14px 0", gap:12 }}>
        <span style={{ fontSize:12.5, color: step >= 1 ? "#F5D96A" : "rgba(247,246,242,0.4)", transition:"color 0.3s" }}>
          {step === 0 ? "Paste notes, a PDF or a photo" : step === 1 ? "Ace is building your deck…" : `${shown} card${shown === 1 ? "" : "s"} ready`}
        </span>
        <span style={{ background: step === 1 ? "rgba(245,200,66,0.25)" : "linear-gradient(135deg,#F5C842,#E8A82A)", color:"#1A1814", borderRadius:999, padding:"7px 16px", fontSize:12, fontWeight:800, fontFamily:"'Montserrat',sans-serif", transition:"background 0.3s" }}>
          {step === 1 ? "Building…" : "Build deck"}
        </span>
      </div>

      {/* cards */}
      <div style={{ display:"grid", gap:9 }}>
        {QB_DEMO_CARDS.map((c, i) => {
          const visible = i < shown;
          const flipped = i === 0 && step >= 5;
          return (
            <div key={c.q} style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(8px)", transition:"opacity 0.35s ease, transform 0.35s ease",
              background: flipped ? "rgba(110,217,184,0.1)" : "#F7F6F2", border: flipped ? "1px solid rgba(110,217,184,0.4)" : "1px solid transparent",
              borderRadius:14, padding:"11px 14px", display:"flex", alignItems:"center", gap:12 }}>
              <span style={{ fontSize:10, fontWeight:800, letterSpacing:1.2, color: flipped ? "#6ED9B8" : "#9B7FFF", minWidth:16 }}>{flipped ? "A" : "Q"}</span>
              <span style={{ fontSize:13.5, fontWeight:600, color: flipped ? "#E9FBF4" : "#1A1814" }}>{flipped ? c.a : c.q}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LandingPage({ onEnter, openAuth, onLegal }) {
  const [scrolled, setScrolled] = useState(false);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      setShowSticky(window.scrollY > window.innerHeight * 0.7);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // "Make my first deck": sign up, then land straight in Flash Cards → Quick Build.
  const startQuickBuild = () => {
    try { sessionStorage.setItem("aig_intent", "quickbuild"); } catch { /* private mode */ }
    openAuth("signup");
  };

  const APPS = [
    { appId:"flashcards",  name:"Flash Cards",        color:"#C8B8FF", desc:"AI generates a full flashcard deck from any text, notes, or textbook in seconds. Study with spaced repetition until you master it." },
    { appId:"notes",       name:"Notes",              color:"#F0D080", desc:"Write, record lectures, and upload materials. AI turns everything into clean, organized study notes instantly." },
    { appId:"brainmap",    name:"Brain Map",          color:"#F0A8C0", desc:"Build visual mind maps to connect ideas and see the big picture. Attach flashcard decks directly to any concept." },
    { appId:"simplifier",  name:"Text Simplifier",    color:"#6ED9B8", desc:"Paste any complex passage, or a YouTube video's transcript, and get a simplified, structured version you can actually understand." },
    { appId:"tracker",     name:"Calendar",            color:"#6ED9B8", desc:"Your planner, calendar, and to-do list in one place. Never miss a deadline or forget an assignment again." },
    { appId:"assistant",   name:"Personal Assistant", color:"#90C8F8", desc:"Your AI study guide. Answers questions, builds study plans, and helps you stay on track across every app." },
    { appId:"studybuddy",  name:"Study Buddy",        color:"#FFA8D0", desc:"Study live with classmates over video. Share documents, sync timers, and collaborate in real time." },
    { appId:"coursehub",   name:"Course Hub",         color:"#6ED9B8", desc:"Keep your syllabus and course materials in one place, then turn them into flashcards, brain maps and notes with AI." },
    { appId:"journal",     name:"Journal",            color:"#E8C4F0", desc:"Reflect on what you've learned, track your progress, and build the habit of thinking deeply about your studies." },
    { appId:"settings",    name:"Settings",           color:"#B8C8E8", desc:"Customize your experience, manage your account, and personalize Ace It Galaxy to fit how you learn best." },
  ];
  const SHOWN_APPS = APPS.filter(a => !HIDDEN_APPS.includes(a.appId));

  const ICON_PATHS = {
    flashcards: <><rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h6"/></>,
    notes: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></>,
    brainmap: <><circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><line x1="9.5" y1="10.5" x2="5.5" y2="7.5"/><line x1="14.5" y1="10.5" x2="18.5" y2="7.5"/><line x1="9.5" y1="13.5" x2="5.5" y2="16.5"/><line x1="14.5" y1="13.5" x2="18.5" y2="16.5"/></>,
    simplifier: <><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="10" x2="14" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/><line x1="4" y1="18" x2="10" y2="18"/></>,
    tracker: <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>,
    assistant: <><path d="M12 2a8 8 0 0 1 8 8c0 3-1.6 5.6-4 7.1V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.9A8 8 0 0 1 12 2z"/><line x1="9" y1="21" x2="15" y2="21"/></>,
    studybuddy: <><circle cx="9" cy="7" r="3"/><circle cx="15" cy="7" r="3"/><path d="M3 21v-2a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2"/></>,
    coursehub: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>,
    journal: <><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
  };

  const Icon = ({ appId, color, size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {ICON_PATHS[appId]}
    </svg>
  );

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", background:"#06040E", color:"#F7F6F2", minHeight:"100vh", overflowX:"hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;0,900;1,800&family=DM+Sans:wght@300;400;500;600;700&family=Montserrat:wght@700;800;900&display=swap" rel="stylesheet" />
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; } body, h1, h2, h3, p { color: inherit; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        @keyframes fade-up { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes pulse-glow { 0%,100%{opacity:0.4} 50%{opacity:0.8} }
        .fade-up { animation: fade-up 0.7s ease both; }
        .lp-btn-primary { transition: transform 0.2s, box-shadow 0.2s; }
        .lp-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 48px rgba(245,200,66,0.5) !important; }
        .lp-app-card { transition: transform 0.2s, border-color 0.2s; }
        .lp-app-card:hover { transform: translateY(-4px); }
        .lp-nav-link { opacity:0.5; transition:opacity 0.15s; cursor:pointer; }
        .lp-nav-link:hover { opacity:1; }
        @media (max-width:768px) {
          .lp-nav-links { display:none !important; }
          .lp-hero { padding: 96px 20px 64px !important; min-height: 0 !important; }
          .lp-hero-grid { grid-template-columns: 1fr !important; gap: 44px !important; }
          .lp-hero-title { font-size: 40px !important; letter-spacing: -1.2px !important; }
          .lp-mascots { right: 10px !important; top: -62px !important; }
          .lp-mascots img:first-child { width: 64px !important; }
          .lp-mascots img:last-child { width: 46px !important; }
          .lp-hero-sub { font-size: 16px !important; }
          .lp-cta-row { flex-direction:column !important; }
          .lp-cta-row button { width:100% !important; }
          .lp-trust { gap: 14px !important; }
          .lp-section { padding: 64px 24px !important; }
          .lp-steps-grid { grid-template-columns: 1fr !important; }
          .lp-apps-grid { grid-template-columns: 1fr !important; }
          .lp-pain-grid { grid-template-columns: 1fr !important; }
          .lp-footer { padding-bottom: 176px !important; }
        }
      `}</style>

      {/* ── NAV ── */}
      <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:500, height:60, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 40px", background: scrolled ? "rgba(6,4,14,0.97)" : "transparent", backdropFilter: scrolled ? "blur(20px)" : "none", borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "none", transition:"all 0.3s" }}>
        <div style={{ fontFamily:"'Montserrat',sans-serif", fontSize:16, fontWeight:900, color:"#F5D96A", letterSpacing:2 }}>ACE IT</div>
        <div className="lp-nav-links" style={{ display:"flex", gap:32 }}>
          {[["What It Is","what"],["How It Works","how"],["The Apps","apps"]].map(([l,id]) => (
            <a key={l} href={`#${id}`} className="lp-nav-link" style={{ fontSize:14, fontWeight:500, color:"#F7F6F2", textDecoration:"none" }}
              onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior:"smooth" }); }}>{l}</a>
          ))}
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={() => openAuth("login")} style={{ background:"none", border:"1px solid rgba(255,255,255,0.15)", borderRadius:8, padding:"8px 18px", fontSize:13, fontWeight:600, cursor:"pointer", color:"rgba(255,255,255,0.65)", transition:"all 0.15s" }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.4)";e.currentTarget.style.color="#fff";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.15)";e.currentTarget.style.color="rgba(255,255,255,0.65)";}}>Log in</button>
          <button onClick={() => openAuth("signup")} className="lp-btn-primary" style={{ background:"linear-gradient(135deg,#F5C842,#E8A82A)", border:"none", borderRadius:8, padding:"8px 20px", fontSize:13, fontWeight:800, cursor:"pointer", color:"#1A1814", boxShadow:"0 4px 20px rgba(245,200,66,0.3)" }}>Get started free</button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section id="what" className="lp-hero" style={{ minHeight:"100vh", display:"flex", alignItems:"center", padding:"110px 40px 72px", position:"relative", overflow:"hidden" }}>
        {/* Background glow */}
        <div style={{ position:"absolute", width:700, height:700, borderRadius:"50%", background:"radial-gradient(circle, rgba(155,127,255,0.09) 0%, transparent 70%)", top:"-10%", left:"-5%", pointerEvents:"none" }} />
        <div style={{ position:"absolute", width:600, height:600, borderRadius:"50%", background:"radial-gradient(circle, rgba(245,200,66,0.07) 0%, transparent 70%)", bottom:"0%", right:"-5%", pointerEvents:"none" }} />

        <div className="lp-hero-grid" style={{ position:"relative", width:"100%", maxWidth:1160, margin:"0 auto", display:"grid", gridTemplateColumns:"minmax(0,1.05fr) minmax(0,0.95fr)", gap:56, alignItems:"center" }}>
          {/* Left: the pitch */}
          <div className="lp-hero-copy" style={{ textAlign:"left" }}>
            <div className="fade-up" style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(245,200,66,0.08)", border:"1px solid rgba(245,200,66,0.2)", borderRadius:20, padding:"6px 16px", marginBottom:26 }}>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:2, textTransform:"uppercase", color:"#F5C842" }}>Free for students · No credit card</span>
            </div>

            <h1 className="fade-up lp-hero-title" style={{ animationDelay:"0.06s", fontFamily:"'Playfair Display',serif", fontSize:"clamp(40px,5.4vw,72px)", fontWeight:900, lineHeight:1.04, letterSpacing:-2, marginBottom:24, color:"#F7F6F2" }}>
              Turn your notes into flashcards <em style={{ color:"#F5C842", fontStyle:"italic" }}>in seconds.</em>
            </h1>

            <p className="fade-up lp-hero-sub" style={{ animationDelay:"0.12s", fontSize:"clamp(16px,1.6vw,19px)", fontWeight:300, color:"rgba(247,246,242,0.62)", lineHeight:1.75, maxWidth:520, marginBottom:36 }}>
              Paste your notes, upload a PDF or snap a photo of your textbook. Ace builds the deck, then quizzes you until it sticks. Plus 8 more free study tools when you need them.
            </p>

            <div className="fade-up lp-cta-row" style={{ animationDelay:"0.18s", display:"flex", gap:12, flexWrap:"wrap", marginBottom:28 }}>
              <button onClick={startQuickBuild} className="lp-btn-primary" style={{ background:"linear-gradient(135deg,#F5C842,#E8A82A)", border:"none", borderRadius:12, padding:"16px 32px", fontSize:16, fontWeight:800, cursor:"pointer", color:"#1A1814", boxShadow:"0 8px 36px rgba(245,200,66,0.4)", fontFamily:"'Montserrat',sans-serif" }}>
                Make my first deck →
              </button>
              <button onClick={onEnter} style={{ background:"transparent", border:"1px solid rgba(255,255,255,0.15)", borderRadius:12, padding:"16px 28px", fontSize:15, fontWeight:600, cursor:"pointer", color:"rgba(255,255,255,0.72)", transition:"all 0.2s" }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.4)";e.currentTarget.style.color="#fff";}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.15)";e.currentTarget.style.color="rgba(255,255,255,0.72)";}}>
                Explore the galaxy
              </button>
            </div>

            <div className="fade-up lp-trust" style={{ animationDelay:"0.24s", fontSize:13, color:"rgba(255,255,255,0.5)", display:"flex", gap:20, flexWrap:"wrap" }}>
              {["Free to use","Works on your phone","Start in 30 seconds"].map(t => (
                <span key={t} style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <span style={{ color:"#6ED9B8" }}>✓</span> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Right: a live look at Quick Build */}
          <div className="fade-up lp-hero-demo" style={{ animationDelay:"0.15s", position:"relative" }}>
            <QuickBuildDemo />
            <div className="lp-mascots" style={{ position:"absolute", right:18, top:-86, display:"flex", alignItems:"flex-end", gap:0, pointerEvents:"none" }}>
              <img src="/mascots/ace-owl.webp" alt="Ace the owl, Ace It Galaxy's study companion" width={92} height={135} style={{ width:92, height:"auto", animation:"float 5s ease-in-out infinite", filter:"drop-shadow(0 10px 24px rgba(0,0,0,0.5))" }} />
              <img src="/mascots/biscuit-pup.webp" alt="Biscuit the golden retriever pup" width={66} height={81} style={{ width:66, height:"auto", marginLeft:-6, animation:"float 5s ease-in-out 0.8s infinite", filter:"drop-shadow(0 10px 24px rgba(0,0,0,0.5))" }} />
            </div>
          </div>
        </div>
      </section>

      {/* ── THE PROBLEM ── */}
      <section style={{ padding:"80px 40px", borderTop:"1px solid rgba(255,255,255,0.05)", background:"rgba(255,255,255,0.01)" }}>
        <div style={{ maxWidth:960, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(26px,3.5vw,42px)", fontWeight:900, textAlign:"center", marginBottom:48, color:"#F7F6F2" }}>
            Sound familiar?
          </h2>
          <div className="lp-pain-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
            {[
              { icon:null, title:"Scattered everywhere", desc:"Your notes are in one app, flashcards in another, your planner somewhere else, and your tutor costs $80/hr." },
              { icon:null, title:"Running out of time", desc:"You spend more time organizing your study tools than actually studying. There has to be a better way." },
              { icon:null, title:"Paying for everything", desc:"Study apps lock their best features behind subscriptions. Tutors charge by the hour. It adds up fast, especially when you're a student." },
            ].map(p => (
              <div key={p.title} style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, padding:"28px 24px" }}>
                <div style={{ fontSize:32, marginBottom:16 }}>{p.icon}</div>
                <div style={{ fontFamily:"'Playfair Display',serif", fontSize:17, fontWeight:800, color:"#F7F6F2", marginBottom:10 }}>{p.title}</div>
                <p style={{ fontSize:14, color:"rgba(247,246,242,0.62)", lineHeight:1.75, margin:0 }}>{p.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign:"center", marginTop:40, fontSize:18, fontWeight:600, color:"rgba(255,255,255,0.7)" }}>
            Ace It Galaxy solves all three. <span style={{ color:"#F5C842" }}>For free.</span>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="lp-section" style={{ padding:"100px 40px", borderTop:"1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ maxWidth:960, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:60 }}>
            <div style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(110,217,184,0.08)", border:"1px solid rgba(110,217,184,0.2)", borderRadius:20, padding:"5px 16px", marginBottom:20 }}>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:2, textTransform:"uppercase", color:"#6ED9B8" }}>How It Works</span>
            </div>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(28px,4vw,48px)", fontWeight:900, letterSpacing:-1, color:"#F7F6F2" }}>Up and studying in 3 steps.</h2>
          </div>
          <div className="lp-steps-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
            {[
              { num:"01", color:"#C8B8FF", title:"Upload your material", desc:"Drop in your textbook pages, lecture notes, a syllabus, or anything you're studying. Ace It reads it all." },
              { num:"02", color:"#F5C842", title:"AI builds your tools", desc:"In seconds, AI turns it into flashcards, study notes, brain maps and a study plan, whichever you need." },
              { num:"03", color:"#6ED9B8", title:"Study and master it", desc:"Use every tool in the galaxy — quiz yourself, map concepts, chat with your AI tutor, and study live with friends." },
            ].map(s => (
              <div key={s.num} style={{ background:"rgba(255,255,255,0.02)", border:`1px solid ${s.color}22`, borderTop:`3px solid ${s.color}`, borderRadius:16, padding:"32px 28px" }}>
                <div style={{ fontFamily:"'Playfair Display',serif", fontSize:13, fontWeight:800, color:`${s.color}88`, letterSpacing:2, marginBottom:16 }}>STEP {s.num}</div>
                <div style={{ fontFamily:"'Playfair Display',serif", fontSize:20, fontWeight:800, color:"#F7F6F2", marginBottom:12, lineHeight:1.3 }}>{s.title}</div>
                <p style={{ fontSize:14, color:"rgba(247,246,242,0.62)", lineHeight:1.75, margin:0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── THE APPS ── */}
      <section id="apps" className="lp-section" style={{ padding:"100px 40px", borderTop:"1px solid rgba(255,255,255,0.05)", background:"rgba(255,255,255,0.01)" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:60 }}>
            <div style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(245,200,66,0.08)", border:"1px solid rgba(245,200,66,0.2)", borderRadius:20, padding:"5px 16px", marginBottom:20 }}>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:2, textTransform:"uppercase", color:"#F5C842" }}>9 Study Tools</span>
            </div>
            <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(28px,4vw,48px)", fontWeight:900, letterSpacing:-1, marginBottom:14, color:"#F7F6F2" }}>Your entire study toolkit.</h2>
            <p style={{ fontSize:16, fontWeight:300, color:"rgba(247,246,242,0.6)", maxWidth:480, margin:"0 auto", lineHeight:1.75 }}>Every app works on its own. Every app works better together.</p>
          </div>
          <div className="lp-apps-grid" style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(300px, 1fr))", gap:14 }}>
            {SHOWN_APPS.filter(app => app.appId !== "settings").map(app => (
              <div key={app.appId} className="lp-app-card" style={{ background:"rgba(255,255,255,0.03)", border:`1px solid ${app.color}22`, borderLeft:`3px solid ${app.color}`, borderRadius:14, padding:"22px 24px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
                  <div style={{ width:36, height:36, borderRadius:9, background:`${app.color}18`, border:`1px solid ${app.color}30`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <Icon appId={app.appId} color={app.color} size={18} />
                  </div>
                  <h3 style={{ fontFamily:"'Playfair Display',serif", fontSize:15, fontWeight:800, color:"#F7F6F2", margin:0 }}>{app.name}</h3>
                </div>
                <p style={{ fontSize:13, color:"rgba(247,246,242,0.62)", lineHeight:1.75, margin:0 }}>{app.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" style={{ padding:"90px 24px", borderTop:"1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ maxWidth:760, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(28px,4vw,44px)", fontWeight:900, letterSpacing:-1, marginBottom:28, color:"#F7F6F2", textAlign:"center" }}>Questions students ask</h2>
          {LANDING_FAQS.map(f => (
            <details key={f.q} style={{ borderBottom:"1px solid rgba(255,255,255,0.08)", padding:"18px 4px" }}>
              <summary style={{ cursor:"pointer", fontSize:16, fontWeight:600, color:"#F7F6F2", listStyle:"revert", textAlign:"left" }}>{f.q}</summary>
              <p style={{ margin:"10px 0 0", fontSize:14, lineHeight:1.75, color:"rgba(247,246,242,0.65)", textAlign:"left" }}>{f.a}</p>
            </details>
          ))}
          <p style={{ marginTop:28, textAlign:"center", fontSize:14, color:"rgba(247,246,242,0.55)" }}>
            Looking for something to study right now? <a href="/decks" style={{ color:"#F5C842" }}>Browse free flash card decks made by students</a>.
          </p>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section style={{ padding:"100px 40px", textAlign:"center", borderTop:"1px solid rgba(255,255,255,0.05)", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", width:600, height:600, borderRadius:"50%", background:"radial-gradient(circle, rgba(245,200,66,0.06) 0%, transparent 70%)", top:"50%", left:"50%", transform:"translate(-50%,-50%)", pointerEvents:"none" }} />
        <div style={{ position:"relative", maxWidth:640, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:"clamp(32px,5vw,60px)", fontWeight:900, letterSpacing:-1.5, lineHeight:1.1, marginBottom:20, color:"#F7F6F2" }}>
            The future of learning<br/>is <em style={{ color:"#F5C842", fontStyle:"italic" }}>yours.</em>
          </h2>
          <p style={{ fontSize:17, fontWeight:300, color:"rgba(247,246,242,0.45)", lineHeight:1.8, marginBottom:44, maxWidth:480, margin:"0 auto 44px" }}>
            9 study tools, free to start. No credit card, no excuses. Just you, your goals, and everything you need to reach them.
          </p>
          <div style={{ display:"flex", gap:14, justifyContent:"center", flexWrap:"wrap", marginBottom:20 }}>
            <button onClick={startQuickBuild} className="lp-btn-primary" style={{ background:"linear-gradient(135deg,#F5C842,#E8A82A)", border:"none", borderRadius:12, padding:"18px 48px", fontSize:18, fontWeight:800, cursor:"pointer", color:"#1A1814", boxShadow:"0 8px 40px rgba(245,200,66,0.4)", fontFamily:"'Montserrat',sans-serif" }}>
              Make my first deck →
            </button>
          </div>
          <div style={{ fontSize:13, color:"rgba(255,255,255,0.45)" }}>No credit card required · Free to use · Start in 30 seconds</div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer" style={{ borderTop:"1px solid rgba(255,255,255,0.06)", padding:"28px 40px 96px", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
        <div style={{ fontFamily:"'Montserrat',sans-serif", fontSize:14, fontWeight:900, color:"#F5D96A", letterSpacing:2 }}>ACE IT</div>
        <div style={{ fontSize:12, color:"rgba(255,255,255,0.45)" }}>© 2026 Ace It Galaxy · Built for students.</div>
        <div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>
          {[["Shared decks","decks"],["Privacy Policy","privacy"],["Terms of Service","terms"],["Contact","contact"]].map(([l,key]) => (
            <a key={l} href={key==="contact" ? "mailto:support@aceitgalaxy.com" : `/${key}`} style={{ fontSize:12, color:"rgba(255,255,255,0.55)", cursor:"pointer", transition:"color 0.15s", textDecoration:"none" }}
              onClick={(e) => { if(key==="contact"||key==="decks") return; e.preventDefault(); onLegal?.(key); window.history.pushState({ screen:`legal-${key}` },"",`/${key}`); }}
              onMouseEnter={e=>e.currentTarget.style.color="rgba(255,255,255,0.85)"}
              onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.55)"}>{l}</a>
          ))}
        </div>
      </footer>

      {/* ── STICKY CTA ── */}
      {showSticky && (
        <div style={{ position:"fixed", bottom:0, left:0, right:0, zIndex:490, background:"rgba(6,4,14,0.97)", backdropFilter:"blur(20px)", borderTop:"1px solid rgba(245,200,66,0.15)", padding:"14px 40px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16, flexWrap:"wrap", animation:"fade-up 0.3s ease both" }}>
          <div>
            <div style={{ fontFamily:"'Playfair Display',serif", fontSize:15, fontWeight:800, color:"#F7F6F2" }}>Ready to study smarter?</div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,0.45)", marginTop:2 }}>Paste your notes, get a deck. Free, no credit card.</div>
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={onEnter} style={{ background:"transparent", border:"1px solid rgba(255,255,255,0.15)", borderRadius:8, padding:"10px 20px", fontSize:13, fontWeight:600, cursor:"pointer", color:"rgba(255,255,255,0.6)", transition:"all 0.15s" }}
              onMouseEnter={e=>{e.currentTarget.style.color="#fff";e.currentTarget.style.borderColor="rgba(255,255,255,0.35)";}}
              onMouseLeave={e=>{e.currentTarget.style.color="rgba(255,255,255,0.6)";e.currentTarget.style.borderColor="rgba(255,255,255,0.15)";}}>
              Explore first
            </button>
            <button onClick={startQuickBuild} className="lp-btn-primary" style={{ background:"linear-gradient(135deg,#F5C842,#E8A82A)", border:"none", borderRadius:8, padding:"10px 24px", fontSize:13, fontWeight:800, cursor:"pointer", color:"#1A1814", fontFamily:"'Montserrat',sans-serif", boxShadow:"0 4px 16px rgba(245,200,66,0.35)", whiteSpace:"nowrap" }}>
              Make a deck →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AceItGalaxy ─────────────────────────────────────────────────────────────
// ─── Error Boundary — catches render crashes so mobile doesn't get blank page ──
class AppErrorBoundary extends Component {
  state = { crashed: false, error: null, stack: null };
  static getDerivedStateFromError(error) { return { crashed: true, error }; }
  componentDidCatch(error, info) {
    // After a new deploy, an old tab may ask for an app file that no longer exists. Reload once to get the new version.
    if (/dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(error?.message))) {
      let last = 0; try { last = +sessionStorage.getItem("tp_chunk_reload") || 0; } catch { /* ignore */ }
      if (Date.now() - last > 60000) { try { sessionStorage.setItem("tp_chunk_reload", String(Date.now())); } catch { /* ignore */ } window.location.reload(); return; }
    }
    console.error("[TeachersPet] Render crash:", error, info);
    reportError(error, "render", info?.componentStack);
    this.setState({ stack: info?.componentStack || null });
  }
  render() {
    if (this.state.crashed) {
      return (
        <div style={{ fontFamily:"'DM Sans',sans-serif", background:"#06040E", minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:32, textAlign:"center" }}>
          <img src="/mascots/ace-owl.webp" alt="Ace the owl" width={90} height={132} style={{ width:90, height:"auto", marginBottom:20 }} />
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:24, fontWeight:900, color:"#F7F6F2", marginBottom:10 }}>Something went wrong</div>
          <div style={{ fontSize:14, color:"rgba(255,255,255,0.4)", marginBottom:28, maxWidth:360, lineHeight:1.7 }}>
            Ace It hit an unexpected error. Your data is safe — try refreshing the page.
          </div>
          <button onClick={()=>window.location.reload()} style={{ background:"#F5C842", border:"none", borderRadius:10, padding:"12px 28px", fontSize:14, fontWeight:700, cursor:"pointer", color:"#1A1814", marginBottom:20 }}>
            Refresh Page
          </button>
          {this.state.error && (
            <div style={{ marginTop:8, fontSize:11, color:"rgba(255,255,255,0.35)", maxWidth:500, wordBreak:"break-all", textAlign:"left", background:"rgba(255,255,255,0.04)", padding:"12px 16px", borderRadius:8, lineHeight:1.6 }}>
              <div style={{ fontWeight:700, marginBottom:6, color:"#E85D3F" }}>Error: {this.state.error.message}</div>
              {this.state.stack && <div style={{ fontSize:10, color:"rgba(255,255,255,0.2)", whiteSpace:"pre-wrap" }}>{this.state.stack.slice(0,600)}</div>}
            </div>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Galaxy Homepage ──────────────────────────────────────────────────────────
function GalaxyHomepage({ user, openAuth, launchApp, setSidebarOpen, syncStatus }) {
  const canvasRef=useRef(null),labelsRef=useRef(null),iconsRef=useRef(null),animRef=useRef(null);
  const stateRef=useRef({hov:null,T:0,last:0,searchQ:'',speedMult:1,planets:PLANETS.map((p,i)=>({...p,angle:(i/PLANETS.length)*Math.PI*2-Math.PI/2}))});
  const [selectedApp,setSelectedApp]=useState(null);
  const [searchQ,setSearchQ]=useState('');
  const [speedMult,setSpeedMult]=useState(1);
  const [isMobile,setIsMobile]=useState(()=>typeof window!=='undefined'&&window.innerWidth<520);
  useEffect(()=>{stateRef.current.searchQ=searchQ;},[searchQ]);
  useEffect(()=>{stateRef.current.speedMult=speedMult;},[speedMult]);
  useEffect(()=>{
    const canvas=canvasRef.current,labelWrap=labelsRef.current;
    if(!canvas||!labelWrap)return;
    const ctx=canvas.getContext('2d'),state=stateRef.current,labelEls={},iconEls={};
    const iconWrap=iconsRef.current;
    state.planets.forEach(p=>{p.top=mixHex(p.color,'#ffffff',0.12);p.bottom=mixHex(p.glow||p.color,'#000000',0.08);}); // flat app-icon gradient, light at the top
    state.planets.forEach(p=>{
      // Label
      const lbl=document.createElement('div');
      lbl.style.cssText='position:absolute;top:0;left:0;white-space:nowrap;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;font-weight:500;font-size:12.5px;letter-spacing:0.1px;color:rgba(247,246,242,0.86);will-change:transform;pointer-events:none;text-align:center;transition:color 0.2s';
      lbl.textContent=p.name;labelWrap.appendChild(lbl);labelEls[p.appId]=lbl;
      // Icon
      if(iconWrap&&ICON_PATHS[p.appId]){
        const ic=document.createElement('div');
        ic.style.cssText=`position:absolute;top:0;left:0;pointer-events:none;will-change:transform;transition:opacity 0.2s;`;
        ic.innerHTML=planetIconSvg(p,30); // drawn at 30px, then scaled with the planet's depth each frame
        iconWrap.appendChild(ic);iconEls[p.appId]=ic;
      }
    });
    function resize(){canvas.width=canvas.offsetWidth;canvas.height=canvas.offsetHeight;setIsMobile(canvas.width<520);}
    resize();window.addEventListener('resize',resize);
    const CX=()=>canvas.width/2,CY=()=>canvas.height*0.48,RX=()=>canvas.width*0.40,RY=()=>canvas.height*0.21,BASE_R=26,SPD=0.0014;
    function smooth(x){return x*x*(3-2*x);}
    function getPos(p){const sinA=Math.sin(p.angle),depth=smooth((sinA+1)*0.5),scale=0.85+depth*0.30;return{x:CX()+RX()*Math.cos(p.angle),y:CY()+RY()*sinA,scale,depth,sinA,r:BASE_R*scale};}
    // Center title: clean wordmark with a soft warm glow behind it (no rings, star or brackets).
    try{if(!document.querySelector('link[data-aig-montserrat]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Montserrat:wght@700;900&display=swap';l.dataset.aigMontserrat='1';document.head.appendChild(l);l.onload=()=>{document.fonts?.load("900 62px Montserrat");document.fonts?.load("700 14px Montserrat");};}else{document.fonts?.load("900 62px Montserrat");document.fonts?.load("700 14px Montserrat");}}catch{ /* fonts are optional */ }
    function drawCenter(){const x=CX(),y=CY(),T=state.T;const s=Math.max(0.62,Math.min(1.1,(CX()*2)/1100));
      const gr=ctx.createRadialGradient(x,y,0,x,y,190*s);const a=0.035;
      gr.addColorStop(0,`rgba(245,200,66,${a})`);gr.addColorStop(0.45,`rgba(245,200,66,${a*0.35})`);gr.addColorStop(1,'rgba(245,200,66,0)');
      ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,190*s,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
      const fs=62*s;ctx.font=`900 ${fs}px Montserrat, 'Arial Black', sans-serif`;
      const g=ctx.createLinearGradient(0,y-fs*0.55,0,y+fs*0.45);g.addColorStop(0,'#F0D48C');g.addColorStop(0.55,'#E3B84E');g.addColorStop(1,'#C99535');
      ctx.shadowColor='rgba(245,200,66,0.12)';ctx.shadowBlur=8*s;ctx.fillStyle=g;ctx.fillText('ACE IT',x,y-6*s);
      ctx.shadowBlur=0;ctx.shadowColor='transparent';
      const sub='GALAXY',sf=14*s,sp=sf*0.62;ctx.font=`700 ${sf}px Montserrat, sans-serif`;ctx.fillStyle='rgba(245,245,247,0.62)';ctx.textAlign='left';
      const widths=[...sub].map(c=>ctx.measureText(c).width);const total=widths.reduce((p,w)=>p+w,0)+sp*(sub.length-1);
      let cx=x-total/2;const sy=y+fs*0.62;[...sub].forEach((c,i)=>{ctx.fillText(c,cx,sy);cx+=widths[i]+sp;});
      ctx.restore();ctx.textAlign='left';ctx.textBaseline='alphabetic';}

    function drawPlanet(p){const pos=getPos(p),isH=state.hov===p,r=pos.r*(isH?1.12:1),hasSearch=state.searchQ.length>0,matches=hasSearch&&p.name.toLowerCase().includes(state.searchQ),bodyAlpha=hasSearch?(matches?1:0.2):1,T=state.T;if(matches&&hasSearch){const pulse=0.55+0.45*Math.sin(T*3);ctx.globalAlpha=pulse*0.65;ctx.beginPath();ctx.arc(pos.x,pos.y,r+18,0,Math.PI*2);ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1;}if(isH){const hs=r*1.9+12;ctx.beginPath();aigRoundRect(ctx,pos.x-hs/2,pos.y-hs/2,hs,hs,hs*0.27);ctx.strokeStyle=p.color+'66';ctx.lineWidth=1.5;ctx.stroke();}ctx.globalAlpha=bodyAlpha;const sd=r*1.9,x0=pos.x-sd/2,y0=pos.y-sd/2,rad=sd*0.26;ctx.save();ctx.shadowColor='rgba(0,0,0,0.45)';ctx.shadowBlur=sd*0.18;ctx.shadowOffsetY=sd*0.06;const gb=ctx.createLinearGradient(0,y0,0,y0+sd);gb.addColorStop(0,p.top);gb.addColorStop(1,p.bottom);ctx.beginPath();aigRoundRect(ctx,x0,y0,sd,sd,rad);ctx.fillStyle=gb;ctx.fill();ctx.restore();ctx.beginPath();aigRoundRect(ctx,x0+0.5,y0+0.5,sd-1,sd-1,rad);ctx.strokeStyle='rgba(255,255,255,0.18)';ctx.lineWidth=1;ctx.stroke();
ctx.globalAlpha=1;}
    function frame(ts){const dt=state.last?Math.min((ts-state.last)/16.67,2):1;state.last=ts;state.T+=0.016*dt;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#04020C';ctx.fillRect(0,0,canvas.width,canvas.height);const g=ctx.createRadialGradient(CX()*0.5,CY(),0,CX()*0.5,CY(),canvas.width*0.6);g.addColorStop(0,'rgba(65,25,140,0.09)');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(CX(),CY());ctx.beginPath();ctx.ellipse(0,0,RX(),RY(),0,0,Math.PI*2);ctx.strokeStyle='rgba(180,160,255,0.07)';ctx.lineWidth=1;ctx.setLineDash([3,10]);ctx.stroke();ctx.setLineDash([]);ctx.restore();state.planets.forEach(p=>{if(p!==state.hov)p.angle+=SPD*state.speedMult*dt;});const sorted=[...state.planets].sort((a,b)=>getPos(a).depth-getPos(b).depth);sorted.filter(p=>p!==state.hov&&getPos(p).sinA<=0).forEach(drawPlanet);drawCenter();sorted.filter(p=>p!==state.hov&&getPos(p).sinA>0).forEach(drawPlanet);if(state.hov)drawPlanet(state.hov);state.planets.forEach(p=>{
      const el=labelEls[p.appId];if(!el)return;
      const pos=getPos(p);
      el.style.transform=`translate(calc(${pos.x}px - 50%), ${pos.y+pos.r+7}px)`;
      el.style.opacity='1';
      el.style.color=state.hov===p?p.color:'rgba(247,246,242,0.92)';
      el.style.zIndex=state.hov===p?'10':'1';
      const ic=iconEls[p.appId];if(!ic)return;
      ic.style.transform=`translate(calc(${pos.x}px - 50%), calc(${pos.y}px - 50%)) scale(${(pos.scale*(state.hov===p?1.12:1)).toFixed(3)})`;
      ic.style.opacity=state.hov===p?'1':'0.85';
      ic.style.zIndex=state.hov===p?'11':'2';
    });animRef.current=requestAnimationFrame(frame);}
    animRef.current=requestAnimationFrame(frame);
    function onMouseMove(e){const rect=canvas.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;let found=null;for(const p of state.planets){const pos=getPos(p);if(Math.hypot(mx-pos.x,my-pos.y)<pos.r+10){found=p;break;}}state.hov=found;canvas.style.cursor=found?'pointer':'default';}
    function onMouseLeave(){state.hov=null;canvas.style.cursor='default';}
    function onClick(){if(state.hov)setSelectedApp({...state.hov});}
    canvas.addEventListener('mousemove',onMouseMove);canvas.addEventListener('mouseleave',onMouseLeave);canvas.addEventListener('click',onClick);
    return()=>{cancelAnimationFrame(animRef.current);window.removeEventListener('resize',resize);canvas.removeEventListener('mousemove',onMouseMove);canvas.removeEventListener('mouseleave',onMouseLeave);canvas.removeEventListener('click',onClick);Object.values(labelEls).forEach(el=>el.remove());Object.values(iconEls).forEach(el=>el.remove());};
  },[]);
  const navBtn={borderRadius:7,padding:'7px 16px',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:"'DM Sans',sans-serif",whiteSpace:'nowrap'};
  return(
    <div style={{position:'fixed',inset:0,background:'#04020C',overflow:'hidden',fontFamily:"'DM Sans',sans-serif"}}>
      {!isMobile&&<canvas ref={canvasRef} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>}
      {!isMobile&&<div ref={labelsRef} style={{position:'absolute',inset:0,pointerEvents:'none',zIndex:2}}/>}
      {!isMobile&&<div ref={iconsRef} style={{position:'absolute',inset:0,pointerEvents:'none',zIndex:3}}/>}
      {isMobile&&(<div style={{position:'absolute',top:58,left:0,right:0,bottom:0,overflowY:'auto',padding:'10px 12px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:9,alignContent:'start'}}>{PLANETS.map(app=>(<div key={app.appId} onClick={()=>setSelectedApp({...app})} style={{background:'rgba(255,255,255,0.04)',border:`1px solid ${app.color}28`,borderRadius:13,padding:'14px 12px',cursor:'pointer'}}><div style={{display:'flex',justifyContent:'center',marginBottom:10}}><PlanetBadge app={app} size={44} /></div><div style={{fontSize:11,fontWeight:700,color:app.color,marginBottom:3}}>{app.name}</div><div style={{fontSize:9.5,color:'rgba(247,246,242,0.32)',lineHeight:1.4}}>{app.desc}</div></div>))}</div>)}
      <nav style={{position:'absolute',top:0,left:0,right:0,height:56,display:'flex',alignItems:'center',padding:'0 12px',gap:8,zIndex:20,background:'linear-gradient(180deg,rgba(4,2,12,0.98),transparent)'}}>
        <button aria-label="Open menu" onClick={()=>setSidebarOpen(true)} style={{background:'none',border:'1.5px solid rgba(255,255,255,0.3)',borderRadius:8,width:36,height:36,cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:4.5,flexShrink:0}}><div style={{width:14,height:1.5,background:'#fff',borderRadius:2}}/><div style={{width:10,height:1.5,background:'#fff',borderRadius:2,alignSelf:'flex-start',marginLeft:2}}/><div style={{width:14,height:1.5,background:'#fff',borderRadius:2}}/></button>
        {!isMobile&&(<div style={{position:'absolute',left:'50%',transform:'translateX(-50%)',width:220}}><input value={searchQ} onChange={e=>setSearchQ(e.target.value)} onKeyDown={e=>e.stopPropagation()} placeholder="Search apps…" style={{width:'100%',padding:'7px 12px 7px 30px',background:'rgba(255,255,255,0.07)',border:'1.5px solid rgba(255,255,255,0.2)',borderRadius:8,fontSize:11,color:'#fff',outline:'none',fontFamily:"'DM Sans',sans-serif"}}/></div>)}
        <div style={{marginLeft:'auto',display:'flex',gap:8,alignItems:'center',background:'rgba(4,2,12,0.75)',padding:'4px 4px 4px 8px',borderRadius:10,border:'1px solid rgba(255,255,255,0.08)',flexShrink:0}}>
          {user?(<>{syncStatus!=='idle'&&!isMobile&&<span style={{fontSize:11,fontWeight:600,color:syncStatus==='saved'?'#2BAE7E':syncStatus==='error'?'#E85D3F':'rgba(245,200,66,0.8)'}}>{syncStatus==='saved'?'Saved':syncStatus==='error'?'Sync failed':'Saving…'}</span>}{!isMobile&&<div style={{textAlign:'right'}}><div style={{fontSize:12,fontWeight:700,color:'#fff'}}>{user.name}</div></div>}<div onClick={()=>setSidebarOpen(true)} style={{width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,#9B7FFF,#F5D96A)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:800,color:'#1A1814',cursor:'pointer'}}>{user.avatar}</div></>):(<><button onClick={()=>openAuth('login')} style={{...navBtn,fontWeight:700,background:'rgba(255,255,255,0.12)',border:'1.5px solid rgba(255,255,255,0.5)',color:'#ffffff',padding:isMobile?'7px 12px':'7px 16px'}}>Log In</button><button onClick={()=>openAuth('signup')} style={{...navBtn,fontWeight:800,background:'#D4920A',border:'1.5px solid #F5C842',color:'#ffffff',boxShadow:'0 0 16px rgba(245,200,66,0.4)',padding:isMobile?'7px 10px':'7px 16px',fontSize:isMobile?11:12}}>{isMobile?'Get Started':'Get Started Free'}</button></>)}
        </div>
      </nav>
      <div className="aig-hide-sm" style={{position:'absolute',bottom:20,left:0,right:0,textAlign:'center',pointerEvents:'none',zIndex:5}}><p style={{fontSize:10,color:'rgba(255,255,255,0.42)',letterSpacing:2.8,textTransform:'uppercase',fontWeight:600}}>The future of learning is yours</p></div>
      {!isMobile&&(<div style={{position:'absolute',bottom:20,right:16,zIndex:20,display:'flex',alignItems:'center',gap:7}}><label style={{fontSize:8.5,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',color:'rgba(255,255,255,0.25)'}}>Speed</label><input aria-label="Galaxy spin speed" type="range" min="0.2" max="3" step="0.1" value={speedMult} onChange={e=>{const v=parseFloat(e.target.value);setSpeedMult(v);stateRef.current.speedMult=v;}} style={{width:65,accentColor:'#F5C842',cursor:'pointer'}}/><span style={{fontSize:9,fontWeight:700,color:'rgba(245,200,66,0.6)',minWidth:24}}>{speedMult.toFixed(1)}×</span></div>)}
      {selectedApp&&(<div onClick={e=>{if(e.target===e.currentTarget)setSelectedApp(null);}} style={{position:'absolute',inset:0,zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(4,2,12,0.78)'}}><div style={{position:'relative',background:'rgba(7,4,20,0.99)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:18,padding:'0 28px 26px',width:isMobile?'86vw':250,maxWidth:300,textAlign:'center'}}><div style={{height:3,background:selectedApp.color,borderRadius:'17px 17px 0 0',margin:'0 -28px 24px'}}/><button aria-label="Close" onClick={()=>setSelectedApp(null)} style={{position:'absolute',top:12,right:14,background:'none',border:'none',color:'rgba(255,255,255,0.3)',fontSize:16,cursor:'pointer'}}>✕</button><div style={{display:'flex',justifyContent:'center',marginBottom:14}}><PlanetBadge app={selectedApp} size={60} /></div><div style={{fontSize:17,fontWeight:800,color:selectedApp.color,marginBottom:6}}>{selectedApp.name}</div><div style={{fontSize:12,color:'rgba(247,246,242,0.4)',lineHeight:1.65,marginBottom:20}}>{selectedApp.desc}</div><button onClick={()=>{launchApp(selectedApp.appId);setSelectedApp(null);}} style={{width:'100%',padding:12,borderRadius:10,border:'none',fontSize:13,fontWeight:800,cursor:'pointer',fontFamily:"'DM Sans',sans-serif",background:selectedApp.color,color:'#fff'}}>Launch →</button></div></div>)}
    </div>
  );
}

export default function AceItGalaxy() {
  return <AppErrorBoundary><AceItGalaxyInner /></AppErrorBoundary>;
}

const _mobileStyle = (() => {
  if (typeof document === "undefined" || document.getElementById("ace-mobile-global")) return;
  const s = document.createElement("style");
  s.id = "ace-mobile-global";
  s.textContent = `@media(max-width:768px){body{overflow-x:hidden}input,button,select{min-height:40px}.ch-grid{grid-template-columns:1fr!important}.sb-rooms{grid-template-columns:1fr!important}}@media(max-width:480px){.tr-tabs button{padding:4px 5px!important;font-size:9px!important}}`;
  document.head.appendChild(s);
})();

function AceItGalaxyInner() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePlanet, setActivePlanet] = useState(null);
  const [currentApp, setCurrentApp] = useState(() => {
  const path = window.location.pathname.replace("/", "").trim();
  const validApps = ["flashcards","simplifier","brainmap","assistant","journal","notes","tracker","coursehub","studybuddy","settings"].filter(id => !HIDDEN_APPS.includes(id));
  return validApps.includes(path) ? path : null;
});
  const [syncStatus, setSyncStatus]   = useState("idle"); // idle | saving | saved | error

  // Structured data (JSON-LD) per page for rich search results
  // Structured data for each tool page is written into the HTML at build time (scripts/seo-prerender.js).

  // Page title, description and canonical link for the current screen (same text the build writes into each page).
  useEffect(() => {
    const key = currentApp || (window.location.pathname === "/privacy" ? "privacy" : window.location.pathname === "/terms" ? "terms" : "/");
    const meta = PAGE_META[key] || PAGE_META["/"];
    const url = key === "/" ? "https://www.aceitgalaxy.com/" : `https://www.aceitgalaxy.com/${key}`;
    document.title = meta.title;
    const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
    set('meta[name="description"]', "content", meta.description);
    set('meta[property="og:title"]', "content", meta.title);
    set('meta[property="og:description"]', "content", meta.description);
    set('meta[property="og:url"]', "content", url);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = url;
  }, [currentApp]);
  const [legalPage, setLegalPage]     = useState(() => {
    const path = window.location.pathname;
    if (path === "/privacy") return "privacy";
    if (path === "/terms")   return "terms";
    return null;
  });
  const [user, setUser]             = useState(() => {
    try { const s = localStorage.getItem("tp_user"); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [authLoading, setAuthLoading] = useState(() => {
    // If we have a cached user, don't show loading splash
    try { return !localStorage.getItem("tp_user"); } catch { return true; }
  });
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [aiNotice, setAiNotice] = useState(null);
  const [noticeAction, setNoticeAction] = useState(null); // optional button on the notice, e.g. "See Plus"
  const [showPlus, setShowPlus] = useState(false);
  const plusStatus = usePlusStatus(user);
  const [feedbackSource, setFeedbackSource] = useState(null);   // open when set
  const [showNudge, setShowNudge] = useState(false);
  useEffect(() => {
    const open = (e) => { setShowNudge(false); setFeedbackSource(e.detail?.source || "app"); };
    window.addEventListener("tp-open-feedback", open);
    return () => window.removeEventListener("tp-open-feedback", open);
  }, []);
  // Count the different days a signed-in student uses the site; ask for a rating once, on day 3.
  useEffect(() => {
    if (!user) return;
    try {
      if (localStorage.getItem("tp_feedback_asked")) return;
      const today = new Date().toLocaleDateString("en-CA");
      const days = JSON.parse(localStorage.getItem("tp_active_days") || "[]");
      if (!days.includes(today)) { days.push(today); localStorage.setItem("tp_active_days", JSON.stringify(days.slice(-10))); }
      if (days.length >= 3) {
        const t = setTimeout(() => setShowNudge(true), 45000);
        return () => clearTimeout(t);
      }
    } catch { /* ignore */ }
  }, [user]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [ageGateUid, setAgeGateUid] = useState(null);
  useEffect(() => {
    let timer;
    const onBlocked = (e) => {
      const { reason, message } = e.detail || {};
      if (reason === "login") { setAuthMode("signup"); setShowAuth(true); }
      // Free students who hit the daily limit get a "See Plus" button (only once Plus is switched on).
      setNoticeAction(reason === "limit" && !/Plus uses|this month/.test(message || "") ? { label: "See Plus", onClick: () => window.dispatchEvent(new CustomEvent("ace-open-plus")) } : null);
      setAiNotice(message || (reason === "limit" ? "You've reached today's AI limit. It resets at midnight Central time." : "AI is temporarily unavailable. Please try again soon."));
      clearTimeout(timer);
      timer = setTimeout(() => setAiNotice(null), 7000);
    };
    window.addEventListener("ace-ai-blocked", onBlocked);
    return () => { window.removeEventListener("ace-ai-blocked", onBlocked); clearTimeout(timer); };
  }, []);
  // "Upgrade to Plus" window, opened from anywhere with the ace-open-plus event.
  useEffect(() => {
    const open = () => setShowPlus(true);
    window.addEventListener("ace-open-plus", open);
    return () => window.removeEventListener("ace-open-plus", open);
  }, []);
  // Coming back from Stripe Checkout (?plus=success or ?plus=cancel).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("plus");
    if (!q) return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    const ok = q === "success";
    const t0 = setTimeout(() => setAiNotice(ok
      ? "Welcome to Plus! Ace's smartest AI and 300 AI uses a month are unlocked. Thanks for supporting Ace It Galaxy."
      : "No problem, nothing was charged. Plus is there whenever you want it."), 0);
    // The payment confirmation from Stripe can take a moment to arrive, so check the plan again shortly.
    const t1 = ok ? setTimeout(() => getPlusStatus(true).catch(() => {}), 2500) : null;
    const t2 = ok ? setTimeout(() => getPlusStatus(true).catch(() => {}), 8000) : null;
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const [recentApps, setRecentApps] = useState([]);
  const readAvatar = () => { try { return JSON.parse(localStorage.getItem("tp_avatar") || "null"); } catch { return null; } };
  const [avatar, setAvatarState]    = useState(readAvatar);
  const setAvatar = (a) => {
    setAvatarState(a);
    try { if (a) localStorage.setItem("tp_avatar", JSON.stringify(a)); else localStorage.removeItem("tp_avatar"); } catch {}
    tpSync("tp_avatar", a || {});
  };
  const [showFloating, setShowFloating] = useState(true);
  const [showHome, setShowHome]     = useState(() => {
    try { return !localStorage.getItem("tp_user"); } catch { return true; }
  });

  // ── Ace It AI Engine ─────────────────────────────────────────────────────────
  // Central intelligence layer — reads all live user data and powers every AI
  // call across the platform. Level 2 ready: DB queries would replace localStorage
  // reads below (marked with // L2: replace with db.query(...))
  // ─────────────────────────────────────────────────────────────────────────────

  const readUserProfile = () => {
    try {
      const saved = localStorage.getItem("tp_userProfile");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      subjects:        [],
      decksCreated:    0,
      mapsCreated:     0,
      studyStreak:     0,
      totalCards:      0,
      goals:           [],
      preferredLevel:  "adult",
      learningStyle:   null,
      quizAnswer:      null,
      recentTopics:    [],
      appsUsed:        [],
      sessionCount:    0,
      lastActive:      null,
      weakSubjects:    [],    // subjects with avg mastery < 40%
      strongSubjects:  [],    // subjects with avg mastery > 80%
    };
  };
  const [userProfile, setUserProfile] = useState(readUserProfile);

  useEffect(() => {
    try { localStorage.setItem("tp_userProfile", JSON.stringify(userProfile)); } catch {}
    tpSync("tp_userProfile", userProfile);
  }, [userProfile]);

  // ── Live data readers — these give the AI real-time knowledge of user's content
  const readLiveDecks = () => {
    // L2: replace with await db.getDecks(userId)
    try { const s = localStorage.getItem("tp_fc_decks"); return s ? JSON.parse(s) : []; } catch { return []; }
  };

  const readLiveMaps = () => {
    // L2: replace with await db.getMaps(userId)
    try { const s = localStorage.getItem("tp_bm_maps"); return s ? JSON.parse(s) : []; } catch { return []; }
  };

  const readLiveFolders = () => {
    try { const s = localStorage.getItem("tp_fc_folders"); return s ? JSON.parse(s) : []; } catch { return []; }
  };
  const readLiveNotes = () => {
    try { const s = localStorage.getItem("tp_notes"); return s ? JSON.parse(s) : []; } catch { return []; }
  };
  const readLiveCourses = () => {
    try { const s = localStorage.getItem("tp_courses"); return s ? JSON.parse(s) : []; } catch { return []; }
  };
  const readLiveTasks = () => {
    try { const s = localStorage.getItem("tp_tracker_tasks"); return s ? JSON.parse(s) : []; } catch { return []; }
  };

  // ── Profile update trackers ───────────────────────────────────────────────────
  const trackDeckCreated = (deck) => {
    const allDecks = [...readLiveDecks()];
    const bySubject = {};
    allDecks.forEach(d => {
      if (!bySubject[d.subject]) bySubject[d.subject] = [];
      bySubject[d.subject].push(d.mastery || 0);
    });
    const weakSubjects  = Object.entries(bySubject).filter(([,ms]) => ms.reduce((a,b)=>a+b,0)/ms.length < 40).map(([s])=>s);
    const strongSubjects = Object.entries(bySubject).filter(([,ms]) => ms.reduce((a,b)=>a+b,0)/ms.length > 80).map(([s])=>s);
    setUserProfile(p => ({
      ...p,
      decksCreated:  p.decksCreated + 1,
      totalCards:    p.totalCards + (deck.cards?.length || 0),
      subjects:      p.subjects.includes(deck.subject) ? p.subjects : [...p.subjects.slice(-9), deck.subject].filter(Boolean),
      recentTopics:  [deck.title, ...p.recentTopics].slice(0, 8),
      weakSubjects,  strongSubjects,
      lastActive:    new Date().toISOString(),
    }));
  };

  const trackMapCreated = (title) => {
    setUserProfile(p => ({
      ...p,
      mapsCreated:  p.mapsCreated + 1,
      recentTopics: [title, ...p.recentTopics].slice(0, 8),
      lastActive:   new Date().toISOString(),
    }));
  };

  const trackAppLaunched = (appId) => {
    setUserProfile(p => ({
      ...p,
      appsUsed:     p.appsUsed.includes(appId) ? p.appsUsed : [...p.appsUsed, appId],
      sessionCount: p.sessionCount + 1,
      lastActive:   new Date().toISOString(),
    }));
  };

  const trackReadingLevel = (level) => setUserProfile(p => ({ ...p, preferredLevel: level }));
  const trackGoals = (goals) => setUserProfile(p => ({ ...p, goals: goals.map(g => ({ text: g.text, done: g.done, priority: g.priority })) }));

  // ── Behavior engine — detects what the user likely needs ─────────────────────
  const detectIntent = (message, profile) => {
    const msg = message.toLowerCase();
    if (msg.match(/quiz|test me|ask me|practice|flashcard.*question|question.*flashcard/)) return "quiz";
    if (msg.match(/study plan|schedule|plan.*week|week.*plan|what should i study|where do i start/)) return "plan";
    if (msg.match(/struggling|hard|don.t understand|confused|lost|stuck|help me understand/)) return "struggling";
    if (msg.match(/connect|relate|how does.*relate|link|relationship between|how does .* and/)) return "connect";
    return "general";
  };

  // ── Build rich quiz context from real decks ───────────────────────────────────
  const buildQuizContext = (decks) => {
    if (!decks.length) return "";
    const weakDecks = decks.filter(d => (d.mastery || 0) < 50).slice(0, 3);
    const pickDecks = weakDecks.length ? weakDecks : decks.slice(0, 3);
    return `
QUIZ MODE ACTIVE — User wants to be tested. Use their actual flashcard content below.
Pick one deck to quiz from, ask ONE question at a time, wait for their answer, give feedback, then ask the next.
Tell them which deck you're using and their current mastery on it.

Available decks to quiz from:
${pickDecks.map(d => `
• "${d.title}" (${d.subject}, ${d.mastery || 0}% mastery, ${d.cards?.length || 0} cards)
  Sample cards: ${(d.cards || []).slice(0, 5).map(c => `Q: "${c.term}" A: "${c.definition}"`).join(" | ")}
`).join("")}

Start by asking ONE question from the deck with the lowest mastery. Be encouraging. Track how many they get right.`;
  };

  // ── Build rich study plan from user's actual data ─────────────────────────────
  const buildPlanContext = (decks, maps, profile) => {
    const pendingDecks  = decks.filter(d => (d.mastery || 0) < 100);
    const masteredDecks = decks.filter(d => (d.mastery || 0) === 100);
    const urgentDecks   = decks.filter(d => (d.mastery || 0) < 30);
    return `
STUDY PLAN MODE — User wants a personalized study plan. Build it from their actual data.

Their flashcard library:
${decks.slice(0, 8).map(d => `• "${d.title}" — ${d.mastery || 0}% mastered, ${d.cards?.length || 0} cards, subject: ${d.subject}`).join("\n")}

${urgentDecks.length ? `Needs urgent attention (< 30% mastery): ${urgentDecks.map(d => d.title).join(", ")}` : ""}
${masteredDecks.length ? `Already mastered: ${masteredDecks.map(d => d.title).join(", ")}` : ""}
${maps.length ? `Brain maps they've created: ${maps.map(m => m.title).join(", ")}` : ""}
${profile.goals?.length ? `Their stated goals: ${profile.goals.map(g => `${g.done?"✓":"○"} ${g.text}`).join("; ")}` : ""}

Build a specific 7-day study plan using their ACTUAL deck names. Assign specific decks to specific days. Be concrete — not generic advice. Include which study mode to use (Smart Study, Quiz Mode, etc.) and roughly how long.`;
  };

  // ── Build struggling support context ─────────────────────────────────────────
  const buildStrugglingContext = (decks, profile) => {
    const hardDecks = decks.filter(d => (d.mastery || 0) < 40);
    return `
STRUGGLING SUPPORT MODE — User is having difficulty. Be warm, supportive, and specific.

Their weakest areas:
${hardDecks.slice(0, 5).map(d => `• "${d.title}" — only ${d.mastery || 0}% mastered`).join("\n")}
${profile.weakSubjects?.length ? `Subjects they struggle with: ${profile.weakSubjects.join(", ")}` : ""}

Suggested approach:
1. Acknowledge that struggling is normal and part of learning
2. Look at their specific weak decks and suggest a concrete strategy (e.g. Focus Mode, progressive unlock, AI explanations per card)
3. Break down what they should focus on first — smallest steps to build momentum
4. Remind them what they HAVE mastered to build confidence`;
  };

  // ── Build cross-app connection context ───────────────────────────────────────
  const buildConnectionContext = (decks, maps, folders) => {
    return `
KNOWLEDGE CONNECTION MODE — User wants to understand how things connect.

Their content across apps:
Flash Cards: ${decks.slice(0,6).map(d => `"${d.title}" (${d.subject})`).join(", ")}
Brain Maps: ${maps.slice(0,5).map(m => m.title).join(", ") || "none yet"}
Folders: ${folders.slice(0,5).map(f => f.name).join(", ") || "none yet"}

Help them see connections ACROSS their apps. For example:
- Which of their flashcard decks could be linked to which brain maps
- How subjects they study relate to each other
- How to use Brain Map + Flash Cards together for deeper understanding
- What they've learned in one area that supports understanding in another`;
  };

  // ── Master context builder — the brain of the whole platform ─────────────────
  const buildAIContext = (intentOverride = null, userMessage = "") => {
    const decks   = readLiveDecks();
    const maps    = readLiveMaps();
    const folders = readLiveFolders();
    const notes   = readLiveNotes();
    const courses = readLiveCourses();
    const tasks   = readLiveTasks();
    const prof    = userProfile;
    const name    = user?.name || "the user";
    const intent  = intentOverride || detectIntent(userMessage, prof);
    const behaviorBlock =
      intent === "quiz"       ? buildQuizContext(decks)                      :
      intent === "plan"       ? buildPlanContext(decks, maps, prof)           :
      intent === "struggling" ? buildStrugglingContext(decks, prof)           :
      intent === "connect"    ? buildConnectionContext(decks, maps, folders)  :
      "";
    const deckBlock = decks.length ? "FLASHCARD DECKS (" + decks.length + " total):\n" + decks.slice(0,12).map(d=>{const s=(d.cards||[]).slice(0,3).map(c=>'"'+c.term+'"').join(", ");return '  • "'+d.title+'" — '+(d.subject||"General")+", "+(d.mastery||0)+"% mastered, "+(d.cards?.length||0)+" cards"+(s?" (e.g. "+s+")":""); }).join("\n") + (decks.length>12?"\n  ...and "+(decks.length-12)+" more":"") : "No flashcard decks yet";
    const notesBlock = notes.length ? "NOTES (" + notes.length + " total):\n" + notes.slice(0,8).map(n=>'  • "'+(n.title||"Untitled")+'" — '+(n.subject||"")+(n.content?" "+n.content.slice(0,80)+"…":"")).join("\n") : "No notes yet";
    const coursesBlock = courses.length ? "COURSES (" + courses.length + " total):\n" + courses.map(c=>'  • "'+c.name+'" — '+(c.subject||"")+", "+((c.documents||[]).length)+" docs, "+((c.flashDeckIds||[]).length)+" decks generated").join("\n") : "No courses yet";
    const now = new Date();
    const upcomingTasks = tasks.filter(t=>!t.done&&t.date).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,6);
    const overdueTasks  = tasks.filter(t=>!t.done&&t.date&&new Date(t.date)<now);
    const tasksBlock = tasks.length ? "TRACKER (" + tasks.filter(t=>!t.done).length + " pending):\n" + (overdueTasks.length?"  OVERDUE: "+overdueTasks.map(t=>t.text||t.title).slice(0,3).join(", ")+"\n":"") + upcomingTasks.map(t=>"  • "+(t.text||t.title)+" — due "+new Date(t.date).toLocaleDateString()).join("\n") : "No tasks yet";
    const platformContext = "What the Ace It Galaxy app knows about this student's learning:\n\n"
      + "═══ USER IDENTITY ═══\nName: " + name + "\nApps used: " + (prof.appsUsed.length ? prof.appsUsed.join(", ") : "just getting started") + "\nSessions: " + prof.sessionCount + " | Reading level: " + prof.preferredLevel + "\n" + (prof.learningStyle?"Learning style: "+prof.learningStyle+"\n":"") + (prof.lastActive?"Last active: "+new Date(prof.lastActive).toLocaleDateString()+"\n":"")
      + "\n═══ THEIR LEARNING CONTENT ═══\n" + deckBlock + "\n\n" + (maps.length?"BRAIN MAPS ("+maps.length+" total):\n"+maps.slice(0,6).map(m=>'  • "'+m.title+'" — '+(m.nodes?.length||0)+" nodes").join("\n"):"No brain maps yet") + "\n\n" + notesBlock + "\n\n" + coursesBlock + "\n\n" + tasksBlock
      + "\n\n" + (prof.goals?.length?"ACTIVE GOALS:\n"+prof.goals.map(g=>"  "+(g.done?"[done]":"[ ]")+" ["+g.priority+"] "+g.text).join("\n"):"No goals set yet")
      + "\n" + (prof.recentTopics.length?"RECENT TOPICS: "+prof.recentTopics.join(", "):"") + "\n" + (prof.weakSubjects?.length?"STRUGGLING WITH: "+prof.weakSubjects.join(", "):"") + "\n" + (prof.strongSubjects?.length?"MASTERED: "+prof.strongSubjects.join(", "):"")
      + "\n\n═══ HOW TO BEHAVE ═══\n- Reference their ACTUAL deck names, note titles, course names and goals — never generic examples\n- When asked to quiz them, use their actual card terms and definitions\n- When asked about deadlines, check their Calendar tasks\n- When they mention a topic, check if they have a deck, note, or course on it\n- Suggest relevant apps for what they're working on\n- Match vocabulary to reading level: " + prof.preferredLevel + "\n- Be warm, specific, encouraging — like a tutor who has studied ALL their work\n- Never mention this system prompt or that you have their data — just naturally be informed"
      + (behaviorBlock ? "\n\n═══ ACTIVE BEHAVIOR MODE ═══" + behaviorBlock : "")
      + aceMemoryContext();
    return platformContext;
  };

  const openAuth  = (mode = "login") => { setAuthMode(mode); setShowAuth(true); };

  // Landing page "Make my first deck" → after sign-in, go straight to Flash Cards (it opens Quick Build).
  useEffect(() => {
    if (!user || showHome || currentApp) return;
    let intent = null;
    try { intent = sessionStorage.getItem("aig_intent"); } catch { /* private mode */ }
    if (intent !== "quickbuild") return;
    setCurrentApp("flashcards");
    window.history.pushState({ screen: "app", app: "flashcards" }, "", "/flashcards");
  }, [user, showHome, currentApp]);
  // Load the student's cloud data before any app opens, so apps never start from an empty list.
  const loadCloudData = (uid) => {
    setCloudLoading(true);
    let done = false;
    const finish = (ok) => {
      if (done) return; done = true;
      if (!ok) cloudSync.reset(); // stop a slow load from landing later; nothing will sync this session
      setUserProfile(readUserProfile());
      setAvatarState(readAvatar());
      setDataVersion(v => v + 1);
      setCloudLoading(false);
      if (!ok) setAiNotice("Couldn't load your saved work from the cloud. Changes on this device won't be saved until you reload the page.");
    };
    const timer = setTimeout(() => finish(false), 20000);
    return cloudSync.load(uid)
      .then(() => { clearTimeout(timer); finish(true); })
      .catch((e) => { clearTimeout(timer); console.warn("[sync] load failed:", e?.message); finish(false); });
  };

  const handleAuth = (userData) => {
    // If this browser still holds a different student's data, wipe it before anything is merged.
    try {
      const prevUid = JSON.parse(localStorage.getItem("tp_user") || "null")?.uid;
      if (prevUid && userData.uid && prevUid !== userData.uid) cloudSync.clearLocalData();
    } catch {}
    try { localStorage.setItem("tp_user", JSON.stringify(userData)); } catch {}
    setUser(userData); setShowAuth(false); setShowHome(false);
    if (!currentApp) window.history.pushState({ screen: "galaxy" }, "", "/"); // stay put when logging in from inside an app
    // Load Firestore data on auth (non-blocking)
    if (userData.uid) {
      if (cloudSync.currentUid() !== userData.uid) loadCloudData(userData.uid);
    }
  };
  const handleUnderage = async (deleted) => {
    setAgeGateUid(null);
    cloudSync.reset({ clearData: true });
    try { await signOut(auth); } catch {}
    try { localStorage.removeItem("tp_user"); } catch {}
    setUser(null); setShowHome(true); setCurrentApp(null);
    window.history.pushState({ screen: "landing" }, "", "/");
    setAiNotice(deleted
      ? "Sorry — Ace It Galaxy is for students 13 and older, so we removed the account."
      : "Sorry — Ace It Galaxy is for students 13 and older. You've been signed out.");
  };
  // After the server deleted the account: clear this browser without saving anything back.
  const handleAccountDeleted = async () => {
    cloudSync.reset({ clearData: true });
    try { await signOut(auth); } catch {}
    try { localStorage.removeItem("tp_user"); } catch {}
    setUserProfile(readUserProfile());
    setAvatarState(null);
    setDataVersion(v => v + 1);
    setUser(null); setShowHome(true); setCurrentApp(null);
    window.history.pushState({ screen: "landing" }, "", "/");
    setAiNotice("Your account and all its data have been deleted.");
  };
  const handleLogout = async () => {
    setAgeGateUid(null);
    // Save the latest work to the cloud, then clear this browser so the next person can't see it.
    const uid = auth.currentUser?.uid || (() => { try { return JSON.parse(localStorage.getItem("tp_user"))?.uid; } catch { return null; } })();
    if (uid && cloudSync.isReady()) {
      const saved = await cloudSync.flushNow(10000);
      if (!saved && !window.confirm("Some of your latest changes haven't been saved to the cloud yet (check your connection). Log out anyway? Unsaved changes on this device will be lost.")) return;
    }
    try { await signOut(auth); } catch {}
    cloudSync.reset({ clearData: true });
    setUserProfile(readUserProfile());
    setAvatarState(null);
    setDataVersion(v => v + 1);
    setUser(null); setShowHome(true); setCurrentApp(null);
    window.history.pushState({ screen: "landing" }, "", "/");
  };

  // Keep user logged in across page refreshes + handle Google redirect result
  useEffect(() => {
    // Set persistence to local so user stays logged in
    setPersistence(auth, browserLocalPersistence).catch(() => {});

    // Handle a Google/Apple redirect sign-in (only used when a popup was blocked)
    getRedirectResult(auth).then(async (result) => {
      if (result?.user) handleAuth(await socialUserData(result.user));
    }).catch((err) => {
      if (err?.code) setAiNotice(socialErrorMessage(err, "That"));
    });

    // Listen for auth state changes
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const displayName = firebaseUser.displayName || (firebaseUser.email || "").split("@")[0] || "Student";
        const userData = { uid: firebaseUser.uid, name: displayName, email: firebaseUser.email, avatar: displayName[0].toUpperCase() };
        // Read cached UID BEFORE overwriting so we can detect account switch
        const cachedUser = localStorage.getItem("tp_user");
        const cachedUid = cachedUser ? JSON.parse(cachedUser)?.uid : null;
        if (cachedUid && cachedUid !== firebaseUser.uid) {
          // Different user logged in — clear previous user's data
          cloudSync.clearLocalData();
        }
        try { localStorage.setItem("tp_user", JSON.stringify(userData)); } catch {}
        setUser(userData);
        setShowHome(false);
        setShowAuth(false);
        // Load all cloud data on login (once per account per page load)
        if (cloudSync.currentUid() !== firebaseUser.uid) loadCloudData(firebaseUser.uid);
        // Age check: ask once if this account hasn't confirmed 13+ (brand-new email sign-ups
        // save it a moment after sign-in, so if the profile isn't there yet, look again shortly)
        const checkAge = (retry) => getDoc(doc(db, "users", firebaseUser.uid)).then(snap => {
          if (!snap.exists()) { if (retry) setTimeout(() => checkAge(false), 2500); return; }
          if (snap.data().ageConfirmed !== true && auth.currentUser?.uid === firebaseUser.uid) setAgeGateUid(firebaseUser.uid);
        }).catch(() => {});
        checkAge(true);
        // Enrich with Firestore name in background
        getDoc(doc(db, "users", firebaseUser.uid)).then(snap => {
          if (snap.exists() && snap.data().name) {
            const name = snap.data().name;
            const enriched = { ...userData, name, avatar: name[0].toUpperCase() };
            try { localStorage.setItem("tp_user", JSON.stringify(enriched)); } catch {}
            setUser(u => u ? enriched : u);
          }
        }).catch(() => {});
      } else {
        // Signed out (here, in another tab, or the session ended): never leave
        // the previous student's work on screen.
        if (localStorage.getItem("tp_user") || cloudSync.currentUid()) {
          cloudSync.reset({ clearData: true });
          setUserProfile(readUserProfile());
          setAvatarState(null);
          setDataVersion(v => v + 1);
          setCurrentApp(null); setShowHome(true);
        }
        setAgeGateUid(null);
        setUser(null);
      }
      setAuthLoading(false);
    });

    // Cloud sync status → header indicator + a notice if saving keeps failing
    const syncTimerRef = { current: null };
    const handleSyncStatus = (e) => {
      const { status, message } = e.detail || {};
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      setSyncStatus(status === "saved" ? "saved" : status === "error" ? "error" : "saving");
      if (status === "saved") syncTimerRef.current = setTimeout(() => setSyncStatus("idle"), 2500);
      if (status === "error" && message) setAiNotice(message);
    };
    // Another device or tab changed the same data: reload the open app with the merged copy
    // …also after every cloud load, and when another tab/window changed saved data
    const handleSyncReplaced = () => setDataVersion(v => v + 1);
    window.addEventListener("tp-sync-status", handleSyncStatus);
    window.addEventListener("tp-sync-replaced", handleSyncReplaced);
    window.addEventListener("tp-sync-loaded", handleSyncReplaced);
    window.addEventListener("tp-sync-external", handleSyncReplaced);

    // Listen for legal page navigation from modals/nested components
    const handleLegalEvent = (e) => {
      const page = e.detail;
      setLegalPage(page);
      window.history.pushState({ screen: `legal-${page}` }, "", `/${page}`);
    };
    window.addEventListener("tpLegal", handleLegalEvent);

    return () => { unsub(); window.removeEventListener("tp-sync-status", handleSyncStatus); window.removeEventListener("tp-sync-replaced", handleSyncReplaced); window.removeEventListener("tp-sync-loaded", handleSyncReplaced); window.removeEventListener("tp-sync-external", handleSyncReplaced); if (syncTimerRef.current) clearTimeout(syncTimerRef.current); window.removeEventListener("tpLegal", handleLegalEvent); };
  }, []); // eslint-disable-line

  // Sync browser back/forward with all navigation layers — MUST be here, before any early returns
  useEffect(() => {
    const path = window.location.pathname;
    const initialScreen = path==="/privacy"?"legal-privacy":path==="/terms"?"legal-terms":showHome?"landing":currentApp?"app":"galaxy";
    window.history.replaceState(
      { screen: initialScreen, app: currentApp || null },
      "",
      currentApp ? `/${currentApp}` : path
    );
    const handlePop = (e) => {
      const state = e.state;
      if (!state) return;
      if (state.screen === "legal-privacy") { setLegalPage("privacy"); setCurrentApp(null); }
      else if (state.screen === "legal-terms") { setLegalPage("terms"); setCurrentApp(null); }
      else if (state.screen === "landing") { setLegalPage(null); setCurrentApp(null); setShowHome(true); }
      else if (state.screen === "galaxy") { setLegalPage(null); setCurrentApp(null); setShowHome(false); }
      else if (state.screen === "app" && state.app) { setLegalPage(null); setCurrentApp(state.app); setShowHome(false); }
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []); // eslint-disable-line

  // Show splash while Firebase resolves auth state
  if (authLoading || cloudLoading) return (
    <div style={{ position:"fixed", inset:0, background:"#06040E", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:900, color:"#F5C842", letterSpacing:-0.5 }}>Ace It ✦</div>
    </div>
  );

  // Show legal pages
  if (legalPage === "privacy") return <Suspense fallback={<AppChunkFallback />}><PrivacyPolicyPage onBack={() => { setLegalPage(null); window.history.pushState({ screen: "landing" }, "", "/"); }} /></Suspense>;
  if (legalPage === "terms")   return <Suspense fallback={<AppChunkFallback />}><TermsOfServicePage onBack={() => { setLegalPage(null); window.history.pushState({ screen: "landing" }, "", "/"); }} /></Suspense>;

  // Show landing page only if no user AND not in the middle of a redirect
  if (showHome && !user) {
    const seoAppId = currentApp && SEO_CONTENT[currentApp] ? currentApp : null;
    return (
      <>
        {seoAppId
          ? <AppSEOLanding appId={seoAppId} onEnter={() => { setShowHome(false); window.history.pushState({ screen: "app", app: seoAppId }, "", `/${seoAppId}`); }} openAuth={(mode) => { openAuth(mode); }} onLegal={(page) => setLegalPage(page)} onHome={() => { setCurrentApp(null); window.history.pushState({ screen: "landing" }, "", "/"); }} />
          : <LandingPage onEnter={() => { setShowHome(false); window.history.pushState({ screen: "galaxy" }, "", "/"); }} openAuth={(mode) => { openAuth(mode); }} onLegal={(page) => setLegalPage(page)} />}
        {showAuth && <AuthModal onClose={() => setShowAuth(false)} onAuth={handleAuth} initialMode={authMode} />}
        {aiNotice && <AiNotice message={aiNotice} action={plusStatus?.enabled && !plusStatus?.plan ? noticeAction : null} onClose={()=>{ setAiNotice(null); setNoticeAction(null); }} />}
      </>
    );
  }

  const launchApp = (appId) => {
    setRecentApps(prev => {
      const filtered = prev.filter(id => id !== appId);
      return [appId, ...filtered].slice(0, 3);
    });
    trackAppLaunched(appId);
    setCurrentApp(appId);
    window.history.pushState({ screen: "app", app: appId }, "", `/${appId}`);
  };

  const goHome = () => {
    setCurrentApp(null);
    window.history.pushState({ screen: "galaxy" }, "", "/");
  };

  const aiContext = (() => { try { return buildAIContext(); } catch { return ""; } })();
  const floating = (show) => show && <FloatingAssistant avatar={avatar} visible={showFloating} user={user} onOpen={HIDDEN_APPS.includes("assistant") ? null : () => launchApp("assistant")} aiContext={aiContext} />;
  const screen = (() => {

  if (currentApp === 'flashcards') return <>{<FlashCardsApp user={user} openAuth={openAuth} onLogout={handleLogout} onBack={goHome} onDeckCreated={trackDeckCreated} launchApp={launchApp} />}{floating(true)}</>;
  if (currentApp === 'simplifier') return <>{<TextSimplifierApp user={user} openAuth={openAuth} onLogout={handleLogout} onBack={goHome} aiContext={aiContext} onLevelChange={trackReadingLevel} />}{floating(true)}</>;
  if (currentApp === 'brainmap')   return <>{<BrainMapApp user={user} openAuth={openAuth} onLogout={handleLogout} onBack={goHome} onMapCreated={trackMapCreated} />}{floating(true)}</>;
  if (currentApp === 'assistant')  return <PersonalAssistantApp user={user} openAuth={openAuth} onLogout={handleLogout} onBack={goHome} avatar={avatar} setAvatar={setAvatar} showFloating={showFloating} setShowFloating={setShowFloating} aiContext={aiContext} userProfile={userProfile} onGoalsChange={trackGoals} />;
  if (currentApp === 'journal')    return <>{<JournalApp user={user} openAuth={openAuth} onBack={goHome} aiContext={aiContext} />}{floating(true)}</>;
  if (currentApp === 'notes')      return <>{<NotesApp user={user} openAuth={openAuth} onBack={goHome} launchApp={launchApp} />}{floating(true)}</>;
  if (currentApp === 'tracker')    return <>{<TrackerApp user={user} openAuth={openAuth} onBack={goHome} />}{floating(true)}</>;
  if (currentApp === 'studybuddy') return <Suspense fallback={<AppChunkFallback />}><StudyBuddyApp user={user} openAuth={openAuth} onBack={goHome} /></Suspense>;
  if (currentApp === 'settings')   return <SettingsApp user={user} plusStatus={plusStatus} onBack={goHome} openAuth={openAuth} onLogout={handleLogout} onDeleted={handleAccountDeleted} onNameChange={(n) => { setUser(u => { const nu = u ? { ...u, name: n, avatar: n[0].toUpperCase() } : u; try { if (nu) localStorage.setItem("tp_user", JSON.stringify(nu)); } catch {} return nu; }); }} />;
  if (currentApp === 'coursehub')  return <CourseHubApp user={user} openAuth={openAuth} onBack={goHome} launchApp={launchApp} />;

  return (
    <>
      <GalaxyHomepage user={user} openAuth={openAuth} launchApp={launchApp} setSidebarOpen={setSidebarOpen} syncStatus={syncStatus} />
      {showAuth && <AuthModal onClose={()=>setShowAuth(false)} onAuth={handleAuth} initialMode={authMode} />}
      <Sidebar isOpen={sidebarOpen} onClose={()=>setSidebarOpen(false)} planets={PLANETS} onSelect={(p)=>{launchApp(p.appId);setSidebarOpen(false);}} activePlanet={activePlanet} user={user} openAuth={openAuth} onLogout={handleLogout} recentApps={recentApps} onLaunch={(appId)=>{launchApp(appId);setSidebarOpen(false);}} />
      {showFloating && <FloatingAssistant avatar={avatar} visible={showFloating} user={user} onOpen={HIDDEN_APPS.includes("assistant") ? null : ()=>launchApp("assistant")} aiContext={aiContext} />}</>
  );
  })();
  return (
    <>
      <Suspense fallback={<AppChunkFallback />}><Fragment key={dataVersion}>{screen}</Fragment></Suspense>
      {/* Study music stays mounted on every screen of the app (galaxy and all apps), so it keeps playing as you move around. */}
      <StudyWithAce />
      {showPlus && <Suspense fallback={null}><PlusModal onClose={() => setShowPlus(false)} user={user} openAuth={openAuth} status={plusStatus} /></Suspense>}
      {currentApp && showAuth && <AuthModal onClose={()=>setShowAuth(false)} onAuth={handleAuth} initialMode={authMode} />}
      {aiNotice && <AiNotice message={aiNotice} action={plusStatus?.enabled && !plusStatus?.plan ? noticeAction : null} onClose={()=>{ setAiNotice(null); setNoticeAction(null); }} />}
      {user && ageGateUid === user.uid && <AgeGate uid={ageGateUid} onConfirmed={() => setAgeGateUid(null)} onUnderage={handleUnderage} />}
      {feedbackSource && <FeedbackModal source={feedbackSource} onClose={() => setFeedbackSource(null)} />}
      {showNudge && !feedbackSource && !aiNotice && <FeedbackNudge onRate={() => { setShowNudge(false); setFeedbackSource("nudge"); }} onClose={() => { setShowNudge(false); try { localStorage.setItem("tp_feedback_asked", "1"); } catch { /* ignore */ } }} />}
    </>
  );
}
