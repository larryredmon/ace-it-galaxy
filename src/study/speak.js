// Read aloud with the browser's own speech (free, no AI).
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";

export function speak(text) {
  if (!canSpeak || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new window.SpeechSynthesisUtterance(String(text));
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch { /* speech not available */ }
}

export function stopSpeaking() { try { if (canSpeak) window.speechSynthesis.cancel(); } catch { /* ignore */ } }
