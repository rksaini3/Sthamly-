"""Upgrade 3: Manufacturing claim ka asli test - job-shop scheduling (makespan minimize).
Har job ke operations machines par ek tay order mein chalte hain. Ek machine par ek waqt mein ek hi op.
Tarike: Greedy dispatch, SA (operation-sequence encoding), CP-SAT 30s (reference).
SA aur greedy ka budget barabar: SA_EVALS decodes."""
import math, random, time
from ortools.sat.python import cp_model

J, M, INST, SEED = 10, 5, 15, 3000
SA_EVALS = 100_000

def make(seed):
    r = random.Random(seed)
    jobs = []
    for _ in range(J):
        machines = list(range(M)); r.shuffle(machines)
        jobs.append([(m, r.randint(1, 99)) for m in machines])
    return jobs

def decode(seq, jobs):
    nxt = [0] * J; jr = [0] * J; mr = [0] * M; mk = 0
    for j in seq:
        m, d = jobs[j][nxt[j]]; nxt[j] += 1
        s = max(jr[j], mr[m]); e = s + d
        jr[j] = e; mr[m] = e; mk = max(mk, e)
    return mk

def greedy(jobs):
    """Dispatch: jo job ka bacha hua kaam sabse zyada hai, pehle wahi chalao (most-work-remaining)."""
    nxt = [0] * J; jr = [0] * J; mr = [0] * M; mk = 0
    remaining = [sum(d for _, d in jobs[j]) for j in range(J)]
    for _ in range(J * M):
        cand = [j for j in range(J) if nxt[j] < M]
        j = max(cand, key=lambda j: remaining[j])
        m, d = jobs[j][nxt[j]]; nxt[j] += 1; remaining[j] -= d
        s = max(jr[j], mr[m]); e = s + d
        jr[j] = e; mr[m] = e; mk = max(mk, e)
    return mk

def sa(jobs, rng, evals):
    seq = [j for j in range(J) for _ in range(M)]; rng.shuffle(seq)
    cur = decode(seq, jobs); best = cur
    t0, t1 = 60.0, 0.5
    for s in range(evals):
        T = t0 * (t1 / t0) ** (s / evals)
        i, k = rng.randrange(len(seq)), rng.randrange(len(seq))
        seq[i], seq[k] = seq[k], seq[i]
        new = decode(seq, jobs)
        if new <= cur or rng.random() < math.exp(-(new - cur) / T):
            cur = new; best = min(best, cur)
        else:
            seq[i], seq[k] = seq[k], seq[i]
    return best

def cpsat(jobs, secs=30):
    H = sum(d for job in jobs for _, d in job)
    m = cp_model.CpModel(); S, E = {}, {}; per_machine = [[] for _ in range(M)]
    for j, job in enumerate(jobs):
        for o, (mc, d) in enumerate(job):
            s = m.NewIntVar(0, H, ""); e = m.NewIntVar(0, H, "")
            m.Add(e == s + d); S[j, o] = s; E[j, o] = e
            per_machine[mc].append((s, e, d))
            if o: m.Add(s >= E[j, o - 1])
    for mc in range(M):
        ivs = [m.NewIntervalVar(s, d, e, f"m{mc}_{i}") for i, (s, e, d) in enumerate(per_machine[mc])]
        m.AddNoOverlap(ivs)
    mk = m.NewIntVar(0, H, "mk")
    m.AddMaxEquality(mk, [E[j, M - 1] for j in range(J)]); m.Minimize(mk)
    sol = cp_model.CpSolver(); sol.parameters.max_time_in_seconds = secs; sol.parameters.num_workers = 8
    st = sol.Solve(m)
    return int(sol.ObjectiveValue()), sol.StatusName(st)

rows = []; t_g = t_s = t_c = 0.0
for k in range(INST):
    jobs = make(SEED + k)
    t = time.perf_counter(); g = greedy(jobs); t_g += time.perf_counter() - t
    t = time.perf_counter(); s_v = sa(jobs, random.Random(SEED * 7 + k), SA_EVALS); t_s += time.perf_counter() - t
    t = time.perf_counter(); c_v, st = cpsat(jobs); t_c += time.perf_counter() - t
    best = min(g, s_v, c_v); rows.append((best, g, s_v, c_v))
    print(f"#{k+1:02d} best={best} greedy={g} SA={s_v} CP-SAT={c_v} ({st})", flush=True)

print(f"\n{J} jobs x {M} machines, {INST} instances. Lower makespan = better.")
print(f"{'Tarika':<12}{'Best ke barabar (%)':>22}{'Avg extra (%)':>16}{'Avg time (s)':>15}")
for name, idx, tt in [("Greedy", 1, t_g), ("SA", 2, t_s), ("CP-SAT 30s", 3, t_c)]:
    hits = sum(r[idx] == r[0] for r in rows)
    extra = sum(100 * (r[idx] - r[0]) / r[0] for r in rows) / len(rows)
    print(f"{name:<12}{100*hits/len(rows):>21.1f}%{extra:>15.2f}%{tt/len(rows):>15.2f}")
