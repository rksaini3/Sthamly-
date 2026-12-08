"""Quantum-inspired optimizer ka sachcha benchmark (sirf Python standard library).

Samasya: budget ke andar sabse zyada fayda wale items chunna (0/1 knapsack).
Teen tarike:
  1. Greedy            : fayda/keemat ke anupat se chunna (aadhar rekha)
  2. SA                : classical simulated annealing (quantum-inspired NAHI, sirf classical)
  3. SQA               : simulated quantum annealing (Trotter replicas + transverse field),
                         yeh sach mein "quantum-inspired" kahlaata hai
Sahi jawab: brute force (n chhota rakha hai taaki sab combinations check ho sakein).

Chalane ke liye: python bench.py
Har instance ka nateeja aur summary chhapta hai. Kuch bhi chhupaya nahi gaya.
"""

import math
import random
import time
from itertools import product

N = 16          # items
INSTANCES = 40  # alag-alag random samasyaen
SEED = 2026


def make_instance(rng):
    profit = [rng.randint(10, 100) for _ in range(N)]
    cost = [rng.randint(10, 100) for _ in range(N)]
    budget = int(sum(cost) * 0.4)
    return profit, cost, budget


def value(x, profit, cost, budget):
    """Feasible ho to fayda, warna None."""
    c = sum(cost[i] for i in range(N) if x[i])
    if c > budget:
        return None
    return sum(profit[i] for i in range(N) if x[i])


def energy(x, profit, cost, budget, lam):
    """Penalty ke saath energy (kam = behtar). Bajet paar karne par sazaa."""
    p = sum(profit[i] for i in range(N) if x[i])
    c = sum(cost[i] for i in range(N) if x[i])
    over = max(0, c - budget)
    return -p + lam * over * over


def brute_force(profit, cost, budget):
    best = 0
    for bits in product((0, 1), repeat=N):
        v = value(bits, profit, cost, budget)
        if v is not None and v > best:
            best = v
    return best


def greedy(profit, cost, budget):
    order = sorted(range(N), key=lambda i: profit[i] / cost[i], reverse=True)
    left, total = budget, 0
    for i in order:
        if cost[i] <= left:
            left -= cost[i]
            total += profit[i]
    return total


def simulated_annealing(profit, cost, budget, rng, steps=20000):
    lam = 2 * max(profit) + 1
    x = [rng.randint(0, 1) for _ in range(N)]
    cur = energy(x, profit, cost, budget, lam)
    best = value(x, profit, cost, budget) or 0
    t0, t1 = 50.0, 0.5
    for s in range(steps):
        T = t0 * (t1 / t0) ** (s / steps)
        i = rng.randrange(N)
        x[i] ^= 1
        new = energy(x, profit, cost, budget, lam)
        if new <= cur or rng.random() < math.exp(-(new - cur) / T):
            cur = new
            v = value(x, profit, cost, budget)
            if v is not None and v > best:
                best = v
        else:
            x[i] ^= 1
    return best


def simulated_quantum_annealing(profit, cost, budget, rng, P=8, sweeps=800, beta=1.0):
    """Trotter replicas. Transverse field Gamma ghatakar classical state tak le jaate hain.
    Har replica ek 'time slice' hai; paas-paas ke slices ek dusre se judte hain (J_perp)."""
    lam = 2 * max(profit) + 1
    reps = [[rng.randint(0, 1) for _ in range(N)] for _ in range(P)]
    best = 0
    for s in range(sweeps):
        gamma = 2.0 * (1 - s / sweeps) + 0.05
        # J_perp: transverse field se paida hua coupling
        jperp = -(1.0 / (2.0 * beta)) * math.log(math.tanh(beta * gamma / P))
        for p in range(P):
            x = reps[p]
            up, dn = reps[(p - 1) % P], reps[(p + 1) % P]
            for i in range(N):
                # classical energy ka farq (ek hi flip)
                before = energy(x, profit, cost, budget, lam)
                x[i] ^= 1
                after = energy(x, profit, cost, budget, lam)
                x[i] ^= 1
                d_cl = (after - before) / P
                sig = 2 * x[i] - 1
                neigh = (2 * up[i] - 1) + (2 * dn[i] - 1)
                d_j = 2 * jperp * sig * neigh
                d = d_cl + d_j
                if d <= 0 or rng.random() < math.exp(-beta * d):
                    x[i] ^= 1
        for rep in reps:
            v = value(rep, profit, cost, budget)
            if v is not None and v > best:
                best = v
    return best


def main():
    stats = {"greedy": [], "sa": [], "sqa": []}
    hits = {"greedy": 0, "sa": 0, "sqa": 0}
    times = {"greedy": 0.0, "sa": 0.0, "sqa": 0.0}
    for k in range(INSTANCES):
        # Har instance ka apna seed: sab tarike ek hi samasya par chalte hain.
        profit, cost, budget = make_instance(random.Random(SEED + k))
        opt = brute_force(profit, cost, budget)
        if opt == 0:
            continue
        solver_rng = random.Random(SEED * 7 + k)
        results = {}
        t = time.perf_counter(); results["greedy"] = greedy(profit, cost, budget); times["greedy"] += time.perf_counter() - t
        t = time.perf_counter(); results["sa"] = simulated_annealing(profit, cost, budget, solver_rng); times["sa"] += time.perf_counter() - t
        t = time.perf_counter(); results["sqa"] = simulated_quantum_annealing(profit, cost, budget, solver_rng); times["sqa"] += time.perf_counter() - t
        for m, v in results.items():
            gap = 100.0 * (opt - v) / opt
            stats[m].append(gap)
            if v == opt:
                hits[m] += 1
        print(f"#{k+1:02d} optimum={opt:4d}  greedy={results['greedy']:4d}  SA={results['sa']:4d}  SQA={results['sqa']:4d}")

    runs = len(stats["greedy"])
    print()
    print(f"Kul instances: {runs} (har ek ka sahi jawab brute force se)")
    print(f"{'Tarika':<10}{'Sahi jawab (%)':>16}{'Avg gap (%)':>14}{'Avg time (s)':>14}")
    for m, label in [("greedy", "Greedy"), ("sa", "SA"), ("sqa", "SQA")]:
        hit_rate = 100.0 * hits[m] / runs
        avg_gap = sum(stats[m]) / runs
        avg_time = times[m] / runs
        print(f"{label:<10}{hit_rate:>15.1f}%{avg_gap:>13.2f}%{avg_time:>14.3f}")


if __name__ == "__main__":
    main()
