"""Upgrade 2: SQA aur SA ka fair tuning.
- Budget fixed: 1,280,000 flip-evaluations (dono ke liye barabar).
- Tuning set (seeds 5000+) par grid search; test set (seeds 2026+, alag) par final tulna.
- Reference = CP-SAT 30s."""
import math, random, time
from ortools.sat.python import cp_model

N, BUDGET = 200, 1_280_000

def make(seed):
    r = random.Random(seed)
    p = [r.randint(10, 100) for _ in range(N)]; c = [r.randint(10, 100) for _ in range(N)]
    return p, c, int(sum(c) * 0.4)

def cpsat(p, c, B, secs=30):
    m = cp_model.CpModel(); x = [m.NewBoolVar(f"x{i}") for i in range(N)]
    m.Add(sum(c[i] * x[i] for i in range(N)) <= B); m.Maximize(sum(p[i] * x[i] for i in range(N)))
    s = cp_model.CpSolver(); s.parameters.max_time_in_seconds = secs; s.parameters.num_workers = 8
    s.Solve(m); return int(s.ObjectiveValue())

def sa(p, c, B, rng, t0, t1):
    lam = 2 * max(p) + 1
    x = [rng.randint(0, 1) for _ in range(N)]
    Pv = sum(p[i] for i in range(N) if x[i]); Cv = sum(c[i] for i in range(N) if x[i])
    E = -Pv + lam * max(0, Cv - B) ** 2; best = Pv if Cv <= B else 0
    for s in range(BUDGET):
        T = t0 * (t1 / t0) ** (s / BUDGET)
        i = rng.randrange(N); sg = -1 if x[i] else 1
        nP, nC = Pv + sg * p[i], Cv + sg * c[i]; nE = -nP + lam * max(0, nC - B) ** 2
        if nE <= E or rng.random() < math.exp(-(nE - E) / T):
            x[i] ^= 1; Pv, Cv, E = nP, nC, nE
            if Cv <= B and Pv > best: best = Pv
    return best

def sqa(p, c, B, rng, P, beta, g0):
    lam = 2 * max(p) + 1; sweeps = BUDGET // (P * N)
    reps = [[rng.randint(0, 1) for _ in range(N)] for _ in range(P)]
    st = [[sum(p[i] for i in range(N) if r[i]), sum(c[i] for i in range(N) if r[i])] for r in reps]
    best = 0
    for s in range(sweeps):
        gamma = g0 * (1 - s / sweeps) + 0.05
        jperp = -(1.0 / (2.0 * beta)) * math.log(math.tanh(beta * gamma / P))
        for k in range(P):
            x = reps[k]; up, dn = reps[(k - 1) % P], reps[(k + 1) % P]
            for i in range(N):
                sg = -1 if x[i] else 1
                nP, nC = st[k][0] + sg * p[i], st[k][1] + sg * c[i]
                cur = -st[k][0] + lam * max(0, st[k][1] - B) ** 2
                new = -nP + lam * max(0, nC - B) ** 2
                d = (new - cur) / P + 2 * jperp * (2 * x[i] - 1) * ((2 * up[i] - 1) + (2 * dn[i] - 1))
                if d <= 0 or rng.random() < math.exp(-beta * d):
                    x[i] ^= 1; st[k] = [nP, nC]
                    if nC <= B and nP > best: best = nP
    return best

TUNE = [make(5000 + k) for k in range(8)]
TUNE_REF = None

# --- SA grid (tuning set) ---
sa_grid = [(a, b) for a in (10, 50, 200) for b in (0.1, 0.5, 2.0)]
sa_score = {}
for t0, t1 in sa_grid:
    tot = 0
    for k, (p, c, B) in enumerate(TUNE):
        tot += sa(p, c, B, random.Random(77 + k), t0, t1)
    sa_score[(t0, t1)] = tot
best_sa = max(sa_score, key=sa_score.get)
print("SA tuning (total value, higher better):", {k: v for k, v in sa_score.items()}, "-> best", best_sa, flush=True)

# --- SQA grid (tuning set), budget fixed ---
sqa_grid = [(P, beta, g0) for P in (4, 8, 16) for beta in (0.5, 1.0, 2.0) for g0 in (1.0, 2.0)]
sqa_score = {}
for P, beta, g0 in sqa_grid:
    tot = 0
    for k, (p, c, B) in enumerate(TUNE):
        tot += sqa(p, c, B, random.Random(77 + k), P, beta, g0)
    sqa_score[(P, beta, g0)] = tot
    print(f"  SQA P={P} beta={beta} G0={g0}: {tot}", flush=True)
best_sqa = max(sqa_score, key=sqa_score.get)
print("SQA best on tuning set:", best_sqa, flush=True)

# --- Final test on fresh seeds ---
TEST = [make(2026 + k) for k in range(15)]
rows = []
for k, (p, c, B) in enumerate(TEST):
    ref = cpsat(p, c, B)
    s_v = sa(p, c, B, random.Random(900 + k), *best_sa)
    q_v = sqa(p, c, B, random.Random(900 + k), *best_sqa)
    best = max(ref, s_v, q_v); rows.append((best, s_v, q_v, ref))
    print(f"test#{k+1:02d} best={best} SA={s_v} SQA={q_v} CP-SAT={ref}", flush=True)

print(f"\nTest set (15 naye instances), budget = {BUDGET} evals each")
for name, idx in [("SA (tuned)", 1), ("SQA (tuned)", 2), ("CP-SAT 30s", 3)]:
    hits = sum(r[idx] == r[0] for r in rows)
    gap = sum(100 * (r[0] - r[idx]) / r[0] for r in rows) / len(rows)
    print(f"{name:<14} best ke barabar: {100*hits/len(rows):5.1f}%   avg gap: {gap:.3f}%")
