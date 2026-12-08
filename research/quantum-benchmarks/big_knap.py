"""Upgrade 1: bade n par classical baseline (CP-SAT) ke saath tulna.
Samasya: 0/1 knapsack, n=200. Reference = CP-SAT 30s (best-known; optimal bhi ho sakta hai).
Tarike: Greedy, SA, SQA. SA aur SQA ko barabar flip-evaluations milte hain (fair budget)."""
import math, random, time, sys
from ortools.sat.python import cp_model

N, INST, SEED = 200, 15, 2026
SWEEPS, P = 800, 8
BUDGET = SWEEPS * P * N          # SQA ke flip-evaluations; SA ko bhi itne hi

def make(rng):
    profit = [rng.randint(10, 100) for _ in range(N)]
    cost = [rng.randint(10, 100) for _ in range(N)]
    return profit, cost, int(sum(cost) * 0.4)

def greedy(p, c, B):
    left = tot = 0
    for i in sorted(range(N), key=lambda i: p[i] / c[i], reverse=True):
        if c[i] <= B - left: left += c[i]; tot += p[i]
    return tot

def cpsat(p, c, B, secs):
    m = cp_model.CpModel(); x = [m.NewBoolVar(f"x{i}") for i in range(N)]
    m.Add(sum(c[i] * x[i] for i in range(N)) <= B)
    m.Maximize(sum(p[i] * x[i] for i in range(N)))
    s = cp_model.CpSolver(); s.parameters.max_time_in_seconds = secs; s.parameters.num_workers = 8
    s.Solve(m); return int(s.ObjectiveValue())

# Incremental penalty energy: E = -P + lam * max(0, C-B)^2
def sa(p, c, B, rng, evals):
    lam = 2 * max(p) + 1
    x = [rng.randint(0, 1) for _ in range(N)]
    Pv = sum(p[i] for i in range(N) if x[i]); Cv = sum(c[i] for i in range(N) if x[i])
    E = -Pv + lam * max(0, Cv - B) ** 2
    best = Pv if Cv <= B else 0
    t0, t1 = 50.0, 0.5
    for s in range(evals):
        T = t0 * (t1 / t0) ** (s / evals)
        i = rng.randrange(N); sg = -1 if x[i] else 1
        nP, nC = Pv + sg * p[i], Cv + sg * c[i]
        nE = -nP + lam * max(0, nC - B) ** 2
        if nE <= E or rng.random() < math.exp(-(nE - E) / T):
            x[i] ^= 1; Pv, Cv, E = nP, nC, nE
            if Cv <= B and Pv > best: best = Pv
    return best

def sqa(p, c, B, rng):
    lam = 2 * max(p) + 1
    reps = [[rng.randint(0, 1) for _ in range(N)] for _ in range(P)]
    st = []
    for r in reps:
        Pv = sum(p[i] for i in range(N) if r[i]); Cv = sum(c[i] for i in range(N) if r[i])
        st.append([Pv, Cv])
    beta = 0.5; best = 0
    for s in range(SWEEPS):
        gamma = 2.0 * (1 - s / SWEEPS) + 0.05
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

rows = []
t_cp = t_g = t_sa = t_q = 0.0
for k in range(INST):
    p, c, B = make(random.Random(SEED + k))
    t = time.perf_counter(); g = greedy(p, c, B); t_g += time.perf_counter() - t
    t = time.perf_counter(); sa_v = sa(p, c, B, random.Random(SEED * 7 + k), BUDGET); t_sa += time.perf_counter() - t
    t = time.perf_counter(); q_v = sqa(p, c, B, random.Random(SEED * 7 + k)); t_q += time.perf_counter() - t
    t = time.perf_counter(); ref = cpsat(p, c, B, 30); t_cp += time.perf_counter() - t
    best = max(ref, g, sa_v, q_v)
    rows.append((k + 1, best, g, sa_v, q_v, ref))
    print(f"#{k+1:02d} best={best}  greedy={g}  SA={sa_v}  SQA={q_v}  CP-SAT(30s)={ref}", flush=True)

def gap(v, b): return 100.0 * (b - v) / b
print()
print(f"n={N}, {INST} instances, referenz = max of all (CP-SAT 30s aur baaki). Budget SA = SQA = {BUDGET} evals.")
print(f"{'Tarika':<12}{'Best-known ke barabar (%)':>28}{'Avg gap (%)':>14}{'Avg time (s)':>14}")
for name, idx, tt in [("Greedy", 2, t_g), ("SA", 3, t_sa), ("SQA", 4, t_q), ("CP-SAT 30s", 5, t_cp)]:
    hits = sum(1 for r in rows if r[idx] == r[1])
    avg_gap = sum(gap(r[idx], r[1]) for r in rows) / len(rows)
    print(f"{name:<12}{100*hits/len(rows):>27.1f}%{avg_gap:>14.3f}{tt/len(rows):>14.2f}")
