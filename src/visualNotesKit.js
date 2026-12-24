// Visual Notes: one-page illustrated study sheets inside Brain Map.
// Data helpers, starter template and the Ace prompt live here (no components),
// so VisualNotes.jsx stays a component-only file.

export const VN_COLORS = ["#3B82F6", "#22A06B", "#F59E0B", "#E0457B", "#8B5CF6", "#14B8A6", "#F97316", "#64748B"];

// Line icons from shared.jsx that work as study-sheet pictures.
export const VN_ICONS = [
  "bulb", "brain", "bolt", "target", "check", "x", "alert", "book", "books", "cap", "chart", "trend",
  "clock", "hourglass", "calendar", "heart", "user", "home", "globe", "map", "pin", "link", "refresh",
  "scale", "gear", "eye", "chat", "fire", "rocket", "sun", "dollar", "stethoscope", "search", "sparkle",
  "arrowRight", "pen", "text", "camera", "mic", "volume", "crown", "box", "palette", "hash", "laptop", "wave", "cards",
];

let seq = 0;
export const vnId = (p = "v") => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.floor(Math.random() * 1e4)}`;

const item = (icon, label, text) => ({ id: vnId("i"), icon, label, text });

// A blank-but-guided sheet for students who build it themselves.
export const blankSheet = (title = "") => ({
  title: title || "Your topic",
  subtitle: "What it is, in a few words",
  tagline: "One sentence that sums up the big idea.",
  sections: [
    { id: vnId("s"), title: "Key ideas", color: VN_COLORS[0], items: [item("bulb", "Idea", "Explain it in one line."), item("target", "Why it matters", "Where it shows up.")] },
    { id: vnId("s"), title: "Key terms", color: VN_COLORS[1], items: [item("book", "Term", "Short definition."), item("book", "Term", "Short definition.")] },
    { id: vnId("s"), title: "Examples", color: VN_COLORS[2], items: [item("pin", "Example", "A real case or problem.")] },
  ],
  flow: { title: "How it works", steps: [item("target", "Step 1", "What happens first."), item("arrowRight", "Step 2", "What happens next."), item("check", "Result", "How it ends.")] },
  takeaway: "The one thing to remember for the test.",
  myth: { myth: "A common mistake students make.", reality: "What's actually true." },
});

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const okIcon = (i) => (VN_ICONS.includes(i) ? i : "bulb");

// Make any AI or saved sheet safe to render: right shapes, sane lengths, ids everywhere.
export const cleanSheet = (raw = {}) => {
  const items = (arr, max) => (Array.isArray(arr) ? arr : []).slice(0, max).map((x) => ({
    id: x?.id || vnId("i"), icon: okIcon(x?.icon), label: clip(x?.label, 60), text: clip(x?.text, 220),
  })).filter((x) => x.label || x.text);
  const sections = (Array.isArray(raw.sections) ? raw.sections : []).slice(0, 8).map((s, i) => ({
    id: s?.id || vnId("s"), title: clip(s?.title, 50) || `Section ${i + 1}`,
    color: VN_COLORS.includes(s?.color) ? s.color : VN_COLORS[i % VN_COLORS.length],
    items: items(s?.items, 8),
  }));
  const steps = items(raw.flow?.steps, 6);
  return {
    title: clip(raw.title, 80) || "Untitled",
    subtitle: clip(raw.subtitle, 120),
    tagline: clip(raw.tagline, 220),
    sections,
    flow: steps.length ? { title: clip(raw.flow?.title, 50) || "How it works", steps } : null,
    takeaway: clip(raw.takeaway, 300),
    myth: raw.myth && (raw.myth.myth || raw.myth.reality) ? { myth: clip(raw.myth.myth, 220), reality: clip(raw.myth.reality, 300) } : null,
  };
};

export const sheetPrompt = (topic, notes) => `You are Ace, a study assistant. Make a one-page visual study sheet${topic ? ` about "${topic}"` : ""}${notes ? " from the student's material below" : ""}.

Rules:
- Accurate, clear and written for a student. Plain text only: no emoji, no markdown.
- 3 or 4 sections, each with 3 to 5 items. Item labels are 1 to 4 words; item text is one short sentence (under 20 words).
- "flow": 3 to 5 steps only if the topic has a real process or cause-and-effect chain; otherwise use null.
- "takeaway": the single most important idea, 1 to 2 sentences.
- "myth": a common misconception and the truth, only if one really exists; otherwise null.
- Every "icon" must be one of: ${VN_ICONS.join(", ")}.
- Use only facts you are confident about${notes ? ", and stay close to the student's material" : ""}.

Respond ONLY with JSON in this shape:
{"title":"...","subtitle":"...","tagline":"...","sections":[{"title":"...","items":[{"icon":"bulb","label":"...","text":"..."}]}],"flow":{"title":"...","steps":[{"icon":"target","label":"...","text":"..."}]},"takeaway":"...","myth":{"myth":"...","reality":"..."}}${notes ? `\n\nStudent's material:\n${String(notes).slice(0, 6000)}` : ""}`;

export const parseSheet = (txt) => {
  const s = String(txt || "").replace(/```json|```/g, "").trim();
  const start = s.indexOf("{"), end = s.lastIndexOf("}");
  return cleanSheet(JSON.parse(start >= 0 ? s.slice(start, end + 1) : s));
};

export const deckToNotes = (deck) => (deck?.cards || []).slice(0, 120).map((c) => `${c.term || c.front || ""}: ${c.definition || c.back || ""}`).join("\n");
