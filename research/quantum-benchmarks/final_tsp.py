import random, time
from qubo_tsp import points, matrix, held_karp, sqa_tsp
from tsp_bench import tour_len, nearest_neighbour, two_opt, sa_tour
base, count = 9500, 30
res = {"SQA (A=0.5*maxd, 2000 sweeps)": [], "NN+2opt": [], "SA": []}
tm = {k: 0.0 for k in res}; valid = 0
for k in range(count):
    d = matrix(points(random.Random(base + k), 12)); opt = held_karp(d)
    mx = max(max(r) for r in d)
    t0 = time.perf_counter(); L, tour = sqa_tsp(d, random.Random(base * 3 + k), 0.5 * mx, 1.0, P=8, sweeps=2000, beta=1.0); tm["SQA (A=0.5*maxd, 2000 sweeps)"] += time.perf_counter() - t0
    if tour is not None:
        valid += 1; res["SQA (A=0.5*maxd, 2000 sweeps)"].append(100 * (L - opt) / opt)
    else:
        res["SQA (A=0.5*maxd, 2000 sweeps)"].append(None)
    t0 = time.perf_counter(); t = two_opt(nearest_neighbour(d), d); tm["NN+2opt"] += time.perf_counter() - t0
    res["NN+2opt"].append(100 * (tour_len(t, d) - opt) / opt)
    t0 = time.perf_counter(); t = sa_tour(d, random.Random(7 * k + 1)); tm["SA"] += time.perf_counter() - t0
    res["SA"].append(100 * (tour_len(t, d) - opt) / opt)
print(f"n=12, {count} held-out samasyaen, sahi jawab Held-Karp se. SQA valid rasta: {valid}/{count}")
print(f"{'Tarika':<34}{'Avg gap (%)':>14}{'Time (s)':>12}")
for name, g in res.items():
    vals = [v for v in g if v is not None]
    print(f"{name:<34}{sum(vals)/len(vals):>14.2f}{tm[name]/count:>12.3f}")
