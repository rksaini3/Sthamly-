// Sthamly AI web: delivery route ka hisaab. Koi AI ya quantum nahi: ek saadha classical tareeka.
// Pehle nearest-neighbour se rasta banta hai, phir 2-opt se ulat-pher karke chhota kiya jaata hai.
// Doori seedhi rekha (Euclidean) mein hai, sadak ki doori nahi. Lat/lon ke liye yeh sirf anumaan hai.

export interface Stop {
  name: string;
  x: number;
  y: number;
}

export const MAX_STOPS = 30;

// Har line: "naam, x, y" ya sirf "x, y". Khaali line chhod di jaati hai. Galat line ka error milta hai.
export function parseStops(text: string): { stops: Stop[]; errors: string[] } {
  const stops: Stop[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const parts = line.split(",").map((s) => s.trim());
    let name: string;
    let xs: string;
    let ys: string;
    if (parts.length === 2) {
      name = "";
      xs = parts[0] ?? "";
      ys = parts[1] ?? "";
    } else if (parts.length === 3) {
      name = parts[0] ?? "";
      xs = parts[1] ?? "";
      ys = parts[2] ?? "";
    } else {
      errors.push(`लाइन ${i + 1}: "naam, x, y" के रूप में लिखें`);
      return;
    }
    const x = Number(xs), y = Number(ys);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      errors.push(`लाइन ${i + 1}: x और y अंक होने चाहिए`);
      return;
    }
    stops.push({ name: name || `स्टॉप ${stops.length + 1}`, x, y });
  });
  if (stops.length > MAX_STOPS) errors.push(`अधिकतम ${MAX_STOPS} स्टॉप`);
  return { stops, errors };
}

function dist(a: Stop, b: Stop): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Ek loop (wapas start par) ki lambai.
export function routeLength(order: number[], stops: Stop[]): number {
  let total = 0;
  for (let i = 0; i < order.length; i++) {
    const a = stops[order[i] ?? -1];
    const b = stops[order[(i + 1) % order.length] ?? -1];
    if (a && b) total += dist(a, b);
  }
  return total;
}

// Pehla stop start hai. Har agla sabse paas wala stop.
export function nearestNeighbour(stops: Stop[]): number[] {
  const n = stops.length;
  if (n === 0) return [];
  const left = new Set<number>();
  for (let i = 1; i < n; i++) left.add(i);
  const order = [0];
  while (left.size > 0) {
    const last = stops[order[order.length - 1] ?? 0];
    if (!last) break;
    let best = -1, bestD = Infinity;
    for (const j of left) {
      const sj = stops[j];
      if (!sj) continue;
      const d = dist(last, sj);
      if (d < bestD) { bestD = d; best = j; }
    }
    order.push(best);
    left.delete(best);
  }
  return order;
}

// 2-opt: do kinaron ko ulta karke lambai kam ho to badlo. Koi sudhar na bache tab ruk jao.
export function twoOpt(order: number[], stops: Stop[]): number[] {
  let route = order.slice();
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const next = route.slice(0, i).concat(route.slice(i, j + 1).reverse(), route.slice(j + 1));
        if (routeLength(next, stops) + 1e-9 < routeLength(route, stops)) {
          route = next;
          improved = true;
        }
      }
    }
  }
  return route;
}

export interface RouteResult {
  order: number[]; // stops ka naya kram (index)
  startLength: number; // nearest-neighbour ke baad
  bestLength: number; // 2-opt ke baad
  savingPct: number; // startLength se kitna kam hua
}

export function optimizeRoute(stops: Stop[]): RouteResult | null {
  if (stops.length < 2) return null;
  const start = nearestNeighbour(stops);
  const best = twoOpt(start, stops);
  const startLength = routeLength(start, stops);
  const bestLength = routeLength(best, stops);
  const savingPct = startLength > 0 ? ((startLength - bestLength) / startLength) * 100 : 0;
  return { order: best, startLength, bestLength, savingPct };
}
