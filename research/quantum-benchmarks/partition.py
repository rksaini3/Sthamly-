"""Manufacturing jaisa test: n kaam ko do machine par is tarah baanto ki dono ka load barabar ho (partition).
Sahi jawab: subset-sum DP. Tarike: LPT (greedy), classical SA, aur SQA (QUBO = (sum w x - T)^2 par)."""
import math, random, time

def exact_best_diff(w):
    total = sum(w); half = total // 2
    reach = 1
    for x in w:
        reach |= reach << x
    best = max(s for s in range(half + 1) if reach >> s & 1)
    return total - 2 * best   # difference between two machines

def lpt(w):
    a = b = 0
    for x in sorted(w, reverse=True):
        if a <= b: a += x
        else: b += x
    return abs(a - b)

def energy(x, w, T):
    s = sum(wi for wi, xi in zip(w, x) if xi)
    return (s - T) ** 2

def sa(w, rng, steps=20000):
    n = len(w); T = sum(w) / 2
    x = [rng.randint(0, 1) for _ in range(n)]
    cur = energy(x, w, T); best = abs(2 * sum(wi for wi, xi in zip(w, x) if xi) - sum(w))
    t0, t1 = 5000.0, 1.0
    for s in range(steps):
        Tm = t0 * (t1 / t0) ** (s / steps)
        i = rng.randrange(n); x[i] ^= 1
        new = energy(x, w, T)
        if new <= cur or rng.random() < math.exp(-(new - cur) / Tm):
            cur = new
            best = min(best, abs(2 * sum(wi for wi, xi in zip(w, x) if xi) - sum(w)))
        else:
            x[i] ^= 1
    return best

def sqa(w, rng, P=8, sweeps=800, beta=0.5):
    n = len(w); T = sum(w) / 2
    reps = [[rng.randint(0, 1) for _ in range(n)] for _ in range(P)]
    best = float("inf")
    for s in range(sweeps):
        gamma = 2.0 * (1 - s / sweeps) + 0.05
        jperp = -(1.0 / (2.0 * beta)) * math.log(math.tanh(beta * gamma / P))
        for p in range(P):
            x = reps[p]; up, dn = reps[(p - 1) % P], reps[(p + 1) % P]
            for i in range(n):
                before = energy(x, w, T); x[i] ^= 1; after = energy(x, w, T); x[i] ^= 1
                sig = 2 * x[i] - 1
                d = (after - before) / P + 2 * jperp * sig * ((2 * up[i] - 1) + (2 * dn[i] - 1))
                scale = 1.0 / (sum(w) ** 2 / n) if sum(w) else 1.0
                if d * scale <= 0 or rng.random() < math.exp(-beta * d * scale):
                    x[i] ^= 1
        for rep in reps:
            best = min(best, abs(2 * sum(wi for wi, xi in zip(w, rep) if xi) - sum(w)))
    return best

if __name__ == "__main__":
    n, count = 20, 40
    hits = {"LPT": 0, "SA": 0, "SQA": 0}; gaps = {k: [] for k in hits}; tt = {k: 0.0 for k in hits}
    for k in range(count):
        w = [random.Random(4000 + k).randint(10, 100) for _ in range(n)]
        w = [random.Random(4000 + k * 100 + i).randint(10, 100) for i in range(n)]
        opt = exact_best_diff(w)
        for name, fn in [("LPT", lambda: lpt(w)), ("SA", lambda: sa(w, random.Random(k + 1))), ("SQA", lambda: sqa(w, random.Random(k + 2)))]:
            t0 = time.perf_counter(); v = fn(); tt[name] += time.perf_counter() - t0
            hits[name] += (v == opt)
            gaps[name].append(v - opt)
    print(f"n={n}, {count} samasyaen. Sahi = DP. Gap = (machine ke load ka farq) - (sahi farq), units mein.")
    print(f"{'Tarika':<8}{'Sahi (%)':>10}{'Avg extra farq':>16}{'Time (s)':>11}")
    for name in hits:
        print(f"{name:<8}{100*hits[name]/count:>9.1f}%{sum(gaps[name])/count:>16.2f}{tt[name]/count:>11.3f}")
