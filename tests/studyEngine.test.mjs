// node tests/studyEngine.test.mjs
import assert from "node:assert/strict";
import * as E from "../src/study/engine.js";

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error("FAIL:", name, "\n ", e.message); process.exitCode = 1; } };
const at = (key, h = 12) => { const d = E.parseDay(key); d.setHours(h, 0, 0, 0); return d; };
const card = (id, term = `term ${id}`, definition = `definition number ${id}`) => ({ id, term, definition });
const deck = (n, exam) => ({ id: 1, title: "Bio", cards: Array.from({ length: n }, (_, i) => card(i + 1)), exam });

test("dates survive month ends and daylight saving", () => {
  assert.equal(E.addDays("2027-01-31", 1), "2027-02-01");
  assert.equal(E.addDays("2027-03-13", 2), "2027-03-15");
  assert.equal(E.daysBetween("2027-03-13", "2027-03-15"), 2);
  assert.equal(E.daysBetween("2027-01-01", "2026-12-31"), -1);
});

test("a card needs 3 separate days and a recall to be ready", () => {
  let c = card(1);
  c = E.reviewCard(c, "good", { now: at("2027-01-01") });
  c = E.reviewCard(c, "good", { now: at("2027-01-01", 13), recall: true });
  assert.equal(c.okDays, 1, "two right answers on one day count once");
  c = E.reviewCard(c, "good", { now: at("2027-01-02") });
  assert.equal(E.isReady(c), false);
  c = E.reviewCard(c, "good", { now: at("2027-01-04"), recall: true });
  assert.equal(c.okDays, 3);
  assert.equal(E.isReady(c), true);
});

test("recognition alone never makes a card ready", () => {
  let c = card(1);
  for (const d of ["2027-01-01", "2027-01-02", "2027-01-04", "2027-01-08"]) c = E.reviewCard(c, "good", { now: at(d) });
  assert.equal(E.isReady(c), false);
});

test("a miss sets a card back and keeps it due today", () => {
  let c = card(1);
  c = E.reviewCard(c, "good", { now: at("2027-01-01") });
  c = E.reviewCard(c, "good", { now: at("2027-01-02"), recall: true });
  c = E.reviewCard(c, "again", { now: at("2027-01-04") });
  assert.equal(c.okDays, 1);
  assert.equal(E.isDue(c, at("2027-01-04", 23)), true);
  c = E.reviewCard(c, "again", { now: at("2027-01-04", 13) });
  assert.equal(c.okDays, 1, "missing it twice the same day only costs one step");
  c = E.reviewCard(c, "good", { now: at("2027-01-04", 14), recall: true });
  assert.equal(c.okDays, 2);
});

test("a guess doesn't count and the card stays in today's work", () => {
  const c = E.reviewCard(card(1), "good", { now: at("2027-01-01"), guess: true });
  assert.equal(c.okDays, 0);
  assert.notEqual(c.okDay, "2027-01-01");
  assert.equal(E.isDue(c, at("2027-01-01", 20)), true);
});

test("nothing is scheduled on or after the test", () => {
  let c = card(1);
  for (const d of ["2027-01-01", "2027-01-02", "2027-01-04"]) c = E.reviewCard(c, "easy", { now: at(d), examDate: "2027-01-06", recall: true });
  assert.ok(E.dayKey(new Date(c.dueDate)) <= "2027-01-05", c.dueDate);
});

test("memory fades over time and unseen cards count as unknown", () => {
  assert.equal(E.recallAt(card(1), at("2027-01-05")), 0);
  const c = E.reviewCard(card(1), "good", { now: at("2027-01-01") });
  const soon = E.recallAt(c, at("2027-01-02")), later = E.recallAt(c, at("2027-02-01"));
  assert.ok(soon > later && soon <= 1 && later >= 0, `${soon} ${later}`);
});

test("progress from the old scheduler carries over", () => {
  const old = { ...card(1), timesCorrect: 4, timesWrong: 0, interval: 10, easeFactor: 2.5, lastStudied: at("2027-01-01").toISOString(), dueDate: at("2027-01-11").toISOString() };
  assert.equal(E.isNew(old), false);
  assert.equal(E.okDaysOf(old), 1);
  assert.ok(E.recallAt(old, at("2027-01-05")) > 0.9);
  const next = E.reviewCard(old, "good", { now: at("2027-01-11") });
  assert.ok(next.fsrs.s > 10, "a successful review makes the memory stronger");
});

test("the plan spreads new cards and fits the daily minutes", () => {
  const d = deck(60, { date: "2027-01-13", minutes: 15 });
  const p = E.planFor(d, { now: at("2027-01-01") });
  assert.equal(p.daysLeft, 12);
  assert.equal(p.newCards.length, 8);
  assert.equal(p.reviewCards.length, 0);
  assert.equal(p.status, "on-track");
  assert.ok(p.estMinutes <= 15);
});

test("the plan says so when the minutes aren't enough", () => {
  const p = E.planFor(deck(200, { date: "2027-01-06", minutes: 10 }), { now: at("2027-01-01") });
  assert.equal(p.status, "behind");
  assert.ok(p.neededMinutes > 10);
  assert.ok(p.leftover > 0);
});

test("following the plan gets a deck ready before the test", () => {
  let d = deck(40, { date: "2027-01-11", minutes: 20 });
  for (let i = 0; i < 10; i++) {
    const day = E.addDays("2027-01-01", i);
    for (let round = 0; round < 3; round++) {
      const p = E.planFor(d, { now: at(day) });
      const todo = E.interleave(p.reviewCards, p.newCards);
      if (!todo.length) break;
      for (const c of todo) {
        const done = E.reviewCard(c, "good", { now: at(day), examDate: d.exam.date, recall: !E.isNew(c) });
        d = { ...d, cards: d.cards.map((x) => (x.id === c.id ? done : x)) };
      }
    }
  }
  const p = E.planFor(d, { now: at("2027-01-10") });
  assert.equal(p.fresh, 0);
  assert.equal(p.ready, 40, `only ${p.ready} ready`);
  assert.ok(p.recall > 0.9, String(p.recall));
});

test("the last two days review everything not yet done today", () => {
  let d = deck(5, { date: "2027-01-20", minutes: 15 });
  d.cards = d.cards.map((c) => E.reviewCard(c, "easy", { now: at("2027-01-16"), recall: true }));
  d.cards = d.cards.map((c) => ({ ...c, dueDate: at("2027-02-01").toISOString() }));
  assert.equal(E.planFor(d, { now: at("2027-01-17") }).reviewCards.length, 0);
  assert.equal(E.planFor(d, { now: at("2027-01-18") }).reviewCards.length, 5);
});

test("a passed test is flagged, and decks without a date still plan", () => {
  assert.equal(E.planFor(deck(5, { date: "2026-12-30" }), { now: at("2027-01-01") }).past, true);
  const p = E.planFor(deck(30), { now: at("2027-01-01") });
  assert.equal(p.status, "none");
  assert.equal(p.newCards.length, 10);
});

test("empty and half-empty cards are left out", () => {
  const p = E.planFor({ cards: [card(1), { id: 2, term: "x", definition: "" }, { id: 3, term: "", definition: "" }] }, { now: at("2027-01-01") });
  assert.equal(p.total, 1);
  assert.equal(E.planFor({ cards: [] }).total, 0);
});

test("typed answers: typos pass, different answers don't", () => {
  assert.equal(E.gradeTyped("Mitochondria", "mitochondria"), "correct");
  assert.equal(E.gradeTyped("the nucleus", "Nucleus"), "correct");
  assert.equal(E.gradeTyped("mitocondria", "mitochondria"), "close");
  assert.equal(E.gradeTyped("meiosis", "mitosis"), "wrong");
  assert.equal(E.gradeTyped("RNA", "DNA"), "wrong");
  assert.equal(E.gradeTyped("World War 1", "World War 2"), "wrong");
  assert.equal(E.gradeTyped("Hepatitis", "Hepatitis A"), "wrong");
  assert.equal(E.gradeTyped("ilium", "ileum", ["ilium"]), "wrong");
  assert.equal(E.gradeTyped("cafe", "Café"), "correct");
  assert.equal(E.gradeTyped("ありがとう", "ありがとう"), "correct");
  assert.equal(E.gradeTyped("спасибо", "Спасибо"), "correct");
  assert.equal(E.gradeTyped("", "anything"), "wrong");
});

test("question form follows mastery", () => {
  const c = card(1, "Osmosis", "Water moving across a membrane");
  assert.equal(E.formFor(c, true), "learn");
  assert.equal(E.formFor({ ...c, timesWrong: 1, okDays: 0 }, true), "mc");
  assert.equal(E.formFor({ ...c, timesCorrect: 1, okDays: 1 }, true), "typed");
  assert.equal(E.recallSide(c).answer, "Osmosis");
  const q = card(2, "What causes tides?", "The Moon");
  assert.equal(E.recallSide(q).answer, "The Moon");
  const give = card(3, "cell", "The cell is the basic unit of life and is found in all living things");
  assert.equal(E.recallSide(give).answer, give.definition);
  assert.equal(E.formFor({ ...give, timesCorrect: 1, okDays: 1 }, true), "recall");
});

test("multiple choice has one right answer among four different ones", () => {
  const cards = deck(8).cards;
  const opts = E.choicesFor(cards[0], cards);
  assert.equal(new Set(opts).size, 4);
  assert.ok(opts.includes(cards[0].definition));
  assert.equal(E.canChoose(cards.slice(0, 3)), false);
});

test("interleave keeps every card and mixes topics", () => {
  const r = ["a", "a", "a", "b", "b", "b"].map((t, i) => ({ id: i, topic: t }));
  const out = E.interleave(r, [{ id: 10 }, { id: 11 }]);
  assert.equal(out.length, 8);
  assert.equal(new Set(out.map((c) => c.id)).size, 8);
});

test("plan streak counts finished days across decks", () => {
  let log = E.logDay({}, { answered: 5, done: true }, at("2026-12-30"));
  log = E.logDay(log, { answered: 5, done: true }, at("2026-12-31"));
  const other = E.logDay({}, { done: true }, at("2026-12-29"));
  assert.equal(E.planStreak([{ planLog: log }, { planLog: other }], at("2027-01-01")), 3);
  assert.equal(E.planStreak([{ planLog: log }], at("2027-01-03")), 0);
});

test("calendar reminder is a valid daily event ending before the test", () => {
  const ics = E.reminderICS({ title: "Bio, unit 2", examDate: "2027-01-10", time: "18:30", minutes: 15, url: "https://www.aceitgalaxy.com/flashcards", now: at("2027-01-01") });
  assert.match(ics, /DTSTART:20270101T183000\r\n/);
  assert.match(ics, /UNTIL=20270109T235959/);
  assert.match(ics, /SUMMARY:Study 15 min: Bio\\, unit 2/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270110/);
  assert.equal(ics.split("BEGIN:VEVENT").length, 3);
});

test("deck check finds the usual problems", () => {
  const types = E.checkDeck([
    card(1, "Atom", "Smallest unit of matter"), card(2, "atom", "Another one"),
    card(3, "Ion", "An ion is a charged atom"), card(4, "Gas", ""), card(5, "Long", "x ".repeat(200)),
  ]).map((i) => i.type);
  assert.deepEqual(types.sort(), ["duplicate", "empty", "giveaway", "long"]);
});

test("matching practice never moves a card's schedule", () => {
  let c = E.reviewCard(card(1), "good", { now: at("2027-01-01") });
  c = E.reviewCard(c, "good", { now: at("2027-01-02"), recall: true });
  const after = E.reviewCard(c, "good", { now: at("2027-01-02", 15), practice: true });
  assert.equal(after.dueDate, c.dueDate);
  assert.deepEqual(after.fsrs, c.fsrs);
  assert.equal(after.okDays, c.okDays);
  assert.equal(after.timesCorrect, c.timesCorrect + 1);
  const fresh = E.reviewCard(card(2), "good", { now: at("2027-01-02"), practice: true });
  assert.equal(fresh.okDays, 0, "a game alone gives no ready credit");
});

console.log(`studyEngine: ${passed} passed${process.exitCode ? ", some FAILED" : ""}`);
