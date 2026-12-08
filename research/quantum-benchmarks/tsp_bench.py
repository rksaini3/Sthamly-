"""Delivery rasta (TSP) ki parakh. Sahi jawab n=12 par Held-Karp se.
Tarike: Nearest-neighbour, NN + 2-opt, aur permutation par simulated annealing (2-opt moves)."""
import math, random, time

def points(rng, n):
    return [(rng.uniform(0, 100), rng.uniform(0, 100)) for _ in range(n)]

def matrix(pts):
    n = len(pts)
    return [[math.dist(pts[i], pts[j]) for j in range(n)] for i in range(n)]

def tour_len(t, d):
    return sum(d[t[i]][t[(i + 1) % len(t)]] for i in range(len(t)))

def held_karp(d):
    n = len(d)
    INF = float("inf")
    dp = {}
    for j in range(1, n):
        dp[(1 << j, j)] = d[0][j]
    for size in range(2, n):
        for sub in range(1, 1 << n):
            if bin(sub).count("1") != size or sub & 1:
                continue
            for j in range(1, n):
                if not sub >> j & 1:
                    continue
                prev = sub ^ (1 << j)
                dp[(sub, j)] = min(dp[(prev, k)] + d[k][j] for k in range(1, n) if prev >> k & 1)
    full = (1 << n) - 2
    return min(dp[(full, j)] + d[j][0] for j in range(1, n))

def nearest_neighbour(d):
    n = len(d); left = set(range(1, n)); t = [0]
    while left:
        nxt = min(left, key=lambda j: d[t[-1]][j]); t.append(nxt); left.remove(nxt)
    return t

def two_opt(t, d):
    n = len(t); improved = True
    while improved:
        improved = False
        for i in range(1, n - 1):
            for j in range(i + 1, n):
                a, b = t[i - 1], t[i]; c, e = t[j], t[(j + 1) % n]
                delta = d[a][c] + d[b][e] - d[a][b] - d[c][e]
                if delta < -1e-9:
                    t[i:j + 1] = t[i:j + 1][::-1]; improved = True
    return t

def sa_tour(d, rng, steps=20000):
    n = len(d)
    t = list(range(n)); rng.shuffle(t)
    cur = tour_len(t, d); best = cur; best_t = t[:]
    avg = cur / n
    T0, T1 = 0.5 * avg, 0.01 * avg
    for s in range(steps):
        T = T0 * (T1 / T0) ** (s / steps)
        i, j = sorted(rng.sample(range(n), 2))
        if j - i < 1: continue
        a, b = t[i - 1], t[i]; c, e = t[j], t[(j + 1) % n]
        delta = d[a][c] + d[b][e] - d[a][b] - d[c][e]
        if delta <= 0 or rng.random() < math.exp(-delta / T):
            t[i:j + 1] = t[i:j + 1][::-1]
            cur += delta
            if cur < best - 1e-9:
                best = cur; best_t = t[:]
    return best_t

def main():
    rng = random.Random(42)
    rows = {"NN": [], "NN+2opt": [], "SA": []}
    times = {k: 0.0 for k in rows}
    runs = 0
    for k in range(50):
        pts = points(random.Random(42 + k), 12)
        d = matrix(pts)
        opt = held_karp(d)
        runs += 1
        for name, fn in [
            ("NN", lambda: nearest_neighbour(d)),
            ("NN+2opt", lambda: two_opt(nearest_neighbour(d), d)),
            ("SA", lambda: sa_tour(d, random.Random(7 * k + 1))),
        ]:
            t0 = time.perf_counter(); tour = fn(); times[name] += time.perf_counter() - t0
            L = tour_len(tour, d)
            rows[name].append(100 * (L - opt) / opt)
    print(f"n=12, {runs} samasyaen, sahi jawab Held-Karp se")
    print(f"{'Tarika':<10}{'Avg gap (%)':>14}{'Optimum mila (%)':>20}{'Time (s)':>12}")
    for name in rows:
        gaps = rows[name]
        hit = 100 * sum(1 for g in gaps if g < 1e-6) / len(gaps)
        print(f"{name:<10}{sum(gaps)/len(gaps):>14.2f}{hit:>19.1f}%{times[name]/runs:>12.3f}")

if __name__ == "__main__":
    main()
