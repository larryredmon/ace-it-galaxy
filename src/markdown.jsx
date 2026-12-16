// Turns the light formatting AI answers use (headings, lists, **bold**, *italic*, `code`, > quotes)
// into clean text on screen, so students never see raw symbols.

function inline(text, key, accent) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("**") || t.startsWith("__")) out.push(<strong key={`${key}-${i++}`}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("`")) out.push(<code key={`${key}-${i++}`} style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "0.9em", background: "rgba(0,0,0,0.05)", borderRadius: 5, padding: "1px 5px" }}>{t.slice(1, -1)}</code>);
    else out.push(<em key={`${key}-${i++}`}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Plain text with the formatting symbols removed (for read-aloud, copying, sentence splitting). */
export function stripMarkdown(text = "") {
  return String(text)
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, "$1$2")
    .replace(/\*([^*\s][^*]*)\*|_([^_\s][^_]*)_/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^-{3,}$/gm, "");
}

export function Markdown({ text = "", accent = "#4898E8", size = 14, color = "#1A1814", lineHeight = 1.7, style }) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  const blocks = [];
  let list = null; // { type: "ul"|"ol", items: [] }
  const flush = () => { if (list) { blocks.push(list); list = null; } };
  lines.forEach((raw) => {
    const line = raw.replace(/\s+$/, "");
    let m;
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (!list || list.type !== "ul") { flush(); list = { type: "ul", items: [] }; } list.items.push(m[1]); return; }
    if ((m = line.match(/^\s*(\d+)[.)]\s+(.*)/))) { if (!list || list.type !== "ol") { flush(); list = { type: "ol", items: [], start: +m[1] }; } list.items.push(m[2]); return; }
    flush();
    if (!line.trim()) { blocks.push({ type: "gap" }); return; }
    if ((m = line.match(/^(#{1,6})\s+(.*)/))) { blocks.push({ type: "h", level: m[1].length, text: m[2].replace(/\*\*/g, "") }); return; }
    if (/^-{3,}$/.test(line.trim())) { blocks.push({ type: "hr" }); return; }
    if ((m = line.match(/^\s*>\s?(.*)/))) { blocks.push({ type: "quote", text: m[1] }); return; }
    if (/^\*\*[^*]+\*\*:?$/.test(line.trim())) { blocks.push({ type: "h", level: 4, text: line.trim().replace(/\*\*|:$/g, "") }); return; }
    blocks.push({ type: "p", text: line });
  });
  flush();
  while (blocks.length && blocks[0].type === "gap") blocks.shift();
  while (blocks.length && blocks[blocks.length - 1].type === "gap") blocks.pop();

  return (
    <div style={{ textAlign: "left", color, fontSize: size, lineHeight, ...style }}>
      {blocks.map((b, i) => {
        if (b.type === "gap") return <div key={i} style={{ height: size * 0.5 }} />;
        if (b.type === "hr") return <hr key={i} style={{ border: "none", borderTop: "1px solid rgba(0,0,0,0.1)", margin: `${size}px 0` }} />;
        if (b.type === "h") {
          const fs = b.level === 1 ? size * 1.45 : b.level === 2 ? size * 1.22 : size * 1.05;
          return <div key={i} role="heading" aria-level={Math.min(b.level + 2, 6)} style={{ fontWeight: 700, fontSize: fs, lineHeight: 1.3, margin: `${i ? size * 1.1 : 0}px 0 ${size * 0.4}px`, color }}>{inline(b.text, i, accent)}</div>;
        }
        if (b.type === "quote") return <div key={i} style={{ borderLeft: `3px solid ${accent}`, padding: "2px 0 2px 12px", margin: `${size * 0.4}px 0`, color: "rgba(0,0,0,0.7)" }}>{inline(b.text, i, accent)}</div>;
        if (b.type === "ul" || b.type === "ol") {
          const Tag = b.type;
          return (
            <Tag key={i} start={b.start} style={{ margin: `${size * 0.3}px 0`, paddingLeft: size * 1.6 }}>
              {b.items.map((it, j) => <li key={j} style={{ margin: `${size * 0.2}px 0`, paddingLeft: 2 }}>{inline(it, `${i}-${j}`, accent)}</li>)}
            </Tag>
          );
        }
        return <p key={i} style={{ margin: `${size * 0.25}px 0` }}>{inline(b.text, i, accent)}</p>;
      })}
    </div>
  );
}
