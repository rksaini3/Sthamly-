"""TSP n=30: sahi jawab nahi nikal sakte (Held-Karp n=30 par nahi chalta).
Reference = 'best-known': 10 lambe SA run (100k steps) + 2-opt polish, sab mein sabse chhota.
Isliye gap 'best-known' se hai, sach mein optimum se nahi."""
import random, time
from tsp_bench import points, matrix, tour_len, nearest_neighbour, two_opt, sa_tour

N, COUNT = 30, 20
def best_known(d, base):
    best = float("inf")
    for r in range(10):
        t = two_opt(sa_tour(d, random.Random(base + r), steps=100000), d)
        best = min(best, tour_len(t, d))
    return best

rows = {"NN": [], "NN+2opt": [], "SA (20k)": []}
times = {k: 0.0 for k in rows}
for k in range(COUNT):
    pts = points(random.Random(31000 + k), N); d = matrix(pts)
    ref = best_known(d, 555 * k)
    for name, fn in [
        ("NN", lambda: nearest_neighbour(d)),
        ("NN+2opt", lambda: two_opt(nearest_neighbour(d), d)),
        ("SA (20k)", lambda: sa_tour(d, random.Random(7 * k + 3))),
    ]:
        t0 = time.perf_counter(); tour = fn(); times[name] += time.perf_counter() - t0
        rows[name].append(100 * (tour_len(tour, d) - ref) / ref)
    print(f"#{k+1:02d} done", flush=True)

print(f"\nn={N}, {COUNT} samasyaen, reference = best-known (optimum nahi)")
print(f"{'Tarika':<12}{'Avg gap (%)':>14}{'Best-known mila (%)':>22}{'Time (s)':>12}")
for name, g in rows.items():
    hit = 100 * sum(1 for v in g if v < 1e-6) / len(g)
    print(f"{name:<12}{sum(g)/len(g):>14.2f}{hit:>21.1f}%{times[name]/COUNT:>12.3f}")
