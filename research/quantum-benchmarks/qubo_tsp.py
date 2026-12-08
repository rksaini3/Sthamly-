"""TSP ka QUBO encoding + simulated quantum annealing (SQA).

Variable x[i][t] = 1 matlab stop i ko time t par jaana. n*n variables.
Energy = A*(har stop ek baar) + A*(har time par ek stop) + B*(lambai)
Har flip ka delta O(n) mein nikalte hain (poora energy dobara nahi).
"""
import math, random, time
from tsp_bench import points, matrix, held_karp, tour_len, nearest_neighbour, two_opt, sa_tour

def energy_full(x, d, A, B):
    n = len(d)
    E = 0.0
    for i in range(n):
        r = sum(x[i][t] for t in range(n)); E += A * (r - 1) ** 2
    for t in range(n):
        c = sum(x[i][t] for i in range(n)); E += A * (c - 1) ** 2
    for t in range(n):
        t2 = (t + 1) % n
        for i in range(n):
            for j in range(n):
                if i != j:
                    E += B * d[i][j] * x[i][t] * x[j][t2]
    return E

def flip_delta(x, rowsum, colsum, d, A, B, i, t):
    """x[i][t] ko ulatne par energy ka badlaav (O(n))."""
    n = len(d)
    s = 1 if x[i][t] == 0 else -1          # +1: 0->1 ; -1: 1->0
    dr = A * ((rowsum[i] + s - 1) ** 2 - (rowsum[i] - 1) ** 2)
    dc = A * ((colsum[t] + s - 1) ** 2 - (colsum[t] - 1) ** 2)
    t_prev, t_next = (t - 1) % n, (t + 1) % n
    dd = 0.0
    for j in range(n):
        if j != i:
            dd += d[i][j] * (x[j][t_next] + x[j][t_prev])
    return dr + dc + s * B * dd

def sqa_tsp(d, rng, A, B, P=8, sweeps=800, beta=0.5):
    n = len(d)
    reps = [[[rng.randint(0, 1) for _ in range(n)] for _ in range(n)] for _ in range(P)]
    rowsum = [[sum(r[i]) for i in range(n)] for r in reps]           # per replica, per stop
    colsum = [[sum(reps[p][i][t] for i in range(n)) for t in range(n)] for p in range(P)]
    best_len, best_tour = float("inf"), None
    for s in range(sweeps):
        gamma = 2.0 * (1 - s / sweeps) + 0.05
        jperp = -(1.0 / (2.0 * beta)) * math.log(math.tanh(beta * gamma / P))
        for p in range(P):
            x = reps[p]; up, dn = reps[(p - 1) % P], reps[(p + 1) % P]
            for i in range(n):
                for t in range(n):
                    dcl = flip_delta(x, rowsum[p], colsum[p], d, A, B, i, t) / P
                    sig = 2 * x[i][t] - 1
                    neigh = (2 * up[i][t] - 1) + (2 * dn[i][t] - 1)
                    dtot = dcl + 2 * jperp * sig * neigh
                    if dtot <= 0 or rng.random() < math.exp(-beta * dtot):
                        s_new = 1 if x[i][t] == 0 else -1
                        rowsum[p][i] += s_new; colsum[p][t] += s_new
                        x[i][t] ^= 1
        for p in range(P):
            x = reps[p]
            # Jaanch: kya yeh ek sahi rasta hai (har stop ek baar, har time ek stop)?
            if all(rowsum[p][i] == 1 for i in range(n)) and all(colsum[p][t] == 1 for t in range(n)):
                order = [next(i for i in range(n) if x[i][t]) for t in range(n)]
                L = tour_len(order, d)
                if L < best_len:
                    best_len, best_tour = L, order
    return best_len, best_tour

if __name__ == "__main__":
    import sys
    mode = sys.argv[1] if len(sys.argv) > 1 else "tune"
    n = 12
    if mode == "tune":
        betas = [0.05, 0.2, 1.0]
        base, count = 80000, 12
    else:
        betas = [float(sys.argv[2])]
        base, count = 9500, 30
    rows = {}
    for beta in betas:
        gaps, valid, t_total = [], 0, 0.0
        for k in range(count):
            pts = points(random.Random(base + k), n); d = matrix(pts)
            opt = held_karp(d)
            A = 2 * max(max(r) for r in d); B = 1.0
            t0 = time.perf_counter()
            L, tour = sqa_tsp(d, random.Random(base * 3 + k), A, B, beta=beta)
            t_total += time.perf_counter() - t0
            if tour is None:
                gaps.append(None); continue
            valid += 1
            gaps.append(100 * (L - opt) / opt)
        good = [g for g in gaps if g is not None]
        print(f"beta={beta:<5} valid_rasta={valid}/{count}  avg_gap(valid par)={sum(good)/max(1,len(good)):6.2f}%  time/instance={t_total/count:.2f}s", flush=True)
