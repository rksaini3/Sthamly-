// Worker agent wale jawab ke shuru mein "🤖 <naam>" bhejta hai (saved history mein bhi). Yahan naam alag karte hain.
export function splitAgentName(content: string): { name: string | null; body: string } {
  const m = /^🤖 ([^\n]+)(?:\n+|$)/.exec(content);
  if (m === null) return { name: null, body: content };
  return { name: (m[1] ?? "").trim(), body: content.slice(m[0].length) };
}
