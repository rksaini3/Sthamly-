import os
"""Upgrade 6: reproducibility. Naye instances (seeds 9000+), har instance par 3 solver seeds.
Tarike: tuned SA, tuned SQA (pichle tuning se), CP-SAT 30s reference. Paired comparison + 95% CI."""
import math, random, statistics as st
import importlib.util, sys
spec = importlib.util.spec_from_file_location("ft", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fair_tune.py"))
# fair_tune.py ko import karne par uska tuning chal jayega; isliye functions seedhe copy kiye hain
from ortools.sat.python import cp_model
N, BUDGET = 200, 1_280_000
SA_CFG = (50, 2.0); SQA_CFG = (16, 1.0, 2.0)   # pichle fair tuning ke best

def make(seed):
    r = random.Random(seed)
    p = [r.randint(10, 100) for _ in range(N)]; c = [r.randint(10, 100) for _ in range(N)]
    return p, c, int(sum(c) * 0.4)

def cpsat(p, c, B):
    m = cp_model.CpModel(); x = [m.NewBoolVar(f"x{i}") for i in range(N)]
    m.Add(sum(c[i] * x[i] for i in range(N)) <= B); m.Maximize(sum(p[i] * x[i] for i in range(N)))
    s = cp_model.CpSolver(); s.parameters.max_time_in_seconds = 30; s.parameters.num_workers = 8
    s.Solve(m); return int(s.ObjectiveValue())

def sa(p, c, B, rng):
    t0, t1 = SA_CFG; lam = 2 * max(p) + 1
    x = [rng.randint(0, 1) for _ in range(N)]
    Pv = sum(p[i] for i in range(N) if x[i]); Cv = sum(c[i] for i in range(N) if x[i])
    E = -Pv + lam * max(0, Cv - B) ** 2; best = Pv if Cv <= B else 0
    for s in range(BUDGET):
        T = t0 * (t1 / t0) ** (s / BUDGET); i = rng.randrange(N); sg = -1 if x[i] else 1
        nP, nC = Pv + sg * p[i], Cv + sg * c[i]; nE = -nP + lam * max(0, nC - B) ** 2
        if nE <= E or rng.random() < math.exp(-(nE - E) / T):
            x[i] ^= 1; Pv, Cv, E = nP, nC, nE
            if Cv <= B and Pv > best: best = Pv
    return best

def sqa(p, c, B, rng):
    P, beta, g0 = SQA_CFG; lam = 2 * max(p) + 1; sweeps = BUDGET // (P * N)
    reps = [[rng.randint(0, 1) for _ in range(N)] for _ in range(P)]
    stt = [[sum(p[i] for i in range(N) if r[i]), sum(c[i] for i in range(N) if r[i])] for r in reps]
    best = 0
    for s in range(sweeps):
        gamma = g0 * (1 - s / sweeps) + 0.05
        jperp = -(1.0 / (2.0 * beta)) * math.log(math.tanh(beta * gamma / P))
        for k in range(P):
            x = reps[k]; up, dn = reps[(k - 1) % P], reps[(k + 1) % P]
            for i in range(N):
                sg = -1 if x[i] else 1
                nP, nC = stt[k][0] + sg * p[i], stt[k][1] + sg * c[i]
                cur = -stt[k][0] + lam * max(0, stt[k][1] - B) ** 2
                new = -nP + lam * max(0, nC - B) ** 2
                d = (new - cur) / P + 2 * jperp * (2 * x[i] - 1) * ((2 * up[i] - 1) + (2 * dn[i] - 1))
                if d <= 0 or rng.random() < math.exp(-beta * d):
                    x[i] ^= 1; stt[k] = [nP, nC]
                    if nC <= B and nP > best: best = nP
    return best

diffs = []   # SQA - SA, per (instance, seed), as % of CP-SAT ref
sa_gap, sq_gap = [], []
for k in range(10):
    p, c, B = make(9000 + k); ref = cpsat(p, c, B)
    for sd in range(3):
        sv = sa(p, c, B, random.Random(sd * 1000 + k)); qv = sqa(p, c, B, random.Random(sd * 1000 + k))
        sa_gap.append(100 * (ref - sv) / ref); sq_gap.append(100 * (ref - qv) / ref)
        diffs.append(sa_gap[-1] - sq_gap[-1])
        print(f"inst {k+1:02d} seed {sd}: ref={ref} SA gap={sa_gap[-1]:.3f}% SQA gap={sq_gap[-1]:.3f}%", flush=True)

def ci(xs):
    m = st.mean(xs); se = st.stdev(xs) / math.sqrt(len(xs)); return m, m - 1.96 * se, m + 1.96 * se
n = len(diffs)
print(f"\n{n} runs (10 naye instances x 3 seeds). CP-SAT se gap (%) ka average, 95% CI:")
for name, xs in [("SA (tuned)", sa_gap), ("SQA (tuned)", sq_gap)]:
    m, lo, hi = ci(xs); print(f"  {name:<12} {m:.3f}%  [{lo:.3f}, {hi:.3f}]")
m, lo, hi = ci(diffs)
print(f"  SA - SQA farq: {m:.3f}%  [{lo:.3f}, {hi:.3f}]  (positive = SQA behtar)")
print(f"  SQA SA se behtar: {sum(d > 0 for d in diffs)}/{n} runs; barabar: {sum(d == 0 for d in diffs)}; SA behtar: {sum(d < 0 for d in diffs)}")
