// Sthamly AI web: kaam ke steps ka live status. Server har step ke liye start, done ya failed bhejta hai.

export interface ChatStep {
  idx: number;
  kind: string;
  title: string;
  phase: "start" | "done" | "failed";
}

// Same idx wala step update hota hai, naya step aakhir mein jaata hai. Purana array nahi badalta.
export function upsertStep(steps: readonly ChatStep[], ev: ChatStep): ChatStep[] {
  const found = steps.some((s) => s.idx === ev.idx);
  if (!found) return [...steps, ev].sort((a, b) => a.idx - b.idx);
  return steps.map((s) => (s.idx === ev.idx ? { ...s, ...ev } : s));
}
