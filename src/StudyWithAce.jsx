import { useState } from "react";

// "Study with Ace" — a small corner card that plays the Study With Ace & Biscuit
// lofi mixes from YouTube while students study.
//
// Rules this follows (YouTube embed terms + our privacy policy):
// - Nothing loads from YouTube until the student presses play (thumbnail first),
//   and it uses YouTube's privacy-enhanced (youtube-nocookie.com) player.
// - Click-to-play only, never autoplay on page load.
// - It sits under app menus and pop-ups (z-index 140) so it never blocks them.
// - The player stays visible while it plays, at least 200px tall. "Hide" stops the music.
//
// To add a mix: put its YouTube video ID first in this list (long-form videos only;
// Shorts don't count toward watch hours).
const STUDY_MIXES = [
  { id: "iddlmPQX3IM", title: "Rainy Night Lofi · 1 hour" },
];
const CHANNEL_URL = "https://www.youtube.com/@AceItGalaxy";

const GOLD = "#F5C842";
const KEY = "aig_swa_open";

export default function StudyWithAce() {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [playing, setPlaying] = useState(false);
  const [idx, setIdx] = useState(0);
  const mix = STUDY_MIXES[idx % STUDY_MIXES.length];

  const setOpenSaved = (v) => {
    setOpen(v);
    if (!v) setPlaying(false); // hiding stops the music
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* private mode */ }
  };

  const css = `
    .swa-wrap{position:fixed;left:16px;bottom:16px;z-index:140;font-family:'DM Sans',sans-serif}
    .swa-pill{display:flex;align-items:center;gap:9px;background:#15121F;color:#F7F6F2;border:1px solid rgba(245,200,66,0.28);border-radius:999px;padding:7px 16px 7px 7px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 8px 28px rgba(0,0,0,0.28);transition:transform .15s, box-shadow .15s}
    .swa-pill:hover{transform:translateY(-2px);box-shadow:0 12px 34px rgba(0,0,0,0.34)}
    .swa-card{box-sizing:border-box;width:384px;background:#15121F;color:#F7F6F2;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:12px;box-shadow:0 20px 60px rgba(0,0,0,0.4)}
    .swa-btn{background:none;border:none;color:rgba(247,246,242,0.6);font-size:12px;font-weight:700;cursor:pointer;padding:6px 8px;border-radius:8px}
    .swa-btn:hover{color:#fff;background:rgba(255,255,255,0.06)}
    .swa-link{color:rgba(247,246,242,0.6);font-size:12px;font-weight:600;text-decoration:none}
    .swa-link:hover{color:${GOLD}}
    .swa-thumb{position:relative;display:block;width:100%;height:202px;border:none;padding:0;border-radius:12px;overflow:hidden;cursor:pointer;background:#000}
    .swa-thumb img{width:100%;height:100%;object-fit:cover;display:block;opacity:.85;transition:opacity .15s}
    .swa-thumb:hover img{opacity:1}
    @media (max-width:640px){
      .swa-wrap{left:10px;bottom:10px}
      .swa-card{width:calc(100vw - 20px);max-width:380px}
      .swa-pill{padding:6px}
      .swa-pill-label{display:none}
    }
  `;

  if (!open) {
    return (
      <div className="swa-wrap">
        <style>{css}</style>
        <button className="swa-pill" onClick={() => setOpenSaved(true)} aria-label="Open Study with Ace music player">
          <img src="/mascots/ace-owl.webp" alt="" width={26} height={26} style={{ width:26, height:26, objectFit:"contain", borderRadius:"50%", background:"rgba(245,200,66,0.12)" }} />
          <span className="swa-pill-label">Study music</span>
          <span className="swa-pill-label" style={{ color: GOLD }}>♪</span>
        </button>
      </div>
    );
  }

  return (
    <div className="swa-wrap">
      <style>{css}</style>
      <div className="swa-card" role="region" aria-label="Study with Ace music player">
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10, gap:8 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:0 }}>
            <img src="/mascots/ace-owl.webp" alt="" width={22} height={22} style={{ width:22, height:22, objectFit:"contain" }} />
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:13, fontWeight:800, letterSpacing:0.2 }}>Study with Ace &amp; Biscuit</div>
              <div style={{ fontSize:11.5, color:"rgba(247,246,242,0.5)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{mix.title}</div>
            </div>
          </div>
          <button className="swa-btn" onClick={() => setOpenSaved(false)} title={playing ? "Stops the music" : "Hide"}>{playing ? "Stop & hide" : "Hide"}</button>
        </div>

        {playing ? (
          <iframe
            key={mix.id}
            title={`Study with Ace: ${mix.title}`}
            src={`https://www.youtube-nocookie.com/embed/${mix.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            style={{ display:"block", width:"100%", height:202, border:0, borderRadius:12, background:"#000" }}
          />
        ) : (
          <button className="swa-thumb" onClick={() => setPlaying(true)} aria-label={`Play ${mix.title}`}>
            <img src={`https://i.ytimg.com/vi/${mix.id}/hqdefault.jpg`} alt="" loading="lazy" />
            <span style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ width:58, height:58, borderRadius:"50%", background:GOLD, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 8px 28px rgba(0,0,0,0.45)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#1A1814"><path d="M8 5v14l11-7z"/></svg>
              </span>
            </span>
            <span style={{ position:"absolute", left:10, bottom:8, fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.85)", textShadow:"0 1px 6px rgba(0,0,0,0.7)" }}>Plays from YouTube</span>
          </button>
        )}

        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:10, gap:10 }}>
          <div style={{ display:"flex", gap:14 }}>
            <a className="swa-link" href={`https://www.youtube.com/watch?v=${mix.id}`} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
            <a className="swa-link" href={`${CHANNEL_URL}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer">Subscribe</a>
          </div>
          {STUDY_MIXES.length > 1 && (
            <button className="swa-btn" onClick={() => setIdx(i => (i + 1) % STUDY_MIXES.length)}>Next mix →</button>
          )}
        </div>
      </div>
    </div>
  );
}
