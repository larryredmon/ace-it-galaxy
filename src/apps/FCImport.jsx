import { useState } from "react";
import { STANDARD_SUBJECTS, normalizeSubject, MIN_PUBLIC_CARDS } from "../deckRules.js";

// Import flash cards into My Library.
// Accepts:
//  1. A pasted or uploaded list, one card per line: "term<TAB>definition" (Quizlet's default export),
//     or "term - definition".
//  2. An Ace It deck file (.json): one deck {title, subject, description, cards:[{term, definition}]}
//     or a list of them.
const MAX_IMPORT_DECKS = 120;
const MAX_CARDS = 300;

function cleanText(s, max) { return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max); }

function cardsFromLines(text) {
  const cards = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let term, def;
    if (line.includes("\t")) { const i = line.indexOf("\t"); term = line.slice(0, i); def = line.slice(i + 1); }
    else {
      const m = line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
      if (!m) continue;
      term = m[1]; def = m[2];
    }
    term = cleanText(term, 500); def = cleanText(def, 1500);
    if (term && def) cards.push({ term, definition: def });
  }
  return cards.slice(0, MAX_CARDS);
}

// Returns { decks: [{title, subject, description, cards}], error }
function parseImport(text, fallback = {}) {
  const t = String(text || "").trim();
  if (!t) return { decks: [], error: "Paste your cards or choose a file first." };
  if (t[0] === "[" || t[0] === "{") {
    let data;
    try { data = JSON.parse(t); } catch { return { decks: [], error: "That file looks like JSON but couldn't be read." }; }
    const list = Array.isArray(data) ? data : (Array.isArray(data.decks) ? data.decks : [data]);
    const decks = list.slice(0, MAX_IMPORT_DECKS).map((d) => ({
      title: cleanText(d?.title, 120),
      subject: normalizeSubject(cleanText(d?.subject, 40)),
      description: cleanText(d?.description, 400),
      cards: (Array.isArray(d?.cards) ? d.cards : [])
        .map((c) => ({ term: cleanText(c?.term, 500), definition: cleanText(c?.definition, 1500) }))
        .filter((c) => c.term && c.definition).slice(0, MAX_CARDS),
    })).filter((d) => d.title && d.cards.length);
    if (!decks.length) return { decks: [], error: "No decks with a title and cards were found in that file." };
    return { decks, error: null };
  }
  const cards = cardsFromLines(t);
  if (!cards.length) return { decks: [], error: "Put one card per line, with a tab or \" - \" between the term and definition." };
  const title = cleanText(fallback.title, 120);
  if (!title) return { decks: [], error: "Give this deck a title." };
  return { decks: [{ title, subject: normalizeSubject(fallback.subject), description: cleanText(fallback.description, 400), cards }], error: null };
}

export default function FCImportModal({ onClose, onImport }) {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [makePublic, setMakePublic] = useState(false);
  const [error, setError] = useState(null);
  const isJson = /^\s*[[{]/.test(text);
  const preview = text.trim() ? parseImport(text, { title: title || "Untitled", subject }) : { decks: [] };
  const cardTotal = preview.decks.reduce((n, d) => n + d.cards.length, 0);

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) { setError("That file is too big (3 MB max)."); return; }
    const r = new FileReader();
    r.onload = () => { setText(String(r.result || "")); setError(null); if (!title) setTitle(f.name.replace(/\.[^.]+$/, "")); };
    r.readAsText(f);
  };

  const submit = () => {
    const { decks, error: err } = parseImport(text, { title, subject });
    if (err) { setError(err); return; }
    onImport(decks, { makePublic });
    onClose();
  };

  const input = { width: "100%", boxSizing: "border-box", border: "1.5px solid #E4E1DA", borderRadius: 10, padding: "10px 12px", fontSize: 14, fontFamily: "inherit", color: "#1A1814", background: "#fff" };
  return (
    <div role="dialog" aria-modal="true" aria-label="Import flash cards" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(26,24,20,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ textAlign: "left", width: "min(620px, 100%)", maxHeight: "92vh", overflowY: "auto", background: "#F7F6F2", borderRadius: 20, padding: "24px 24px 20px", boxShadow: "0 24px 70px rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: 24, fontWeight: 800, margin: 0, color: "#1A1814" }}>Import flash cards</h2>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#8C8880" }}>✕</button>
        </div>
        <p style={{ fontSize: 13.5, color: "#6B675F", lineHeight: 1.6, margin: "0 0 16px" }}>
          Paste one card per line with a tab or " - " between the term and definition. Coming from Quizlet? Use its Export option and paste the result here. You can also choose a .txt, .csv or Ace It .json file.
        </p>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setError(null); }} rows={9} placeholder={"Mitochondria\tMakes most of the cell's ATP\nRibosome - Builds proteins"} aria-label="Cards to import"
          style={{ ...input, resize: "vertical", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0 14px", flexWrap: "wrap" }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: "#4F6EF7", cursor: "pointer" }}>
            Choose a file…
            <input type="file" accept=".txt,.csv,.tsv,.json,text/plain,application/json" onChange={pickFile} style={{ display: "none" }} />
          </label>
          {preview.decks.length > 0 && <span style={{ fontSize: 13, color: "#2BAE7E", fontWeight: 600 }}>Found {preview.decks.length} deck{preview.decks.length === 1 ? "" : "s"} · {cardTotal} cards</span>}
        </div>
        {!isJson && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Deck title" aria-label="Deck title" style={input} />
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (e.g. Biology)" aria-label="Subject" list="fc-import-subjects" style={input} />
            <datalist id="fc-import-subjects">{STANDARD_SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
        )}
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13.5, color: "#3D3A35", cursor: "pointer", marginBottom: 16 }}>
          <input type="checkbox" checked={makePublic} onChange={(e) => setMakePublic(e.target.checked)} style={{ marginTop: 3 }} />
          <span>Share publicly so other students can find and study them (decks with {MIN_PUBLIC_CARDS}+ cards)</span>
        </label>
        {error && <div role="alert" style={{ fontSize: 13, color: "#C0392B", marginBottom: 12 }}>{error}</div>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={onClose} style={{ background: "none", border: "1.5px solid #D8D5CE", borderRadius: 980, padding: "9px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#6B675F" }}>Cancel</button>
          <button onClick={submit} disabled={!preview.decks.length} style={{ background: preview.decks.length ? "#1D1D1F" : "#B9B6AF", border: "none", borderRadius: 980, padding: "9px 20px", fontSize: 14, fontWeight: 700, cursor: preview.decks.length ? "pointer" : "default", color: "#fff" }}>
            Import{preview.decks.length > 1 ? ` ${preview.decks.length} decks` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
