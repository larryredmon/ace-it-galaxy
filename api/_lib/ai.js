// Shared AI settings for the API routes. Files under api/_lib are not deployed as endpoints.

// Two model tiers. "smart" for real study content (cards, notes, explanations, uploads);
// "fast" for small, simple jobs (grading one answer, suggesting a definition, topic lists, quick chat).
// Either can be changed in Vercel without a code change: AI_MODEL_SMART / AI_MODEL_FAST.
export const MODELS = {
  smart: process.env.AI_MODEL_SMART || "claude-sonnet-4-6",
  fast: process.env.AI_MODEL_FAST || "claude-haiku-4-5",
};

const CACHE = { type: "ephemeral" };

// Prompt caching: when the same long instructions or a long conversation get sent again
// (follow-up questions, chats), Anthropic bills the repeated part at about a tenth of the price.
// Short one-off requests are left alone, since writing to the cache costs slightly more.
export function addCaching(body) {
  if (typeof body.system === "string" && body.system.length > 3500) {
    body.system = [{ type: "text", text: body.system, cache_control: CACHE }];
  }
  const msgs = body.messages;
  if (Array.isArray(msgs) && msgs.length >= 3) {
    const i = msgs.length - 1;
    const last = msgs[i];
    let blocks = null;
    if (typeof last.content === "string" && last.content.trim()) blocks = [{ type: "text", text: last.content }];
    else if (Array.isArray(last.content) && last.content.length) blocks = last.content.map(b => ({ ...b }));
    if (blocks) {
      blocks[blocks.length - 1] = { ...blocks[blocks.length - 1], cache_control: CACHE };
      body.messages = [...msgs.slice(0, i), { ...last, content: blocks }];
    }
  }
  return body;
}
