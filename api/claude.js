import { guard } from "./_lib/guard.js";
import { MODELS, addCaching, fitModel, tierFor } from "./_lib/ai.js";

// The server decides the model and the reply-length ceiling; the browser can't override them.
const MAX_TOKENS_CAP = 6000;
const FAST_TOKENS_CAP = 2000;
const MAX_MESSAGES = 80;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }

  const user = await guard(req, res);
  if (!user) return;

  try {
    const apiKey = process.env.ANTHROPIC_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: { message: "Missing API key" } });
    }

    const input = req.body || {};
    if (!Array.isArray(input.messages) || input.messages.length === 0 || input.messages.length > MAX_MESSAGES) {
      return res.status(400).json({ error: { message: "Invalid request" } });
    }

    // The browser may ask for the cheaper "fast" tier for small jobs; everything else uses "smart".
    // Plus students get the smart model; free students get the fast one (see tierFor).
    // The reply-length ceiling follows the kind of job the page asked for, not the model.
    const tier = tierFor(user, input.tier);
    const requested = parseInt(input.max_tokens, 10);
    const body = {
      model: MODELS[tier],
      max_tokens: Math.min(Number.isFinite(requested) && requested > 0 ? requested : 1000, input.tier === "fast" ? FAST_TOKENS_CAP : MAX_TOKENS_CAP),
      messages: input.messages,
    };
    if (typeof input.system === "string" || Array.isArray(input.system)) body.system = input.system;
    if (typeof input.temperature === "number") body.temperature = Math.min(Math.max(input.temperature, 0), 1);
    fitModel(body);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "pdfs-2024-09-25",
      },
      body: JSON.stringify(addCaching(body)),
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Anthropic error:", response.status, JSON.stringify(data).slice(0, 500));
      return res.status(response.status).json({ error: { message: "The AI request failed. Please try again." } });
    }
    return res.status(200).json(data);
  } catch (error) {
    console.error("claude handler:", error.message);
    return res.status(500).json({ error: { message: "Something went wrong. Please try again." } });
  }
}
