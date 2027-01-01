// The exam plan: the panel on a deck's page and the daily study session.
import { useState, useRef, useEffect } from "react";
import { Icon } from "../shared.jsx";
import { appCheckHeader } from "../firebase";
import SpeakButton from "../study/SpeakButton.jsx";
import { stopSpeaking } from "../study/speak.js";
import { btnDark, btnLight } from "./fcStyles.js";
import { explainMiss } from "../study/ai.js";
import {
  planFor, extraCards, interleave, reviewCard, formFor, recallSide, canChoose, choicesFor, gradeTyped, usableCards,
  planFollowed, reminderICS, dayKey, addDays, parseDay, isReady, DEFAULT_MINUTES, MAX_TRIES,
} from "../study/engine.js";

const FONT = "'DM Sans',sans-serif";
const box = { background:"#fff", border:"1px solid #ECEAE4", borderRadius:16, padding:"20px 22px" };
const linkBtn = { background:"none", border:"none", padding:0, color:"#6B675F", fontSize:12.5, fontWeight:600, cursor:"pointer", textDecoration:"underline", textUnderlineOffset:3, fontFamily:FONT };
const field = { padding:"11px 12px", borderRadius:10, border:"1.5px solid #ECEAE4", background:"#fff", fontSize:16, color:"#1A1814", fontFamily:FONT, minWidth:0 };
const MINUTE_CHOICES = [10, 15, 20, 30, 45, 60];

const niceDate = (key) => parseDay(key).toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" });
const countdown = (d) => d === 0 ? "Test is today" : d === 1 ? "Test is tomorrow" : `Test in ${d} days`;

// ── Exam date + minutes form ────────────────────────────────────────────────
function DateForm({ exam, onSave, onCancel }) {
  const today = dayKey();
  const [date, setDate] = useState(exam?.date && exam.date >= today ? exam.date : "");
  const [minutes, setMinutes] = useState(exam?.minutes || DEFAULT_MINUTES);
  const choices = MINUTE_CHOICES.includes(minutes) ? MINUTE_CHOICES : [...MINUTE_CHOICES, minutes].sort((a, b) => a - b);
  return (
    <form onSubmit={e => { e.preventDefault(); if (date && date >= today) onSave(date, Number(minutes)); }}
      style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"flex-end" }}>
      <label style={{ display:"flex", flexDirection:"column", gap:5, fontSize:12, fontWeight:700, color:"#6B675F", flex:"1 1 160px" }}>
        When is your test?
        <input type="date" required min={today} value={date} onChange={e => setDate(e.target.value)} style={field} />
      </label>
      <label style={{ display:"flex", flexDirection:"column", gap:5, fontSize:12, fontWeight:700, color:"#6B675F", flex:"1 1 130px" }}>
        Minutes a day
        <select value={minutes} onChange={e => setMinutes(Number(e.target.value))} style={field}>
          {choices.map(m => <option key={m} value={m}>{m} minutes</option>)}
        </select>
      </label>
      <button type="submit" disabled={!date} style={{ ...btnDark, opacity: date ? 1 : 0.45 }}>{exam ? "Save" : "Make my plan"}</button>
      {onCancel && <button type="button" onClick={onCancel} style={btnLight}>Cancel</button>}
    </form>
  );
}

// ── Calendar reminder ───────────────────────────────────────────────────────
function Reminder({ deck, plan }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("17:00");
  const [added, setAdded] = useState(false);
  const download = () => {
    const ics = reminderICS({ title: deck.title, examDate: plan.examDate, time, minutes: plan.minutes, url: `${window.location.origin}/flashcards` });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "ace-it-study-plan.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setAdded(true);
  };
  if (!open) return <button type="button" onClick={() => setOpen(true)} style={linkBtn}>Remind me daily</button>;
  return (
    <div style={{ width:"100%", display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", background:"#F7F6F2", borderRadius:10, padding:"10px 12px" }}>
      <label style={{ fontSize:13, color:"#5A5752", display:"flex", alignItems:"center", gap:8 }}>
        Every day at <input type="time" value={time} onChange={e => setTime(e.target.value)} style={{ ...field, padding:"7px 10px" }} />
      </label>
      <button type="button" onClick={download} style={{ ...btnDark, padding:"9px 16px", fontSize:13 }}>Add to my calendar</button>
      <button type="button" onClick={() => setOpen(false)} style={linkBtn}>Close</button>
      {added && <div role="status" style={{ width:"100%", fontSize:12, color:"#1E8A62", fontWeight:600 }}>Calendar file saved. Open it to add the reminders, which stop on test day.</div>}
    </div>
  );
}

// ── "How did your test go?" ─────────────────────────────────────────────────
async function shareOutcome(payload) {
  try {
    // No sign-in token on purpose: results are shared without any name or account.
    await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json", ...(await appCheckHeader()) }, body: JSON.stringify(payload) });
  } catch { /* sharing is optional */ }
}

function OutcomeForm({ deck, onUpdateDeck }) {
  const [passed, setPassed] = useState(null);
  const [score, setScore] = useState("");
  const [share, setShare] = useState(false);
  const save = () => {
    const pct = score === "" ? null : Math.min(100, Math.max(0, Math.round(Number(score))));
    const outcome = { passed, score: Number.isFinite(pct) ? pct : null, at: dayKey() };
    onUpdateDeck({ exam: { ...deck.exam, outcome } });
    if (share) {
      const { daysDone, daysPlanned } = planFollowed(deck);
      const cards = usableCards(deck.cards);
      shareOutcome({ type: "outcome", passed, score: outcome.score, subject: deck.subject || "Other",
        cards: cards.length, ready: cards.filter(isReady).length, daysDone, daysPlanned, minutes: deck.exam.minutes });
    }
  };
  return (
    <div>
      <div style={{ fontSize:17, fontWeight:800, color:"#1A1814", marginBottom:4 }}>How did your test go?</div>
      <div style={{ fontSize:13, color:"#6B675F", marginBottom:12 }}>Your test was {niceDate(deck.exam.date)}.</div>
      <div role="group" aria-label="Result" style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
        {[["yes", "I passed"], ["no", "I didn't pass"], ["unsure", "No grade yet"]].map(([v, label]) => (
          <button key={v} type="button" aria-pressed={passed === v} onClick={() => setPassed(v)}
            style={{ ...btnLight, borderColor: passed === v ? "#1A1814" : "#ECEAE4", color: passed === v ? "#1A1814" : "#5A5752", borderWidth:2 }}>{label}</button>
        ))}
      </div>
      {passed && passed !== "unsure" && (
        <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:13, color:"#5A5752", marginBottom:12 }}>
          Score (optional) <input type="number" inputMode="numeric" min={0} max={100} value={score} onChange={e => setScore(e.target.value)} style={{ ...field, width:90, padding:"8px 10px" }} /> %
        </label>
      )}
      <label style={{ display:"flex", gap:8, alignItems:"flex-start", fontSize:12.5, color:"#5A5752", marginBottom:14, lineHeight:1.5 }}>
        <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} style={{ marginTop:3 }} />
        Share this result to help improve Ace It. It's sent without your name, email or cards.
      </label>
      <button type="button" disabled={!passed} onClick={save} style={{ ...btnDark, opacity: passed ? 1 : 0.45 }}>Save</button>
    </div>
  );
}

// ── Panel on the deck page ──────────────────────────────────────────────────
export function ExamPlanPanel({ deck, onUpdateDeck, onStartToday, onStartExtra, streak = 0 }) {
  const [editing, setEditing] = useState(false);
  const plan = planFor(deck);
  if (!plan.total) return null;

  const setExam = (date, minutes) => {
    const same = deck.exam && !deck.exam.outcome && deck.exam.date >= plan.today;
    onUpdateDeck({
      exam: { date, minutes, setOn: same ? deck.exam.setOn : plan.today },
      examHistory: deck.exam?.outcome ? [...(deck.examHistory || []), deck.exam].slice(-10) : (deck.examHistory || []),
    });
    setEditing(false);
  };

  const todayCount = plan.newCards.length + plan.reviewCards.length;
  const doneToday = !!deck.planLog?.[plan.today]?.done;
  const todayText = [plan.reviewCards.length && `${plan.reviewCards.length} to review`, plan.newCards.length && `${plan.newCards.length} new`].filter(Boolean).join(" + ");

  const todayRow = (
    <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap", background:"#1A1814", borderRadius:12, padding:"12px 12px 12px 16px" }}>
      <div style={{ flex:"1 1 160px", minWidth:0 }}>
        <div style={{ fontSize:14, fontWeight:700, color:"#F7F6F2" }}>{doneToday ? "Done for today ✓" : todayCount ? `Today: ${todayText}` : "Nothing due today"}</div>
        <div style={{ fontSize:12, color:"#B5B1A8" }}>
          {doneToday ? (todayCount ? `${todayCount} more if you want them` : "Come back tomorrow") : todayCount ? `About ${plan.estMinutes} min` : "Extra practice is optional"}
          {streak > 1 ? ` · ${streak}-day plan streak` : ""}
        </div>
      </div>
      <button type="button" onClick={doneToday || !todayCount ? (todayCount ? onStartToday : onStartExtra) : onStartToday}
        style={{ ...btnDark, background:"#F7F6F2", color:"#1A1814", flexShrink:0 }}>
        {doneToday ? "Keep going" : todayCount ? "Start →" : "Practice anyway"}
      </button>
    </div>
  );

  if (plan.past) {
    return (
      <div style={{ ...box, marginBottom:24 }}>
        {editing ? <DateForm onSave={setExam} onCancel={() => setEditing(false)} exam={{ minutes: plan.minutes }} />
          : deck.exam.outcome ? (
            <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
              <div style={{ flex:1, fontSize:14, color:"#5A5752" }}>Thanks for telling us how your {niceDate(plan.examDate)} test went.</div>
              <button type="button" onClick={() => setEditing(true)} style={btnLight}>Set my next test date</button>
            </div>
          ) : (
            <>
              <OutcomeForm deck={deck} onUpdateDeck={onUpdateDeck} />
              <div style={{ marginTop:12 }}><button type="button" onClick={() => setEditing(true)} style={linkBtn}>The date changed</button></div>
            </>
          )}
      </div>
    );
  }

  if (!plan.examDate) {
    return (
      <div style={{ ...box, marginBottom:24 }}>
        <div style={{ fontSize:17, fontWeight:800, color:"#1A1814", marginBottom:4 }}>Got a test coming up?</div>
        <div style={{ fontSize:13, color:"#6B675F", marginBottom:14, lineHeight:1.55 }}>Add the date and you'll get a daily plan: what to study today, and how ready you are.</div>
        <DateForm onSave={setExam} />
        <div style={{ marginTop:12 }}>
          <button type="button" onClick={todayCount ? onStartToday : onStartExtra} style={linkBtn}>
            No test date? Just study today's cards{streak > 1 ? ` (${streak}-day streak)` : ""}
          </button>
        </div>
      </div>
    );
  }

  const readyPct = Math.round(plan.ready / plan.total * 100);
  return (
    <div style={{ ...box, marginBottom:24 }}>
      {editing ? <DateForm exam={deck.exam} onSave={setExam} onCancel={() => setEditing(false)} /> : (
        <>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:10, flexWrap:"wrap", marginBottom:14 }}>
            <div style={{ fontSize:19, fontWeight:800, color:"#1A1814" }}>{countdown(plan.daysLeft)}</div>
            <div style={{ fontSize:13, color:"#6B675F" }}>{niceDate(plan.examDate)} · {plan.minutes} min a day</div>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:8 }}>
            <span style={{ fontWeight:700, color:"#1A1814" }}>{plan.ready} of {plan.total} cards ready</span>
            <span style={{ color:"#6B675F" }}>{readyPct}%</span>
          </div>
          <div role="progressbar" aria-label="Cards ready for the test" aria-valuenow={readyPct} aria-valuemin={0} aria-valuemax={100}
            style={{ height:8, background:"#ECEAE4", borderRadius:4, overflow:"hidden", marginBottom:8 }}>
            <div style={{ height:"100%", width:`${readyPct}%`, background:"#2BAE7E", borderRadius:4 }} />
          </div>
          <div style={{ fontSize:12, color:"#7A766E", lineHeight:1.55, marginBottom:14 }}>
            A card is ready once you've got it right on 3 different days, including once from memory.
            {plan.recall >= 0.005 && <>{" "}If you stopped studying now, you'd remember an estimated <strong style={{ color:"#1A1814" }}>{Math.round(plan.recall * 100)}%</strong> on test day.</>}
          </div>
          {plan.status === "behind" && (
            <div role="status" style={{ background:"#FFFBEB", border:"1px solid #F5C84266", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#7A5A00", marginBottom:12, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
              <span style={{ flex:"1 1 220px" }}>At {plan.minutes} min a day you won't get every card ready in time. About {plan.neededMinutes} min a day would do it.</span>
              {plan.neededMinutes <= 90 && <button type="button" onClick={() => setExam(plan.examDate, plan.neededMinutes)} style={{ ...btnLight, padding:"7px 12px", fontSize:12.5 }}>Use {plan.neededMinutes} min</button>}
            </div>
          )}
          {plan.status === "cramming" && (
            <div role="status" style={{ background:"#FFFBEB", border:"1px solid #F5C84266", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#7A5A00", marginBottom:12 }}>
              There isn't time for 3 separate days, so the plan goes after your weakest cards. Study in a couple of short rounds, then sleep.
            </div>
          )}
          {todayRow}
          <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginTop:12, alignItems:"center" }}>
            <Reminder deck={deck} plan={plan} />
            <button type="button" onClick={() => setEditing(true)} style={linkBtn}>Change date or minutes</button>
            <button type="button" onClick={() => onUpdateDeck({ exam: null })} style={linkBtn}>Remove plan</button>
          </div>
        </>
      )}
    </div>
  );
}

// ── "Explain this" (AI) ─────────────────────────────────────────────────────
export function ExplainMiss({ card, given, onSave }) {
  const key = String(given || "");
  const version = `${card.term}\n${card.definition}`;
  const [text, setText] = useState(card.why && card.why.given === key && card.why.version === version ? card.why.text : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async () => {
    setBusy(true); setError("");
    try {
      const out = await explainMiss(card, key);
      if (!alive.current) return;
      setText(out);
      onSave?.({ given: key, version, text: out });
    } catch (e) { if (alive.current) setError(e.message); }
    if (alive.current) setBusy(false);
  };
  if (text) return <div style={{ marginTop:10, fontSize:13.5, lineHeight:1.6, color:"#3A3830", background:"#fff", borderRadius:10, padding:"12px 14px" }}>{text}</div>;
  return (
    <div style={{ marginTop:8 }}>
      <button type="button" onClick={run} disabled={busy} style={{ ...linkBtn, color:"#4F6EF7" }}>{busy ? "Thinking…" : "Explain this (1 AI use)"}</button>
      {error && <div role="alert" style={{ fontSize:12, color:"#B42318", marginTop:4 }}>{error}</div>}
    </div>
  );
}

// ── The daily session ───────────────────────────────────────────────────────
export function DailySession({ deck, extra = false, onSaveCard, onLog, onStudied, onExit, onDeck, onExtra }) {
  // The session's own copy, so each answer builds on the one before it.
  const [cards, setCards] = useState(() => new Map(deck.cards.map(c => [c.id, c])));
  const [choosable] = useState(() => canChoose(deck.cards));
  const ask = (c, form, tries) => ({ id: c.id, form, tries, options: form === "mc" ? choicesFor(c, deck.cards) : [] });
  const [queue, setQueue] = useState(() => {
    const plan = extra ? null : planFor(deck);
    const list = extra ? extraCards(deck) : interleave(plan.reviewCards, plan.newCards);
    return list.map(c => ask(c, formFor(c, canChoose(deck.cards)), 0));
  });
  const [pos, setPos] = useState(0);
  const [feedback, setFeedback] = useState(null);     // { result, before, given }
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [firstTry, setFirstTry] = useState({});       // id → right the first time it was asked
  const shownAt = useRef(0);
  const inputRef = useRef(null);
  const logged = useRef(false);

  const item = queue[pos];
  const card = item ? cards.get(item.id) : null;
  const side = card ? recallSide(card) : null;
  const done = pos >= queue.length;
  const options = item?.options || [];

  useEffect(() => {
    shownAt.current = Date.now();
    stopSpeaking();
    if (item?.form === "typed") setTimeout(() => inputRef.current?.focus(), 60);
  }, [pos]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    if (done && queue.length && !logged.current) { logged.current = true; onLog({ done: true }); }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (next) => { setCards(m => new Map(m).set(next.id, next)); onSaveCard(next); };
  const when = { examDate: deck.exam?.date || null };
  const seconds = () => Math.min(60, (Date.now() - shownAt.current) / 1000);
  const move = () => { setPos(p => p + 1); setFeedback(null); setTyped(""); setRevealed(false); };
  // Put the same card back a few questions later.
  const requeue = (entry) => setQueue(q => {
    const at = Math.min(q.length, pos + 4);
    return [...q.slice(0, at), entry, ...q.slice(at)];
  });
  const finishItem = (result) => {
    const ok = result === "correct" || result === "close";
    if (item.tries === 0) setFirstTry(f => ({ ...f, [item.id]: ok }));
    if (!ok && item.tries < MAX_TRIES) requeue(ask(card, item.form, item.tries + 1));
    onLog({ answered: 1, correct: ok ? 1 : 0, seconds: seconds() });
    move();
  };

  const learned = () => {
    // First look at a new card: ask about it a few cards later.
    const form = choosable ? "mc" : side.typed ? "typed" : "recall";
    requeue(ask(card, form, 0));
    move();
  };

  const answerMC = (value) => {
    if (feedback) return;
    const ok = value === card.definition.trim();
    onStudied?.();
    setFeedback({ result: ok ? "correct" : "wrong", before: card, given: value });
    save(reviewCard(card, ok ? "good" : "again", when));
  };
  const answerTyped = (value) => {
    if (feedback) return;
    const others = deck.cards.filter(c => c.id !== card.id).map(c => recallSide(c).answer);
    const result = gradeTyped(value, side.answer, others);
    onStudied?.();
    setFeedback({ result, before: card, given: value });
    save(reviewCard(card, result === "wrong" ? "again" : "good", { ...when, recall: true }));
  };
  const selfGrade = (got) => {
    onStudied?.();
    save(reviewCard(card, got ? "good" : "again", { ...when, recall: true }));
    finishItem(got ? "correct" : "wrong");
  };
  const wasRight = () => {
    setFeedback(f => ({ ...f, result: "correct" }));
    save(reviewCard(feedback.before, "good", { ...when, recall: true }));
  };
  const guessed = () => {
    save(reviewCard(feedback.before, "hard", { ...when, guess: true }));
    finishItem("guess");
  };

  // Keyboard: 1–4 picks, space shows the answer, Enter goes on.
  useEffect(() => {
    const onKey = (e) => {
      if (done || !card || e.metaKey || e.ctrlKey || e.altKey) return;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(e.target?.tagName)) return;
      if (e.key === "Enter") {
        if (feedback) { e.preventDefault(); finishItem(feedback.result); }
        else if (item.form === "learn") { e.preventDefault(); learned(); }
        return;
      }
      if (item.form === "mc" && !feedback && /^[1-4]$/.test(e.key) && options[e.key - 1]) answerMC(options[e.key - 1]);
      if (item.form === "recall") {
        if (!revealed && e.key === " ") { e.preventDefault(); setRevealed(true); }
        else if (revealed && e.key === "1") selfGrade(false);
        else if (revealed && e.key === "2") selfGrade(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const wrap = { maxWidth:640, margin:"0 auto", padding:"28px 20px 60px" };

  if (!queue.length) return (
    <div style={{ ...wrap, textAlign:"center", paddingTop:60 }}>
      <div style={{ fontSize:20, fontWeight:800, color:"#1A1814", marginBottom:6 }}>Nothing due right now</div>
      <p style={{ fontSize:14, color:"#6B675F", marginBottom:22 }}>Spacing is part of how it works. You can still practice if you like.</p>
      <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
        <button type="button" onClick={onExtra} style={btnDark}>Practice anyway</button>
        <button type="button" onClick={onDeck} style={btnLight}>Back to deck</button>
      </div>
    </div>
  );

  if (done) {
    const asked = Object.values(firstTry);
    const pct = asked.length ? Math.round(asked.filter(Boolean).length / asked.length * 100) : 0;
    const now = planFor({ ...deck, cards: deck.cards.map(c => cards.get(c.id) || c) });
    const tomorrow = planFor({ ...deck, cards: deck.cards.map(c => cards.get(c.id) || c) }, { now: parseDay(addDays(now.today, 1)) });
    const nextCount = tomorrow.newCards.length + tomorrow.reviewCards.length;
    return (
      <div style={{ ...wrap, textAlign:"center", paddingTop:44 }}>
        <div style={{ fontSize:46, marginBottom:8 }}><Icon e="🎉" /></div>
        <h2 style={{ fontSize:26, fontWeight:800, color:"#1A1814", margin:"0 0 6px", letterSpacing:-0.4 }}>{extra ? "Extra practice done" : "That's today's plan done"}</h2>
        <p style={{ fontSize:14, color:"#6B675F", margin:"0 0 24px" }}>
          {now.examDate && !now.past && now.daysLeft === 0 ? "Good luck today!" : nextCount ? `Tomorrow: about ${nextCount} card${nextCount !== 1 ? "s" : ""}, ${tomorrow.estMinutes} min.` : "Nothing is due tomorrow."}
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:24 }}>
          {[["Practiced", asked.length, "#1A1814"], ["Right first time", `${pct}%`, "#B7860B"], ["Cards ready", `${now.ready}/${now.total}`, "#2BAE7E"]].map(([label, value, color]) => (
            <div key={label} style={{ ...box, padding:"16px 8px" }}>
              <div style={{ fontSize:23, fontWeight:800, color }}>{value}</div>
              <div style={{ fontSize:11.5, color:"#7A766E", marginTop:2 }}>{label}</div>
            </div>
          ))}
        </div>
        {now.ready < now.total && <p style={{ fontSize:12.5, color:"#7A766E", margin:"-12px 0 20px" }}>A card is ready after 3 good days, so that number grows as you come back.</p>}
        <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
          <button type="button" onClick={onDeck} style={btnDark}>Back to deck</button>
          {now.leftover > 0 && !extra && <button type="button" onClick={onExtra} style={btnLight}>Keep going</button>}
        </div>
      </div>
    );
  }

  const ids = [...new Set(queue.map(q => q.id))];
  const left = new Set(queue.slice(pos).map(q => q.id)).size;
  const ok = feedback && feedback.result !== "wrong";
  const promptSide = item.form === "typed" || item.form === "recall" ? side.prompt : card.term;
  const label = item.form === "learn" ? "New card. Read it, then you'll be asked"
    : item.form === "mc" ? "Choose the right definition"
    : side.question ? (item.form === "typed" ? "Type the answer" : "Say the answer, then check")
    : (item.form === "typed" ? "Type the term" : "Say the term, then check");

  return (
    <div style={wrap}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
        <button type="button" onClick={() => { stopSpeaking(); onExit(); }} style={{ ...btnLight, padding:"6px 14px", fontSize:13 }}>Leave</button>
        <div style={{ flex:1, minWidth:0, textAlign:"center", fontSize:13, fontWeight:700, color:"#1A1814", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{deck.title}</div>
        <div style={{ fontSize:12, color:"#6B675F", whiteSpace:"nowrap" }}>{ids.length - left} / {ids.length}</div>
      </div>
      <div style={{ height:4, background:"#ECEAE4", borderRadius:2, marginBottom:20, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${Math.round((ids.length - left) / ids.length * 100)}%`, background:deck.color, transition:"width 0.4s ease" }} />
      </div>

      <div style={{ position:"relative", ...box, borderTop:`4px solid ${deck.color}`, padding:"34px 24px", textAlign:"center", marginBottom:16 }}>
        <SpeakButton text={item.form === "learn" ? `${card.term}. ${card.definition}` : promptSide} style={{ position:"absolute", top:12, right:12 }} />
        <div style={{ fontSize:10, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", color:"#7A766E", margin:"0 30px 14px" }}>{label}{item.tries ? " · again" : ""}</div>
        <div style={{ fontSize: promptSide.length > 90 ? 18 : 24, fontWeight: promptSide.length > 90 ? 500 : 700, color:"#1A1814", lineHeight:1.45, overflowWrap:"anywhere" }}>{promptSide}</div>
        {item.form === "learn" && <div style={{ fontSize:16, color:"#3A3830", lineHeight:1.65, marginTop:14, paddingTop:14, borderTop:"1px solid #F0EDE8" }}>{card.definition}</div>}
        {card.image && <img src={card.image} alt="" style={{ maxHeight:170, maxWidth:"100%", marginTop:16, borderRadius:10, objectFit:"contain" }} />}
        {revealed && item.form === "recall" && (
          <div style={{ marginTop:16, paddingTop:16, borderTop:"1px solid #F0EDE8", fontSize:18, fontWeight:600, color:"#1A1814", lineHeight:1.55 }}>{side.answer}</div>
        )}
      </div>

      {item.form === "learn" && <button type="button" onClick={learned} style={{ ...btnDark, width:"100%" }}>Got it, ask me</button>}

      {item.form === "mc" && (
        <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
          {options.map((opt, i) => {
            const right = opt === card.definition.trim(), picked = feedback?.given === opt;
            const border = feedback ? (right ? "#2BAE7E" : picked ? "#E85D3F" : "#ECEAE4") : "#ECEAE4";
            const fill = feedback ? (right ? "#F0FDF4" : picked ? "#FEF2F2" : "#fff") : "#fff";
            return (
              <button key={`${pos}-${i}`} type="button" disabled={!!feedback} onClick={() => answerMC(opt)}
                style={{ display:"flex", gap:12, textAlign:"left", padding:"14px 16px", borderRadius:12, border:`2px solid ${border}`, background:fill, color:"#1A1814", fontSize:14.5, lineHeight:1.5, fontFamily:FONT, cursor: feedback ? "default" : "pointer" }}>
                <span style={{ flexShrink:0, width:24, height:24, borderRadius:6, background:"#F7F6F2", color:"#6B675F", fontSize:12, fontWeight:700, display:"inline-flex", alignItems:"center", justifyContent:"center" }}>{i + 1}</span>
                <span style={{ minWidth:0, overflowWrap:"anywhere" }}>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {item.form === "typed" && !feedback && (
        <form key={pos} onSubmit={e => { e.preventDefault(); if (typed.trim()) answerTyped(typed); }} style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          <input ref={inputRef} value={typed} onChange={e => setTyped(e.target.value)} onKeyDown={e => e.stopPropagation()} aria-label="Your answer" placeholder="Type your answer…"
            autoComplete="off" autoCapitalize="off" spellCheck={false} style={{ ...field, flex:"1 1 220px", borderColor:`${deck.color}66` }} />
          <button type="submit" disabled={!typed.trim()} style={{ ...btnDark, opacity: typed.trim() ? 1 : 0.45 }}>Check</button>
          <button type="button" onClick={() => answerTyped("")} style={btnLight}>I don't know</button>
        </form>
      )}

      {item.form === "recall" && (!revealed
        ? <button type="button" onClick={() => setRevealed(true)} style={{ ...btnDark, width:"100%" }}>Show answer</button>
        : (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            <button type="button" onClick={() => selfGrade(false)} style={{ ...btnLight, border:"2px solid #E85D3F", color:"#C2412A", background:"#FEF2F2" }}>I missed it</button>
            <button type="button" onClick={() => selfGrade(true)} style={{ ...btnDark, background:"#1E8A62", color:"#fff" }}>I got it</button>
          </div>
        ))}

      {feedback && (
        <div className="fc-fade-in" role="status">
          <div style={{ padding:"14px 16px", borderRadius:12, background: ok ? "#F0FDF4" : "#FEF2F2", border:`1.5px solid ${ok ? "#2BAE7E" : "#E85D3F"}`, marginBottom:12 }}>
            <div style={{ fontSize:15, fontWeight:800, color: ok ? "#1E8A62" : "#C2412A" }}>
              {feedback.result === "correct" ? "Correct!" : feedback.result === "close" ? "Correct, just check the spelling" : "Not quite. It'll come back in a moment."}
            </div>
            {item.form === "typed" && feedback.result !== "correct" && (
              <div style={{ fontSize:13.5, color:"#5A5752", marginTop:4 }}>Answer: <strong>{side.answer}</strong>{feedback.given ? <> · you wrote “{feedback.given}”</> : null}</div>
            )}
            {feedback.result === "wrong" && (
              <>
                {item.form === "typed" && feedback.given && <div style={{ marginTop:8 }}><button type="button" onClick={wasRight} style={{ ...linkBtn, color:"#4F6EF7" }}>I was right, count it</button></div>}
                <ExplainMiss key={pos} card={card} given={feedback.given} onSave={(why) => save({ ...cards.get(item.id), why })} />
              </>
            )}
            {item.form === "mc" && feedback.result === "correct" && (
              <div style={{ marginTop:6 }}><button type="button" onClick={guessed} style={linkBtn}>I guessed, ask me again</button></div>
            )}
          </div>
          <button type="button" autoFocus onClick={() => finishItem(feedback.result)} style={{ ...btnDark, width:"100%" }}>Next →</button>
        </div>
      )}
    </div>
  );
}
