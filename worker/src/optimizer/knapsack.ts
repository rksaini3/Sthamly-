// Worker copy: web/src/lib se seedha copy (pure logic). Badlein to dono jagah badlein.
// Sthamly AI web: budget ke andar best stock. Exact DP (koi AI nahi). Cost poore ank hone chahiye.

export interface KnapItem {
  name: string;
  cost: number; // kharcha (poorna ank, ₹)
  value: number; // fayda (₹ ya ank)
}

export const MAX_KNAP_ITEMS = 40;
export const MAX_BUDGET = 100000;

// Har line: "naam, kharcha, fayda". Galat line par error.
export function parseKnapItems(text: string): { items: KnapItem[]; errors: string[] } {
  const items: KnapItem[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const parts = line.split(",").map((s) => s.trim());
    if (parts.length !== 3) {
      errors.push(`लाइन ${i + 1}: "naam, kharcha, fayda" likhein`);
      return;
    }
    const cost = Number(parts[1]), value = Number(parts[2]);
    if (!Number.isInteger(cost) || cost <= 0 || !Number.isFinite(value) || value < 0) {
      errors.push(`लाइन ${i + 1}: kharcha poora ank (1 ya zyada) aur fayda 0 ya zyada hona chahiye`);
      return;
    }
    items.push({ name: parts[0] || `आइटम ${items.length + 1}`, cost, value });
  });
  if (items.length > MAX_KNAP_ITEMS) errors.push(`अधिकतम ${MAX_KNAP_ITEMS} आइटम`);
  return { items, errors };
}

export interface KnapResult {
  chosen: number[]; // items ke index
  value: number;
  cost: number;
}

// 0/1 knapsack, DP. Budget ek sakhat seema tak hi.
export function solveKnapsack(items: KnapItem[], budget: number): KnapResult | null {
  if (!Number.isInteger(budget) || budget < 0 || budget > MAX_BUDGET) return null;
  const n = items.length;
  // best[c] = is kharche par adhiktam fayda; take[i][c] = i-th item liya ya nahi
  const best = new Array<number>(budget + 1).fill(0);
  const take: boolean[][] = [];
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (!it) continue;
    const row = new Array<boolean>(budget + 1).fill(false);
    for (let c = budget; c >= it.cost; c--) {
      const cand = (best[c - it.cost] ?? 0) + it.value;
      if (cand > (best[c] ?? 0)) {
        best[c] = cand;
        row[c] = true;
      }
    }
    take.push(row);
  }
  // Peeche se chalkar chune hue items nikalo
  const chosen: number[] = [];
  let c = budget;
  for (let i = n - 1; i >= 0; i--) {
    if (take[i]?.[c]) {
      chosen.unshift(i);
      c -= items[i]?.cost ?? 0;
    }
  }
  const cost = chosen.reduce((s, i) => s + (items[i]?.cost ?? 0), 0);
  const value = chosen.reduce((s, i) => s + (items[i]?.value ?? 0), 0);
  return { chosen, value, cost };
}
