// "Check my deck": free quality checks, plus an optional AI pass for missing topics and weak cards.
import { useState, useEffect, useRef } from "react";
import { reviewDeck } from "../study/ai.js";
import { checkDeck, usableCards } from "../study/engine.js";
import { btnDark, btnLight } from "./fcStyles.js";

const box = { background:"#fff", border:"1px solid #ECEAE4", borderRadius:16, padding:"20px 22px" };
const heading = { fontSize:11, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", color:"#6B675F", margin:"18px 0 8px" };

function Row({ checked, onChange, title, body, why, old }) {
  return (
    <label style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"10px 12px", border:"1px solid #ECEAE4", borderRadius:10, cursor:"pointer" }}>
      <input type="checkbox" checked={checked} onChange={onChange} style={{ marginTop:3 }} />
      <span style={{ minWidth:0, overflowWrap:"anywhere" }}>
        {old && <span style={{ display:"block", fontSize:12, color:"#7A766E", textDecoration:"line-through" }}>{old}</span>}
        <span style={{ display:"block", fontSize:13.5, fontWeight:700, color:"#1A1814" }}>{title}</span>
        <span style={{ display:"block", fontSize:12.5, color:"#5A5752", lineHeight:1.5 }}>{body}</span>
        {why && <span style={{ display:"block", fontSize:11.5, color:"#7A766E", marginTop:2 }}>{why}</span>}
      </span>
    </label>
  );
}

export default function DeckCheck({ deck, onApply, onClose }) {
  const issues = checkDeck(deck.cards);
  const [outline, setOutline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [pick, setPick] = useState(new Set());
  const [applied, setApplied] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const run = async () => {
    setBusy(true); setError(""); setApplied("");
    try {
      const out = await reviewDeck(deck, outline.trim());
      if (!alive.current) return;
      setResult(out);
      setPick(new Set(out.missing.map((_, i) => `m${i}`)));   // fixes change your cards, so you tick those yourself
    } catch (e) { if (alive.current) setError(e.message); }
    if (alive.current) setBusy(false);
  };
  const toggle = (k) => setPick(p => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const apply = () => {
    const fixes = new Map(result.fixes.filter((_, i) => pick.has(`f${i}`)).map(f => [f.id, f]));
    const base = Math.max(Date.now(), ...deck.cards.map(c => Number(c.id) || 0));
    const added = result.missing.filter((_, i) => pick.has(`m${i}`)).map((m, i) => ({ id: base + i + 1, term: String(m.term), definition: String(m.definition) }));
    const next = deck.cards.map(c => fixes.has(c.id) ? { ...c, term: fixes.get(c.id).term, definition: fixes.get(c.id).definition, why: undefined } : c);
    onApply([...next, ...added]);
    setResult(null); setPick(new Set());
    setApplied([added.length && `added ${added.length} card${added.length !== 1 ? "s" : ""}`, fixes.size && `updated ${fixes.size}`].filter(Boolean).join(" and "));
  };

  const nothing = result && !result.missing.length && !result.fixes.length;

  return (
    <div className="fc-fade-in" style={{ ...box, marginBottom:24 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10 }}>
        <div style={{ fontSize:17, fontWeight:800, color:"#1A1814" }}>Deck check</div>
        <button type="button" onClick={onClose} aria-label="Close deck check" style={{ background:"none", border:"none", fontSize:18, color:"#6B675F", cursor:"pointer" }}>✕</button>
      </div>

      <div style={heading}>Quick check</div>
      {issues.length === 0 ? <div style={{ fontSize:13.5, color:"#1E8A62", fontWeight:600 }}>✓ No problems found in your {usableCards(deck.cards).length} cards.</div> : (
        <div style={{ display:"flex", flexDirection:"column", gap:6, maxHeight:220, overflowY:"auto" }}>
          {issues.map((i, n) => (
            <div key={n} style={{ fontSize:13, color:"#5A5752", lineHeight:1.5, background:"#F7F6F2", borderRadius:8, padding:"8px 12px", overflowWrap:"anywhere" }}>
              <strong style={{ color:"#1A1814" }}>Card {i.n}, {i.term}:</strong> {i.message}
            </div>
          ))}
        </div>
      )}
      {issues.length > 0 && <div style={{ fontSize:12, color:"#7A766E", marginTop:6 }}>Fix these with “Edit deck”.</div>}

      <div style={heading}>What's missing?</div>
      <textarea value={outline} onChange={e => setOutline(e.target.value)} rows={3} maxLength={6000}
        placeholder="Optional: paste your syllabus, study guide or the topics on the test"
        style={{ width:"100%", boxSizing:"border-box", padding:"11px 12px", borderRadius:10, border:"1.5px solid #ECEAE4", fontSize:14, color:"#1A1814", background:"#fff", fontFamily:"'DM Sans',sans-serif", resize:"vertical" }} />
      <div style={{ marginTop:8 }}>
        <button type="button" onClick={run} disabled={busy} style={{ ...btnDark, opacity: busy ? 0.6 : 1 }}>{busy ? "Checking…" : "Check with AI (1 AI use)"}</button>
      </div>
      {error && <div role="alert" style={{ fontSize:13, color:"#B42318", marginTop:10 }}>{error}</div>}
      {applied && <div role="status" style={{ fontSize:13, color:"#1E8A62", fontWeight:600, marginTop:10 }}>✓ Done: {applied}.</div>}
      {nothing && <div role="status" style={{ fontSize:13.5, color:"#1E8A62", fontWeight:600, marginTop:12 }}>✓ The AI didn't find anything to add or fix.</div>}

      {result && !nothing && (
        <>
          {result.missing.length > 0 && <>
            <div style={heading}>Might be missing</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {result.missing.map((m, i) => <Row key={i} checked={pick.has(`m${i}`)} onChange={() => toggle(`m${i}`)} title={m.term} body={m.definition} why={m.why} />)}
            </div>
          </>}
          {result.fixes.length > 0 && <>
            <div style={heading}>Suggested fixes (tick the ones you want)</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {result.fixes.map((f, i) => <Row key={i} checked={pick.has(`f${i}`)} onChange={() => toggle(`f${i}`)} old={`${f.before.term}: ${f.before.definition}`} title={f.term} body={f.definition} why={f.why} />)}
            </div>
          </>}
          <div style={{ fontSize:12, color:"#7A766E", margin:"10px 0" }}>AI can be wrong. Check new facts against your notes.</div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <button type="button" onClick={apply} disabled={!pick.size} style={{ ...btnDark, opacity: pick.size ? 1 : 0.45 }}>Apply {pick.size} selected</button>
            <button type="button" onClick={() => setResult(null)} style={btnLight}>Dismiss</button>
          </div>
        </>
      )}
    </div>
  );
}
