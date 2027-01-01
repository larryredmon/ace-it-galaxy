// Study engine: memory model, exam plan, today's queue and answer grading.
// Pure functions (no React, no browser) so tests/studyEngine.test.mjs can check them.
//
// The ideas behind it:
//  • FSRS (the scheduler Anki uses) predicts how likely a student is to still know each card.
//  • "Successive relearning": a card is READY only after the student has got it right on
//    3 separate days, including at least once by recalling it (not just picking it from a list).
//  • With a test date, new cards are introduced early, nothing is scheduled past the test,
//    and the last two days review everything.
import { fsrs, generatorParameters, createEmptyCard, Rating, State } from "ts-fsrs";

export const READY_DAYS = 3;
export const DEFAULT_MINUTES = 15;
export const FINAL_REVIEW_DAYS = 2;
export const MAX_TRIES = 3;               // how often a missed card comes back in one session
const NEW_PER_DAY_NO_EXAM = 10;
const REVIEW_SECONDS = 12;                // starting guess; replaced by the student's own pace
const NEW_TO_REVIEW = 2.5;                // learning a new card takes this many reviews' time

const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_short_term: false, enable_fuzz: false, maximum_interval: 365 }));
const RATING = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy };

// ── Dates (the student's own calendar) ──────────────────────────────────────
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function parseDay(key) { const [y, m, d] = String(key).split("-").map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(key, n) { const d = parseDay(key); d.setDate(d.getDate() + n); return dayKey(d); }
export const daysBetween = (from, to) => Math.round((parseDay(to) - parseDay(from)) / 86400000);
const startOfDay = (key) => { const d = parseDay(key); d.setHours(0, 0, 0, 0); return d; };

// ── Cards ───────────────────────────────────────────────────────────────────
export const usableCards = (cards) => (cards || []).filter((c) => String(c?.term || "").trim() && String(c?.definition || "").trim());
export const isNew = (c) => !c.fsrs && !(c.timesCorrect || c.timesWrong);
// Cards studied before this engine existed get credit for one day if they were mostly right.
export const okDaysOf = (c) => c.okDays ?? ((c.timesCorrect || 0) > (c.timesWrong || 0) ? 1 : 0);
export const isReady = (c) => okDaysOf(c) >= READY_DAYS && !!c.recalled && c.lastOk !== false;
export const isDue = (c, now = new Date()) => !c.dueDate || new Date(c.dueDate).getTime() <= now.getTime();

function memory(card, now) {
  const f = card.fsrs;
  if (f) {
    return { due: new Date(f.due), stability: f.s, difficulty: f.d, elapsed_days: 0, scheduled_days: 0, learning_steps: 0,
      reps: f.reps, lapses: f.lapses, state: f.state, last_review: new Date(f.last) };
  }
  if (isNew(card)) return createEmptyCard(now);
  // Carry over progress from the old scheduler.
  const interval = Math.max(1, Number(card.interval) || 1);
  const last = card.lastStudied ? new Date(card.lastStudied) : new Date(now.getTime() - interval * 86400000);
  return { due: new Date(last.getTime() + interval * 86400000), stability: interval,
    difficulty: Math.min(10, Math.max(1, 5 + (2.5 - (card.easeFactor || 2.5)) * 4)),
    elapsed_days: 0, scheduled_days: interval, learning_steps: 0,
    reps: (card.timesCorrect || 0) + (card.timesWrong || 0), lapses: card.timesWrong || 0, state: State.Review, last_review: last };
}

// Chance (0–1) the student can still recall the card at a given moment, with no more studying.
export function recallAt(card, when) {
  if (isNew(card)) return 0;
  const r = scheduler.get_retrievability(memory(card, when), when, false);
  return Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
}

// Record one answer and return the updated card.
//  grade: "again" (wrong) | "hard" | "good" | "easy"
//  recall: the student produced the answer themselves (typed or said it)
//  guess: right, but by guessing, so it doesn't count toward "ready"
export function reviewCard(card, grade, { now = new Date(), examDate = null, recall = false, guess = false, practice = false } = {}) {
  const today = dayKey(now);
  const ok = grade !== "again";
  // Games like matching count as practice: they never move a card's schedule or make it "ready".
  if (practice) {
    return { ...card, okDays: okDaysOf(card), timesCorrect: (card.timesCorrect || 0) + (ok ? 1 : 0), timesWrong: (card.timesWrong || 0) + (ok ? 0 : 1), lastStudied: now.toISOString() };
  }
  const next = {
    ...card,
    timesCorrect: (card.timesCorrect || 0) + (ok ? 1 : 0),
    timesWrong: (card.timesWrong || 0) + (ok ? 0 : 1),
    lastStudied: now.toISOString(),
    lastOk: ok,
    seenDay: today,
  };
  if (!card.firstDay && isNew(card)) next.firstDay = today;

  // The memory model learns from the first answer of the day (repeats minutes later say little),
  // plus the first miss, which always matters.
  if (card.seenDay !== today || (!ok && card.missDay !== today)) {
    const r = scheduler.next(memory(card, now), now, RATING[guess ? "hard" : grade] || Rating.Good).card;
    next.fsrs = { s: r.stability, d: r.difficulty, due: r.due.toISOString(), last: r.last_review.toISOString(), reps: r.reps, lapses: r.lapses, state: r.state };
  }

  const days = okDaysOf(card);
  if (!ok) {
    next.okDays = card.missDay === today ? days : Math.max(0, days - 1);
    next.okDay = null;
    next.missDay = today;
    next.recalled = false;
  } else if (guess) {
    next.okDays = days;
  } else {
    next.okDays = card.okDay === today ? days : days + 1;
    next.okDay = today;
    next.recalled = recall || !!card.recalled;
  }

  // When it comes back. Kept in dueDate/interval so the rest of the app's "due" counts still work.
  let due = today;
  if (ok && !guess) {
    due = next.fsrs ? dayKey(new Date(next.fsrs.due)) : addDays(today, 1);
    if (next.okDays < READY_DAYS) {
      const latest = addDays(today, next.okDays <= 1 ? 1 : 2);
      if (due > latest) due = latest;
    }
    if (examDate && daysBetween(today, examDate) > 0) {
      const dayBefore = addDays(examDate, -1);
      if (due > dayBefore) due = dayBefore;
    }
    if (due <= today) due = addDays(today, 1);
  }
  next.dueDate = startOfDay(due).toISOString();
  next.interval = Math.max(1, daysBetween(today, due));
  return next;
}

// ── The plan ────────────────────────────────────────────────────────────────
// Seconds per card, from the student's own sessions once there are enough of them.
export function paceOf(deck) {
  let seconds = 0, answered = 0;
  for (const v of Object.values(deck.planLog || {})) { seconds += v.seconds || 0; answered += v.answered || 0; }
  return answered >= 20 ? Math.min(30, Math.max(6, seconds / answered)) : REVIEW_SECONDS;
}

// Everything the deck page and the daily session need to know.
export function planFor(deck, { now = new Date() } = {}) {
  const today = dayKey(now);
  const cards = usableCards(deck.cards);
  const examDate = deck.exam?.date || null;
  const minutes = deck.exam?.minutes || DEFAULT_MINUTES;
  const daysLeft = examDate ? daysBetween(today, examDate) : null;
  const past = !!examDate && daysLeft < 0;
  const active = examDate && !past ? examDate : null;
  const secReview = paceOf(deck);
  const secNew = secReview * NEW_TO_REVIEW;

  const fresh = cards.filter(isNew);
  const ready = cards.filter(isReady).length;

  // New cards for today: spread so everything is started before the final review days.
  const startedToday = cards.filter((c) => c.firstDay === today).length;
  const newAtStart = fresh.length + startedToday;
  let quota = NEW_PER_DAY_NO_EXAM;
  if (active) {
    const window = daysLeft - FINAL_REVIEW_DAYS;
    quota = window <= 1 ? newAtStart : Math.max(Math.ceil(newAtStart / window), Math.min(newAtStart, 8));
  }
  const newToday = Math.max(0, Math.min(fresh.length, quota - startedToday));

  // Reviews for today: missed today, due, or (right before the test) everything.
  const finalDays = !!active && daysLeft <= FINAL_REVIEW_DAYS;
  const when = active ? parseDay(active) : now;
  const strength = new Map(cards.map((c) => [c, recallAt(c, when)]));
  const missedToday = (c) => c.missDay === today && c.okDay !== today;
  const reviews = cards
    .filter((c) => !isNew(c) && c.okDay !== today && (missedToday(c) || isDue(c, now) || finalDays))
    .sort((a, b) => (missedToday(b) - missedToday(a)) || (strength.get(a) - strength.get(b)));

  // Fit it into the student's daily minutes (new cards get at most 60% when reviews are waiting).
  const budget = minutes * 60;
  const newFit = newToday ? Math.max(1, Math.min(newToday, Math.floor((budget * (reviews.length ? 0.6 : 1)) / secNew))) : 0;
  const reviewFit = reviews.length ? Math.max(1, Math.min(reviews.length, Math.floor((budget - newFit * secNew) / secReview))) : 0;
  const newCards = fresh.slice(0, newFit);
  const reviewCards = reviews.slice(0, reviewFit);

  // Minutes a day it would take to get every card ready by the test.
  let neededMinutes = 0;
  if (active) {
    const studyDays = Math.max(1, daysLeft);
    let work = 0;
    for (const c of cards) {
      if (isReady(c)) continue;
      work += Math.min(studyDays, Math.max(1, READY_DAYS - okDaysOf(c))) * secReview + (isNew(c) ? secNew : 0);
    }
    neededMinutes = Math.ceil(work / studyDays / 60);
  }

  const recall = cards.length ? cards.reduce((n, c) => n + strength.get(c), 0) / cards.length : 0;
  let status = "none";
  if (active) status = ready === cards.length && cards.length ? "ready" : daysLeft < READY_DAYS ? "cramming" : neededMinutes > minutes ? "behind" : "on-track";

  return {
    today, examDate, daysLeft, past, minutes, status, neededMinutes,
    total: cards.length, ready, fresh: fresh.length, recall,
    newCards, reviewCards,
    leftover: (reviews.length - reviewCards.length) + (newToday - newCards.length),
    estMinutes: newCards.length || reviewCards.length ? Math.max(1, Math.round((newCards.length * secNew + reviewCards.length * secReview) / 60)) : 0,
  };
}

// Extra practice after today's plan is finished: the shakiest cards first.
export function extraCards(deck, { now = new Date(), limit = 15 } = {}) {
  const cards = usableCards(deck.cards);
  const when = deck.exam?.date && daysBetween(dayKey(now), deck.exam.date) >= 0 ? parseDay(deck.exam.date) : now;
  const seen = cards.filter((c) => !isNew(c)).sort((a, b) => (isReady(a) - isReady(b)) || (recallAt(a, when) - recallAt(b, when)));
  return [...seen, ...cards.filter(isNew)].slice(0, limit);
}

// Mix new cards in between reviews, and avoid the same topic twice in a row where possible.
export function interleave(reviews, fresh) {
  const out = [];
  const every = fresh.length ? Math.max(1, Math.round(reviews.length / fresh.length)) : 0;
  let f = 0;
  reviews.forEach((c, i) => { out.push(c); if (every && (i + 1) % every === 0 && f < fresh.length) out.push(fresh[f++]); });
  while (f < fresh.length) out.push(fresh[f++]);
  for (let i = 1; i < out.length; i++) {
    if (!out[i].topic || out[i].topic !== out[i - 1].topic) continue;
    const j = out.findIndex((c, k) => k > i && c.topic !== out[i - 1].topic);
    if (j > -1) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Questions and grading ───────────────────────────────────────────────────
export const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Works for any alphabet (Spanish, Japanese, Korean, Greek…), ignores accents, case and punctuation.
export const normalize = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().replace(/^(the|a|an) (?=.)/, "");

export function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// "correct", "close" (small typo, still counts) or "wrong".
// others = the deck's other possible answers: typing one of those is wrong, not a typo (DNA vs RNA).
export function gradeTyped(answer, expected, others = []) {
  const a = normalize(answer), e = normalize(expected);
  if (!a) return "wrong";
  if (a === e) return "correct";
  if (e.length <= 4) return "wrong";
  // Numbers and single letters carry the meaning: "World War 1" / "World War 2", "Hepatitis A" / "B".
  const marks = (s) => (s.match(/\d+|(?<=^| )\p{L}(?= |$)/gu) || []).join();
  if (marks(a) !== marks(e)) return "wrong";
  if (others.some((o) => normalize(o) === a)) return "wrong";
  return editDistance(a, e) <= Math.max(1, Math.floor(e.length * 0.2)) ? "close" : "wrong";
}

// Which side to show, which side the student has to produce, and whether it's short enough to type.
export function recallSide(card) {
  const term = String(card.term || "").trim(), definition = String(card.definition || "").trim();
  // "What causes tides?" / "The Moon": the question is the prompt.
  let question = /\?$/.test(term) || (term.length > definition.length && definition.length <= 40);
  // If the definition gives the term away, ask for the definition instead.
  if (!question && normalize(term) && ` ${normalize(definition)} `.includes(` ${normalize(term)} `)) question = true;
  const prompt = question ? term : definition, answer = question ? definition : term;
  return { prompt, answer, question, typed: answer.length <= 40 && answer.split(/\s+/).length <= 5 };
}

export const canChoose = (cards) => new Set(usableCards(cards).map((c) => c.definition.trim())).size >= 4;

export function choicesFor(card, cards) {
  const right = card.definition.trim();
  const wrong = [...new Set(shuffle(usableCards(cards)).map((c) => c.definition.trim()).filter((d) => d !== right))].slice(0, 3);
  return shuffle([right, ...wrong]);
}

// New card → learn it; not yet recalled on any day → choose it; after that → recall it.
export function formFor(card, choosable) {
  if (isNew(card)) return "learn";
  if (okDaysOf(card) === 0 && choosable) return "mc";
  return recallSide(card).typed ? "typed" : "recall";
}

// ── Daily log, streak, results ──────────────────────────────────────────────
export function logDay(planLog, { answered = 0, correct = 0, seconds = 0, done = false }, now = new Date()) {
  const key = dayKey(now);
  const old = planLog?.[key] || {};
  const next = { ...(planLog || {}), [key]: {
    answered: (old.answered || 0) + answered, correct: (old.correct || 0) + correct,
    seconds: (old.seconds || 0) + Math.round(seconds), done: !!old.done || done } };
  const cutoff = addDays(key, -180);
  for (const k of Object.keys(next)) if (k < cutoff) delete next[k];
  return next;
}

// Days in a row (up to today) the student finished a day's plan in any deck.
export function planStreak(decks, now = new Date()) {
  const done = new Set();
  for (const d of decks || []) for (const [k, v] of Object.entries(d.planLog || {})) if (v.done) done.add(k);
  let day = dayKey(now);
  if (!done.has(day)) day = addDays(day, -1); // today isn't over yet
  let n = 0;
  while (done.has(day)) { n++; day = addDays(day, -1); }
  return n;
}

// How closely the plan was followed, for the "how did it go?" results.
export function planFollowed(deck) {
  const exam = deck.exam;
  if (!exam?.date || !exam.setOn) return { daysDone: 0, daysPlanned: 0 };
  const daysPlanned = Math.max(1, daysBetween(exam.setOn, exam.date));
  const daysDone = Object.entries(deck.planLog || {}).filter(([k, v]) => v.done && k >= exam.setOn && k < exam.date).length;
  return { daysDone, daysPlanned };
}

// ── Calendar reminder (.ics file: works with Apple, Google and Outlook calendars) ──
export function reminderICS({ title, examDate, time = "17:00", minutes = DEFAULT_MINUTES, url, now = new Date() }) {
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const ymd = (k) => k.replace(/-/g, "");
  const hm = /^\d\d:\d\d$/.test(time) ? time.replace(":", "") + "00" : "170000";
  const today = dayKey(now);
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const id = `${ymd(examDate)}-${now.getTime().toString(36)}@aceitgalaxy.com`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ace It Galaxy//Study Plan//EN"];
  if (today < examDate) {
    lines.push("BEGIN:VEVENT", `UID:study-${id}`, `DTSTAMP:${stamp}`,
      `DTSTART:${ymd(today)}T${hm}`, `DURATION:PT${Math.max(5, Math.round(minutes))}M`,
      `RRULE:FREQ=DAILY;UNTIL=${ymd(addDays(examDate, -1))}T235959`,
      `SUMMARY:${esc(`Study ${minutes} min: ${title}`)}`, `DESCRIPTION:${esc(`Today's plan is ready: ${url}`)}`, `URL:${url}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${esc(`Time to study ${title}`)}`, "END:VALARM", "END:VEVENT");
  }
  lines.push("BEGIN:VEVENT", `UID:test-${id}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(examDate)}`,
    `DTEND;VALUE=DATE:${ymd(addDays(examDate, 1))}`, `SUMMARY:${esc(`Test day: ${title}`)}`, "END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

// ── Free deck check (no AI) ─────────────────────────────────────────────────
export function checkDeck(cards) {
  const issues = [];
  const terms = new Map(), defs = new Map();
  (cards || []).forEach((c, i) => {
    const term = String(c.term || "").trim(), def = String(c.definition || "").trim();
    const add = (type, message) => issues.push({ id: c.id, n: i + 1, term: term || "(no term)", type, message });
    if (!term && !def) return;
    if (!term || !def) { add("empty", `Missing its ${!term ? "term" : "definition"}, so it's left out of study sessions.`); return; }
    if (def.length > 220) add("long", "Long definition. Two shorter cards are easier to remember.");
    if (normalize(term) && ` ${normalize(def)} `.includes(` ${normalize(term)} `)) add("giveaway", "The definition contains the term, which gives the answer away.");
    const t = normalize(term), d = normalize(def);
    if (t && terms.has(t)) add("duplicate", `Same term as card ${terms.get(t)}.`); else if (t) terms.set(t, i + 1);
    if (d && defs.has(d)) add("duplicate", `Same definition as card ${defs.get(d)}, so multiple choice can't tell them apart.`); else if (d) defs.set(d, i + 1);
  });
  return issues;
}
