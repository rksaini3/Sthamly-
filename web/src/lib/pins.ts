// Sthamly web: chat pin ki ids is browser mein (localStorage). Sidebar aur chat header dono yahin se padhte hain.
// Badlne par "sthamly:pins" event jaata hai, taaki dono ek saath update hon.
export const PIN_KEY = "sthamly_pins";
export const PINS_EVENT = "sthamly:pins";

export function readPins(): string[] {
  try {
    const raw = window.localStorage.getItem(PIN_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writePins(ids: string[]): void {
  try {
    window.localStorage.setItem(PIN_KEY, JSON.stringify(ids));
  } catch {
    // Storage nahi chal rahi: state is session mein already badal chuka hai.
  }
  window.dispatchEvent(new Event(PINS_EVENT));
}

export function togglePinned(id: string): string[] {
  const current = readPins();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
  writePins(next);
  return next;
}
