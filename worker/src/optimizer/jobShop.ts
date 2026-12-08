// Worker copy: web/src/lib se seedha copy (pure logic). Badlein to dono jagah badlein.
// Sthamly AI web: kaam aur machine ka schedule (job-shop). Kam se kam total samay (makespan).
// Greedy (sabse zyada bacha kaam pehle) aur seeded simulated annealing. Koi AI ya quantum nahi.

export interface Op {
  machine: number; // machine number (1 se shuru)
  time: number; // is step mein lagne wala samay
}
export type Job = Op[];

export const MAX_JOBS = 10;
export const MAX_MACHINES = 10;
const SA_EVALS = 20000;

// Har line ek kaam: "2:5, 1:3" = pehle machine 2 par 5 min, phir machine 1 par 3 min.
export function parseJobs(text: string): { jobs: Job[]; errors: string[] } {
  const jobs: Job[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const ops: Op[] = [];
    for (const part of line.split(",").map((s) => s.trim())) {
      const [m, t] = part.split(":").map((s) => s.trim());
      const machine = Number(m), time = Number(t);
      if (!Number.isInteger(machine) || machine < 1 || !Number.isInteger(time) || time < 1) {
        errors.push(`लाइन ${i + 1}: "मशीन:समय" जैसे 2:5 लिखें (दोनों पूरे अंक)`);
        return;
      }
      ops.push({ machine, time });
    }
    jobs.push(ops);
  });
  if (jobs.length > MAX_JOBS) errors.push(`अधिकतम ${MAX_JOBS} काम`);
  const machines = new Set(jobs.flatMap((j) => j.map((o) => o.machine)));
  if (machines.size > MAX_MACHINES) errors.push(`अधिकतम ${MAX_MACHINES} मशीनें`);
  return { jobs, errors };
}

// Ek kram (har job ka naam jitni baar uske operations hain) ko schedule mein badalo, aur total samay do.
export function makespan(seq: number[], jobs: Job[]): number {
  const next = new Array<number>(jobs.length).fill(0);
  const jobReady = new Array<number>(jobs.length).fill(0);
  const machineReady = new Map<number, number>();
  let end = 0;
  for (const j of seq) {
    const op = jobs[j]?.[next[j] ?? 0];
    if (!op) continue;
    next[j] = (next[j] ?? 0) + 1;
    const start = Math.max(jobReady[j] ?? 0, machineReady.get(op.machine) ?? 0);
    const finish = start + op.time;
    jobReady[j] = finish;
    machineReady.set(op.machine, finish);
    end = Math.max(end, finish);
  }
  return end;
}

// Greedy: har kadam par woh job chuno jiska bacha kaam sabse zyada hai.
export function greedySchedule(jobs: Job[]): number[] {
  const left = jobs.map((j) => j.reduce((s, o) => s + o.time, 0));
  const next = new Array<number>(jobs.length).fill(0);
  const seq: number[] = [];
  for (let step = 0; step < jobs.reduce((s, j) => s + j.length, 0); step++) {
    let pick = -1;
    for (let j = 0; j < jobs.length; j++) {
      if ((next[j] ?? 0) >= (jobs[j]?.length ?? 0)) continue;
      if (pick === -1 || (left[j] ?? 0) > (left[pick] ?? 0)) pick = j;
    }
    if (pick === -1) break;
    seq.push(pick);
    left[pick] = (left[pick] ?? 0) - (jobs[pick]?.[next[pick] ?? 0]?.time ?? 0);
    next[pick] = (next[pick] ?? 0) + 1;
  }
  return seq;
}

// Seeded random (ek hi seed par hamesha wahi nateeja).
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ScheduleResult {
  seq: number[];
  makespan: number;
  greedyMakespan: number;
}

export function solveSchedule(jobs: Job[], seed = 7): ScheduleResult | null {
  if (jobs.length === 0) return null;
  const greedy = greedySchedule(jobs);
  const greedyMk = makespan(greedy, jobs);
  const rand = rng(seed);
  // Shuruaat: greedy kram; SA se adla-badli
  let seq = greedy.slice();
  let cur = greedyMk;
  let best = seq.slice();
  let bestMk = cur;
  if (seq.length < 2) return { seq, makespan: cur, greedyMakespan: greedyMk };
  const t0 = 30, t1 = 0.5;
  for (let s = 0; s < SA_EVALS; s++) {
    const T = t0 * Math.pow(t1 / t0, s / SA_EVALS);
    const i = Math.floor(rand() * seq.length), k = Math.floor(rand() * seq.length);
    [seq[i], seq[k]] = [seq[k] ?? 0, seq[i] ?? 0];
    const nw = makespan(seq, jobs);
    if (nw <= cur || rand() < Math.exp(-(nw - cur) / T)) {
      cur = nw;
      if (cur < bestMk) { bestMk = cur; best = seq.slice(); }
    } else {
      [seq[i], seq[k]] = [seq[k] ?? 0, seq[i] ?? 0];
    }
  }
  // Greedy se bura nahi
  if (bestMk > greedyMk) return { seq: greedy, makespan: greedyMk, greedyMakespan: greedyMk };
  return { seq: best, makespan: bestMk, greedyMakespan: greedyMk };
}
