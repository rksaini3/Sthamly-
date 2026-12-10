// Sthamly web: Smart Prompts. Har category ke liye phone (localStorage) mein best 5 slots.
// - Custom: user "नया जोड़ें" se (pin ya delete).
// - Auto: wahi sawal 3 baar bheja to ek shortcut slot banta hai (max 4 auto, aur total 5).
// Pinned slot ko auto-logic kabhi nahi hatata. Server par kuch nahi jaata.

// Kul 4 shortcut per category, sab auto (dohraye sawal se). User pin ya hata sakta hai.
export const MAX_PER_CATEGORY = 4;
export const MAX_AUTO = 4;
export const AUTO_AFTER = 3;
const MAX_TEXT = 300;
const MAX_HISTORY = 40;

export interface SmartPrompt {
  id: string;
  text: string;
  pinned: boolean;
  auto: boolean;
}

export type SmartStore = Record<string, SmartPrompt[]>;
export type QueryCounts = Record<string, Record<string, number>>;

export function normalize(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function addCustom(store: SmartStore, category: string, text: string, id: string): { store: SmartStore; error?: string } {
  const clean = text.trim().slice(0, MAX_TEXT);
  if (clean.length === 0) return { store, error: "कुछ लिखें।" };
  const list = store[category] ?? [];
  if (list.length >= MAX_PER_CATEGORY) return { store, error: `हर श्रेणी में ${MAX_PER_CATEGORY} तक ही शॉर्टकट हो सकते हैं।` };
  if (list.some((p) => normalize(p.text) === normalize(clean))) return { store, error: "ये शॉर्टकट पहले से है।" };
  return { store: { ...store, [category]: [...list, { id, text: clean, pinned: false, auto: false }] } };
}

export function removePrompt(store: SmartStore, category: string, id: string): SmartStore {
  return { ...store, [category]: (store[category] ?? []).filter((p) => p.id !== id) };
}

export function togglePin(store: SmartStore, category: string, id: string): SmartStore {
  return {
    ...store,
    [category]: (store[category] ?? []).map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p)),
  };
}

// Sawal dohraane ki ginti badhao. Teen baar hone par auto slot banao (jagah ho to).
export function recordQuery(
  store: SmartStore,
  counts: QueryCounts,
  category: string,
  text: string,
  id: string,
): { store: SmartStore; counts: QueryCounts } {
  const key = normalize(text);
  if (key.length === 0 || key.length > MAX_TEXT) return { store, counts };
  const catCounts = { ...(counts[category] ?? {}) };
  // History chhoti rakho: sabse purani entries hatao.
  const keys = Object.keys(catCounts);
  if (!(key in catCounts) && keys.length >= MAX_HISTORY) delete catCounts[keys[0] as string];
  catCounts[key] = (catCounts[key] ?? 0) + 1;
  const nextCounts = { ...counts, [category]: catCounts };

  const list = store[category] ?? [];
  const alreadyThere = list.some((p) => normalize(p.text) === key);
  const autoCount = list.filter((p) => p.auto).length;
  if (catCounts[key] >= AUTO_AFTER && !alreadyThere && autoCount < MAX_AUTO && list.length < MAX_PER_CATEGORY) {
    const original = text.trim().slice(0, MAX_TEXT);
    return {
      store: { ...store, [category]: [...list, { id, text: original, pinned: false, auto: true }] },
      counts: nextCounts,
    };
  }
  return { store, counts: nextCounts };
}

// Storage: try/catch ke saath. Kharab ya band storage par khaali data milta hai.
export function loadStore(key: string): SmartStore {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as SmartStore) : {};
  } catch {
    return {};
  }
}

export function saveStore(key: string, store: SmartStore): void {
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    // storage band ho to bhi app chalta hai
  }
}

export function loadCounts(key: string): QueryCounts {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as QueryCounts) : {};
  } catch {
    return {};
  }
}

export function saveCounts(key: string, counts: QueryCounts): void {
  try {
    localStorage.setItem(key, JSON.stringify(counts));
  } catch {
    // ignore
  }
}
