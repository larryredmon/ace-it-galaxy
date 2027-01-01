import { canSpeak, speak } from "./speak.js";

export default function SpeakButton({ text, color = "#6B675F", style }) {
  if (!canSpeak) return null;
  return (
    <button type="button" aria-label="Read aloud" title="Read aloud"
      onClick={e => { e.stopPropagation(); e.preventDefault(); speak(text); }}
      onKeyDown={e => e.stopPropagation()}
      style={{ width:36, height:36, borderRadius:18, border:"1px solid #ECEAE4", background:"#fff", cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", color, padding:0, ...style }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></svg>
    </button>
  );
}
