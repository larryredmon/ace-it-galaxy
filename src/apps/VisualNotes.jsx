// Visual Notes editor: a one-page illustrated study sheet (panels, icons, a step flow,
// a key takeaway and myth vs. reality). Students can build it from scratch or have Ace fill it.
import { useState } from "react";
import { Icon, aiFetch } from "../shared.jsx";
import { VN_COLORS, VN_ICONS, vnId, sheetPrompt, parseSheet, deckToNotes } from "../visualNotesKit";

const INK = "#1A1814", MUTED = "#5F5B53";

// Text that turns editable in Edit mode. Commits on blur so typing never jumps the cursor.
function Txt({ value, onChange, editing, placeholder, style, tag = "div" }) {
  const T = tag;
  if (!editing) return value ? <T style={style}>{value}</T> : null;
  return (
    <T contentEditable suppressContentEditableWarning role="textbox" aria-label={placeholder} data-ph={placeholder}
      className="vn-edit" style={{ ...style, outline: "none", minWidth: 24 }}
      onBlur={(e) => { const v = e.currentTarget.innerText.replace(/\s+/g, " ").trim(); if (v !== value) onChange(v); }}
      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); } }}>{value}</T>
  );
}

function IconBubble({ icon, color, size = 34, editing, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <button type="button" aria-label={editing ? "Change picture" : icon} disabled={!editing} onClick={() => setOpen((o) => !o)}
        style={{ width: size, height: size, borderRadius: "50%", border: editing ? `1.5px dashed ${color}` : "none", background: color + "1F", color, display: "flex", alignItems: "center", justifyContent: "center", cursor: editing ? "pointer" : "default", padding: 0 }}>
        <Icon name={icon} size={size * 0.55} color={color} strokeWidth={2} />
      </button>
      {open && editing && (
        <div onMouseLeave={() => setOpen(false)} style={{ position: "absolute", zIndex: 20, top: size + 6, left: 0, width: 236, background: "#fff", border: "1px solid #E5E2DA", borderRadius: 12, boxShadow: "0 12px 30px rgba(0,0,0,0.15)", padding: 8, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 4 }}>
          {VN_ICONS.map((ic) => (
            <button key={ic} type="button" aria-label={ic} onClick={() => { onPick(ic); setOpen(false); }}
              style={{ width: 32, height: 32, borderRadius: 8, border: ic === icon ? `1.5px solid ${color}` : "1px solid transparent", background: ic === icon ? color + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name={ic} size={16} color={INK} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const smallBtn = (color) => ({ background: "none", border: `1px dashed ${color}88`, color, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" });
const xBtn = { background: "none", border: "none", color: "#A09A8E", cursor: "pointer", fontSize: 14, padding: 2, lineHeight: 1 };

export default function VisualNotes({ note, onChange, onBack, decks = [], onDelete }) {
  const sheet = note.sheet;
  const [editing, setEditing] = useState(!!note.startEditing);
  const [aceOpen, setAceOpen] = useState(!!note.openAce);
  const [topic, setTopic] = useState(note.title || "");
  const [notes, setNotes] = useState("");
  const [deckId, setDeckId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const set = (patch) => onChange({ ...sheet, ...patch });
  const setSection = (id, patch) => set({ sections: sheet.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const setItem = (sid, iid, patch) => setSection(sid, { items: sheet.sections.find((s) => s.id === sid).items.map((i) => (i.id === iid ? { ...i, ...patch } : i)) });
  const setStep = (iid, patch) => set({ flow: { ...sheet.flow, steps: sheet.flow.steps.map((i) => (i.id === iid ? { ...i, ...patch } : i)) } });

  const askAce = async () => {
    const deck = decks.find((d) => d.id === deckId);
    const material = [notes.trim(), deck ? deckToNotes(deck) : ""].filter(Boolean).join("\n\n");
    if (!topic.trim() && !material) { setErr("Add a topic, paste your notes, or pick a deck."); return; }
    setBusy(true); setErr("");
    try {
      const res = await aiFetch("/api/claude", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_tokens: 2500, messages: [{ role: "user", content: sheetPrompt(topic.trim(), material) }] }) });
      if ([401, 429, 503].includes(res.status)) { setBusy(false); return; } // the site already shows a sign-in / limit notice
      if (!res.ok) throw new Error("ai");
      const data = await res.json();
      const next = parseSheet(data.content?.find((b) => b.type === "text")?.text);
      onChange(next, next.title);
      setAceOpen(false); setEditing(false);
    } catch { setErr("Ace couldn't make this sheet. Try again, or shorten your notes."); }
    setBusy(false);
  };

  const flowColor = "#F59E0B";
  return (
    <div className="vn-page" style={{ fontFamily: "'DM Sans', sans-serif", background: "#F7F6F2", minHeight: "100vh", color: INK }}>
      <style>{`
        .vn-edit:empty:before { content: attr(data-ph); color: #B5AFA3; }
        .vn-edit { border-radius: 4px; box-shadow: 0 0 0 1px rgba(0,0,0,0.06); }
        .vn-edit:focus { box-shadow: 0 0 0 2px #F0A8C0; background: #fff; }
        @media print {
          body * { visibility: hidden !important; }
          .vn-sheet, .vn-sheet * { visibility: visible !important; }
          .vn-sheet { position: absolute; left: 0; top: 0; width: 100%; border: none !important; box-shadow: none !important; }
          .vn-noprint { display: none !important; }
        }`}</style>

      {/* Toolbar */}
      <div className="vn-noprint" style={{ position: "sticky", top: 0, zIndex: 30, background: "rgba(247,246,242,0.96)", borderBottom: "1px solid #ECEAE4", padding: "10px 16px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button onClick={onBack} style={{ background: "none", border: "1px solid #DDD9D0", borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: MUTED }}>← Maps</button>
        <div style={{ fontSize: 13, fontWeight: 700, color: MUTED, marginRight: "auto" }}>Visual Notes</div>
        <button onClick={() => setAceOpen((o) => !o)} style={{ background: "#fff", border: "1px solid #DDD9D0", borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer", color: "#B8476E" }}>Make with Ace</button>
        <button onClick={() => setEditing((e) => !e)} style={{ background: editing ? "#1A1814" : "#fff", color: editing ? "#fff" : INK, border: "1px solid #1A1814", borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{editing ? "Done" : "Edit"}</button>
        <button onClick={() => window.print()} style={{ background: "#fff", border: "1px solid #DDD9D0", borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: MUTED }}>Print / Save PDF</button>
        {onDelete && <button onClick={() => { if (window.confirm("Delete these Visual Notes? This can't be undone.")) onDelete(); }} style={{ background: "none", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#C0392B" }}>Delete</button>}
      </div>

      {aceOpen && (
        <div className="vn-noprint" style={{ maxWidth: 760, margin: "16px auto 0", background: "#fff", border: "1px solid #ECEAE4", borderRadius: 14, padding: 18, textAlign: "left" }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>Make this sheet with Ace</div>
          <div style={{ fontSize: 13, color: MUTED, marginBottom: 12 }}>Give a topic, paste your notes, or pick a flash card deck. Ace fills in the whole sheet, and you can edit anything after. This replaces what's on the sheet now.</div>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic, e.g. Dopamine and the reward system" aria-label="Topic"
            style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #ECEAE4", borderRadius: 9, fontSize: 14, marginBottom: 8, boxSizing: "border-box" }} />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional: paste your notes or a textbook section" aria-label="Your notes" rows={4}
            style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #ECEAE4", borderRadius: 9, fontSize: 13, marginBottom: 8, boxSizing: "border-box", fontFamily: "inherit", resize: "vertical" }} />
          {decks.length > 0 && (
            <select value={deckId} onChange={(e) => setDeckId(e.target.value)} aria-label="Use a flash card deck"
              style={{ width: "100%", padding: "9px 10px", border: "1.5px solid #ECEAE4", borderRadius: 9, fontSize: 13, marginBottom: 10, background: "#fff" }}>
              <option value="">Optional: use one of my flash card decks</option>
              {decks.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          )}
          {err && <div style={{ color: "#C0392B", fontSize: 13, marginBottom: 8 }}>{err}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setAceOpen(false)} style={{ flex: 1, padding: "10px 0", borderRadius: 8, border: "1px solid #ECEAE4", background: "transparent", fontWeight: 600, cursor: "pointer", color: MUTED }}>Cancel</button>
            <button onClick={askAce} disabled={busy} style={{ flex: 2, padding: "10px 0", borderRadius: 8, border: "none", background: "#F0A8C0", fontWeight: 800, cursor: busy ? "wait" : "pointer", color: INK }}>{busy ? "Ace is making your sheet…" : "Make my sheet"}</button>
          </div>
        </div>
      )}

      {/* The sheet */}
      <div style={{ padding: "18px 12px 60px" }}>
        <div className="vn-sheet" style={{ maxWidth: 1100, margin: "0 auto", background: "#fff", border: "1px solid #ECEAE4", borderRadius: 18, boxShadow: "0 8px 30px rgba(0,0,0,0.05)", padding: "28px 22px 26px", textAlign: "left" }}>
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <Txt tag="h1" editing={editing} value={sheet.title} placeholder="Title" onChange={(v) => onChange({ ...sheet, title: v }, v)}
              style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(30px, 6vw, 54px)", fontWeight: 900, margin: "0 0 4px", lineHeight: 1.05, color: INK }} />
            <Txt editing={editing} value={sheet.subtitle} placeholder="Subtitle" onChange={(v) => set({ subtitle: v })}
              style={{ fontSize: "clamp(16px, 2.6vw, 22px)", fontWeight: 800, color: "#3A3630", marginBottom: 4 }} />
            <Txt editing={editing} value={sheet.tagline} placeholder="One-sentence summary" onChange={(v) => set({ tagline: v })}
              style={{ fontSize: 14, color: MUTED, maxWidth: 640, margin: "0 auto", fontStyle: "italic" }} />
          </div>

          {/* Panels */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
            {sheet.sections.map((s, si) => (
              <div key={s.id} style={{ background: s.color + "0F", border: `2px solid ${s.color}55`, borderRadius: 16, padding: "14px 14px 12px", minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: s.color, color: "#fff", fontWeight: 900, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{si + 1}</div>
                  <Txt editing={editing} value={s.title} placeholder="Panel title" onChange={(v) => setSection(s.id, { title: v })}
                    style={{ fontWeight: 900, fontSize: 18, color: s.color, flex: 1 }} />
                  {editing && <button aria-label="Delete panel" style={xBtn} onClick={() => set({ sections: sheet.sections.filter((x) => x.id !== s.id) })}>✕</button>}
                </div>
                {editing && (
                  <div style={{ display: "flex", gap: 5, marginBottom: 10 }}>
                    {VN_COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} onClick={() => setSection(s.id, { color: c })}
                      style={{ width: 16, height: 16, borderRadius: "50%", background: c, border: c === s.color ? "2px solid #1A1814" : "2px solid #fff", cursor: "pointer", padding: 0 }} />)}
                  </div>
                )}
                {s.items.map((it) => (
                  <div key={it.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "7px 0", borderTop: `1px solid ${s.color}22` }}>
                    <IconBubble icon={it.icon} color={s.color} editing={editing} onPick={(ic) => setItem(s.id, it.id, { icon: ic })} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Txt editing={editing} value={it.label} placeholder="Label" onChange={(v) => setItem(s.id, it.id, { label: v })} style={{ fontWeight: 800, fontSize: 14.5, color: INK }} />
                      <Txt editing={editing} value={it.text} placeholder="Short explanation" onChange={(v) => setItem(s.id, it.id, { text: v })} style={{ fontSize: 13, color: MUTED, lineHeight: 1.45, marginTop: 1 }} />
                    </div>
                    {editing && <button aria-label="Delete item" style={xBtn} onClick={() => setSection(s.id, { items: s.items.filter((x) => x.id !== it.id) })}>✕</button>}
                  </div>
                ))}
                {editing && <button style={{ ...smallBtn(s.color), marginTop: 6 }} onClick={() => setSection(s.id, { items: [...s.items, { id: vnId("i"), icon: "bulb", label: "", text: "" }] })}>+ Add item</button>}
              </div>
            ))}
            {editing && (
              <button onClick={() => set({ sections: [...sheet.sections, { id: vnId("s"), title: "New panel", color: VN_COLORS[sheet.sections.length % VN_COLORS.length], items: [{ id: vnId("i"), icon: "bulb", label: "", text: "" }] }] })}
                style={{ border: "2px dashed #D8D5CE", borderRadius: 16, background: "transparent", minHeight: 120, fontWeight: 700, color: MUTED, cursor: "pointer", fontSize: 14 }}>+ Add panel</button>
            )}
          </div>

          {/* Step flow */}
          {sheet.flow ? (
            <div style={{ marginTop: 18, border: `2px solid ${flowColor}55`, background: flowColor + "0D", borderRadius: 16, padding: "14px 14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Txt editing={editing} value={sheet.flow.title} placeholder="Flow title" onChange={(v) => set({ flow: { ...sheet.flow, title: v } })} style={{ fontWeight: 900, fontSize: 18, color: "#B7791F", flex: 1 }} />
                {editing && <button aria-label="Remove flow" style={xBtn} onClick={() => set({ flow: null })}>✕</button>}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch", gap: 8 }}>
                {sheet.flow.steps.map((st, i) => (
                  <div key={st.id} style={{ display: "flex", alignItems: "stretch", gap: 8, flex: "1 1 160px", minWidth: 0 }}>
                    <div style={{ flex: 1, textAlign: "center", background: "#fff", borderRadius: 12, padding: "12px 10px", border: "1px solid #F1E3C6", minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
                        <IconBubble icon={st.icon} color={VN_COLORS[i % VN_COLORS.length]} size={44} editing={editing} onPick={(ic) => setStep(st.id, { icon: ic })} />
                      </div>
                      <Txt editing={editing} value={st.label} placeholder="Step" onChange={(v) => setStep(st.id, { label: v })} style={{ fontWeight: 900, fontSize: 15, color: INK }} />
                      <Txt editing={editing} value={st.text} placeholder="What happens" onChange={(v) => setStep(st.id, { text: v })} style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.4, marginTop: 2 }} />
                      {editing && <button aria-label="Delete step" style={{ ...xBtn, marginTop: 4 }} onClick={() => set({ flow: { ...sheet.flow, steps: sheet.flow.steps.filter((x) => x.id !== st.id) } })}>✕</button>}
                    </div>
                    {i < sheet.flow.steps.length - 1 && <div aria-hidden="true" style={{ color: flowColor, flexShrink: 0, alignSelf: "center" }}><Icon name="arrowRight" size={22} color={flowColor} strokeWidth={2.4} /></div>}
                  </div>
                ))}
                {editing && <button style={smallBtn("#B7791F")} onClick={() => set({ flow: { ...sheet.flow, steps: [...sheet.flow.steps, { id: vnId("i"), icon: "check", label: "", text: "" }] } })}>+ Add step</button>}
              </div>
            </div>
          ) : editing && (
            <button style={{ ...smallBtn("#B7791F"), marginTop: 16 }} onClick={() => set({ flow: { title: "How it works", steps: [{ id: vnId("i"), icon: "target", label: "", text: "" }, { id: vnId("i"), icon: "check", label: "", text: "" }] } })}>+ Add a step-by-step flow</button>
          )}

          {/* Takeaway + myth vs reality */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginTop: 18 }}>
            {sheet.takeaway || editing ? (
              <div style={{ border: "2px dashed #E7B416", background: "#FFF9E0", borderRadius: 16, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#F5C842", color: INK, fontWeight: 900, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>!</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 900, fontSize: 16, color: "#7A5B00", marginBottom: 2 }}>Key takeaway</div>
                  <Txt editing={editing} value={sheet.takeaway} placeholder="The one thing to remember" onChange={(v) => set({ takeaway: v })} style={{ fontSize: 14, color: "#3A3630", lineHeight: 1.5 }} />
                </div>
              </div>
            ) : null}
            {sheet.myth ? (
              <div style={{ border: "2px solid #E8E4DC", borderRadius: 16, overflow: "hidden", background: "#fff" }}>
                <div style={{ display: "flex", gap: 10, padding: "12px 14px", background: "#FDECEC", alignItems: "flex-start" }}>
                  <Icon name="x" size={22} color="#D64545" strokeWidth={2.6} />
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 900, color: "#D64545", fontSize: 15 }}>Myth</div>
                    <Txt editing={editing} value={sheet.myth.myth} placeholder="A common mistake" onChange={(v) => set({ myth: { ...sheet.myth, myth: v } })} style={{ fontSize: 13.5, color: "#3A3630", fontStyle: "italic" }} /></div>
                  {editing && <button aria-label="Remove myth vs reality" style={xBtn} onClick={() => set({ myth: null })}>✕</button>}
                </div>
                <div style={{ display: "flex", gap: 10, padding: "12px 14px", background: "#E9F7EF", alignItems: "flex-start" }}>
                  <Icon name="check" size={22} color="#1E8E4F" strokeWidth={2.6} />
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 900, color: "#1E8E4F", fontSize: 15 }}>Reality</div>
                    <Txt editing={editing} value={sheet.myth.reality} placeholder="What's actually true" onChange={(v) => set({ myth: { ...sheet.myth, reality: v } })} style={{ fontSize: 13.5, color: "#3A3630" }} /></div>
                </div>
              </div>
            ) : editing && (
              <button style={{ ...smallBtn("#1E8E4F"), alignSelf: "start" }} onClick={() => set({ myth: { myth: "", reality: "" } })}>+ Add myth vs. reality</button>
            )}
          </div>
          <div style={{ marginTop: 16, fontSize: 11, color: "#A09A8E", textAlign: "right" }}>Made with Ace It Galaxy · aceitgalaxy.com</div>
        </div>
      </div>
    </div>
  );
}
