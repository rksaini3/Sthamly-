# Quantum Lab: benchmark code

Ye folder wo scripts rakhta hai jinse Quantum Lab ke nateeje nikle hain. Sab hisaab classical code ya simulation se hai. **Koi quantum hardware (QPU) is mein nahi chalta.**

## Setup

```bash
pip install -r requirements.txt
```

Sirf `ortools` (CP-SAT solver) aur `numpy` (fraud synthetic data) chahiye. Baaki sab Python ki standard library hai.

## Files aur kya measure karti hain

| File | Kya karti hai |
|---|---|
| `tsp_bench.py` | TSP helper: points, distance matrix, nearest neighbour, 2-opt, simulated annealing (SA). Baaki TSP files isi ko import karti hain. |
| `qubo_tsp.py` | TSP ko QUBO mein badalta hai, Held-Karp (exact) aur simulated quantum annealing (SQA) ka simulation. |
| `final_tsp.py` | Chhote TSP par QUBO+SQA ki final tulna. |
| `tsp30.py` | n=30 TSP: NN, NN+2-opt, SA. Reference "best-known" hai, optimum nahi. |
| `partition.py` | Number partition: LPT, SA, SQA vs exact DP (n=20, 40 instances). |
| `jobshop.py` | Job-shop 10x5 (15 instances): Greedy, SA, CP-SAT 30s. |
| `big_knap.py` | Knapsack n=200: CP-SAT vs classical heuristics. |
| `fair_tune.py` | SA/SQA ka fair parameter tuning, alag seeds par. |
| `repro.py` | Reproducibility check: `fair_tune.py` ko do baar chala kar nateeje same hain ya nahi. |
| `quantum_inspired_bench.py` | Quantum-inspired (SQA) ka aam benchmark, kai problems par. |
| `fraud_synth.py` | Synthetic fraud data par logistic regression ka pipeline check. **Ye real fraud evidence nahi hai.** |

## Chalane ke liye

```bash
python3 partition.py
python3 jobshop.py
python3 tsp30.py
python3 fraud_synth.py
```

Har script ka output uske aakhri table mein hai. Lambe scripts (jaise `big_knap.py`, `fair_tune.py`) kuch minute le sakte hain.

## Seemaayen (zaroor padhein)

- **SQA ek simulation hai**, quantum hardware nahi. Iske nateeje hardware par wahi hon, ye nahi maana ja sakta.
- **Problem sizes chhote hain** (jaise partition n=20, TSP n=30). Bade real data par nateeja alag ho sakta hai.
- **Seed ki wajah se nateeje badalte hain.** Hamare tests alag seeds par hain, par machine aur Python version ke saath thoda fark aa sakta hai.
- **TSP n=30 mein reference "best-known" hai**, exact optimum nahi.
- **Fraud data synthetic hai.** Real customer data par ye test nahi hua.

## Nateeja (short)

Ye tests dikhate hain ki in problems par classical CP-SAT aur SA, SQA se behtar ya barabar rahe. Quantum-inspired tareeka abhi tak classical se behtar sabit nahi hua.
