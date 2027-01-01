// Exam-style practice: AI writes application questions from the deck. The last set is saved, so retakes are free.
import { useState, useEffect, useRef } from "react";
import { examQuestions, EXAM_STYLES } from "../study/ai.js";
import { reviewCard, usableCards, dayKey } from "../study/engine.js";
import { btnDark, btnLight } from "./fcStyles.js";

const box = { background:"#fff", border:"1px solid #ECEAE4", borderRadius:16, padding:"20px 22px" };
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function ExamRunner({ deck, onSaveSet, onSaveCard, onStudied, onExit }) {
  const [style, setStyle] = useState(deck.examSet?.style || "apply");
  const [count, setCount] = useState(10);
  const [timed, setTimed] = useState(false);
  const [questions, setQuestions] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);         // right / wrong per question
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [finished, setFinished] = useState(false);
  const cards = useRef(new Map(deck.cards.map(c => [c.id, c])));
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const done = finished || secondsLeft === 0;
  const styleInfo = EXAM_STYLES.find(s => s.id === style) || EXAM_STYLES[0];
  const enough = usableCards(deck.cards).length >= 4;

  const begin = (set, styleId) => {
    const info = EXAM_STYLES.find(s => s.id === styleId) || EXAM_STYLES[0];
    setQuestions(set); setIndex(0); setPicked(null); setAnswers([]); setFinished(false);
    setSecondsLeft(timed ? set.length * info.seconds : null);
  };

  const generate = async () => {
    setBusy(true); setError("");
    try {
      const set = await examQuestions(deck, style, count);
      if (!alive.current) return;
      onSaveSet({ style, madeOn: dayKey(), questions: set });
      begin(set, style);
    } catch (e) { if (alive.current) setError(e.message); }
    if (alive.current) setBusy(false);
  };

  useEffect(() => {
    if (!secondsLeft || done || !questions) return;
    const t = setTimeout(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, done, questions]);

  const q = questions?.[index];
  const answer = (i) => {
    if (picked !== null) return;
    const right = i === q.answer;
    setPicked(i);
    setAnswers(a => [...a, right]);
    onStudied?.();
    const card = cards.current.get(q.cardId);
    if (card) {
      // An application question counts as practice on the card it came from.
      const next = reviewCard(card, right ? "good" : "again", { examDate: deck.exam?.date || null });
      cards.current.set(next.id, next);
      onSaveCard(next);
    }
  };
  const next = () => {
    if (index + 1 >= questions.length) { setFinished(true); return; }
    setIndex(i => i + 1); setPicked(null);
  };

  const wrap = { maxWidth:680, margin:"0 auto", padding:"28px 20px 60px" };

  if (!questions) return (
    <div style={wrap}>
      <button type="button" onClick={onExit} style={{ ...btnLight, padding:"6px 14px", fontSize:13, marginBottom:20 }}>← Back to deck</button>
      <h1 style={{ fontFamily:"'DM Sans',sans-serif", fontSize:28, fontWeight:700, color:"#1A1814", letterSpacing:-0.5, margin:"0 0 6px" }}>Exam-style questions</h1>
      <p style={{ fontSize:14, color:"#6B675F", lineHeight:1.6, margin:"0 0 22px" }}>Tests ask you to use what you know, not just repeat it. AI writes new questions from “{deck.title}”.</p>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(145px, 1fr))", gap:8, marginBottom:18 }}>
        {EXAM_STYLES.map(s => (
          <button key={s.id} type="button" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}
            style={{ textAlign:"left", padding:"12px 14px", borderRadius:12, border:`2px solid ${style === s.id ? deck.color : "#ECEAE4"}`, background: style === s.id ? `${deck.color}10` : "#fff", cursor:"pointer", font:"inherit" }}>
            <div style={{ fontSize:13.5, fontWeight:700, color:"#1A1814", marginBottom:3 }}>{s.label}</div>
            <div style={{ fontSize:11.5, color:"#6B675F", lineHeight:1.4 }}>{s.desc}</div>
          </button>
        ))}
      </div>

      <div style={{ ...box, marginBottom:16, display:"flex", gap:18, flexWrap:"wrap", alignItems:"center" }}>
        <label style={{ fontSize:13, fontWeight:700, color:"#1A1814", display:"flex", gap:8, alignItems:"center" }}>
          Questions
          <select value={count} onChange={e => setCount(Number(e.target.value))} style={{ padding:"8px 10px", borderRadius:8, border:"1.5px solid #ECEAE4", background:"#fff", color:"#1A1814", fontSize:14 }}>
            {[5, 10, 15].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label style={{ fontSize:13, color:"#5A5752", display:"flex", gap:8, alignItems:"center" }}>
          <input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)} />
          Timed ({clock(count * styleInfo.seconds)})
        </label>
      </div>

      {error && <div role="alert" style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", marginBottom:12, fontSize:13, color:"#B42318" }}>{error}</div>}
      {!enough && <div style={{ fontSize:13, color:"#B42318", marginBottom:12 }}>Add at least 4 complete cards first.</div>}
      <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
        <button type="button" onClick={generate} disabled={busy || !enough} style={{ ...btnDark, opacity: busy || !enough ? 0.5 : 1 }}>{busy ? "Writing questions…" : "Write new questions (1 AI use)"}</button>
        {deck.examSet?.questions?.length > 0 && !busy && (
          <button type="button" onClick={() => { setStyle(deck.examSet.style); begin(deck.examSet.questions, deck.examSet.style); }} style={btnLight}>
            Retake the last {deck.examSet.questions.length} (free)
          </button>
        )}
      </div>
      <p style={{ fontSize:11.5, color:"#7A766E", lineHeight:1.55, marginTop:18 }}>Questions are written by AI from your cards and can be wrong. They aren't real exam questions, and Ace It isn't affiliated with any test maker.</p>
    </div>
  );

  if (done) {
    const right = answers.filter(Boolean).length;
    const pct = Math.round(right / questions.length * 100);
    const missed = questions.map((question, i) => ({ question, i })).filter(x => !answers[x.i]);
    return (
      <div style={wrap}>
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <div style={{ fontSize:52, fontWeight:700, color: pct >= 80 ? "#2BAE7E" : pct >= 60 ? "#B7860B" : "#E85D3F", lineHeight:1 }}>{pct}%</div>
          <div style={{ fontSize:15, color:"#6B675F", marginTop:10 }}>{right} of {questions.length} correct{secondsLeft === 0 ? ". Time ran out." : ""}</div>
        </div>
        {missed.length > 0 && (
          <div style={{ ...box, marginBottom:20 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#1A1814", marginBottom:6 }}>Review what you missed</div>
            {missed.map(({ question, i }) => (
              <div key={i} style={{ padding:"12px 0", borderTop:"1px solid #F0EDE8" }}>
                <div style={{ fontSize:14, fontWeight:600, color:"#1A1814", lineHeight:1.5 }}>{question.question}</div>
                <div style={{ fontSize:13.5, color:"#1E8A62", marginTop:4 }}>{question.options[question.answer]}</div>
                <div style={{ fontSize:13, color:"#5A5752", marginTop:2, lineHeight:1.5 }}>{question.why}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
          <button type="button" onClick={onExit} style={btnDark}>Back to deck</button>
          <button type="button" onClick={() => begin(questions, style)} style={btnLight}>Retake</button>
          <button type="button" onClick={() => setQuestions(null)} style={btnLight}>New questions</button>
        </div>
      </div>
    );
  }

  return (
    <div style={wrap}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
        <button type="button" onClick={onExit} style={{ ...btnLight, padding:"6px 14px", fontSize:13 }}>Leave</button>
        <div style={{ flex:1, textAlign:"center", fontSize:13, fontWeight:700, color:"#1A1814" }}>Question {index + 1} of {questions.length}</div>
        <div style={{ fontSize:13, fontWeight:700, color: secondsLeft !== null && secondsLeft < 60 ? "#C2412A" : "#6B675F", minWidth:44, textAlign:"right", fontVariantNumeric:"tabular-nums" }}>{secondsLeft === null ? "" : clock(secondsLeft)}</div>
      </div>
      <div style={{ height:4, background:"#ECEAE4", borderRadius:2, marginBottom:20, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${index / questions.length * 100}%`, background:deck.color, transition:"width 0.4s ease" }} />
      </div>
      <div style={{ ...box, borderTop:`4px solid ${deck.color}`, marginBottom:14, fontSize:16, lineHeight:1.65, color:"#1A1814", whiteSpace:"pre-wrap" }}>{q.question}</div>
      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
        {q.options.map((opt, i) => {
          const shown = picked !== null;
          const border = shown ? (i === q.answer ? "#2BAE7E" : i === picked ? "#E85D3F" : "#ECEAE4") : "#ECEAE4";
          const fill = shown ? (i === q.answer ? "#F0FDF4" : i === picked ? "#FEF2F2" : "#fff") : "#fff";
          return (
            <button key={`${index}-${i}`} type="button" disabled={shown} onClick={() => answer(i)}
              style={{ display:"flex", gap:12, textAlign:"left", padding:"14px 16px", borderRadius:12, border:`2px solid ${border}`, background:fill, color:"#1A1814", fontSize:14.5, lineHeight:1.5, font:"inherit", cursor: shown ? "default" : "pointer" }}>
              <span style={{ fontWeight:700, color:"#6B675F" }}>{"ABCD"[i]}</span><span>{opt}</span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div role="status">
          <div style={{ padding:"14px 16px", borderRadius:12, background: picked === q.answer ? "#F0FDF4" : "#FEF2F2", border:`1.5px solid ${picked === q.answer ? "#2BAE7E" : "#E85D3F"}`, marginBottom:12 }}>
            <div style={{ fontSize:15, fontWeight:800, color: picked === q.answer ? "#1E8A62" : "#C2412A", marginBottom:4 }}>{picked === q.answer ? "Correct!" : "Not quite"}</div>
            <div style={{ fontSize:13.5, color:"#3A3830", lineHeight:1.6 }}>{q.why}</div>
          </div>
          <button type="button" autoFocus onClick={next} style={{ ...btnDark, width:"100%" }}>{index + 1 >= questions.length ? "See results →" : "Next →"}</button>
        </div>
      )}
    </div>
  );
}
