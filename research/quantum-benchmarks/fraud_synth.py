"""Upgrade 4 (SYNTHETIC DATA): fraud pipeline check. Yeh real fraud ka saboot NAHI hai.
Random transactions, label ek nakli (planted) rule se. Sirf dekha ja raha hai ki pipeline kaam karti hai
aur classical model (logistic regression) ka nateeja kya aata hai. Quantum/SQA yahan nahi chalaya."""
import numpy as np
rng = np.random.default_rng(42)
n = 50_000
amount = rng.lognormal(4, 1, n)
hour = rng.integers(0, 24, n)
dist_km = rng.exponential(10, n)
vel_1h = rng.poisson(1.5, n)
X = np.column_stack([np.log1p(amount), hour / 24, np.log1p(dist_km), vel_1h])
# nakli rule: bada amount + raat + zyada velocity => fraud ka chance zyada (noise ke saath)
logit = -6.0 + 0.8 * (np.log1p(amount) - 4) + 1.5 * ((hour < 5) | (hour > 23)) + 0.6 * (vel_1h - 1.5)
y = (rng.random(n) < 1 / (1 + np.exp(-logit))).astype(float)
print(f"Rows: {n}, fraud rate: {100*y.mean():.2f}%")

idx = rng.permutation(n); tr, te = idx[:40_000], idx[40_000:]
mu, sd = X[tr].mean(0), X[tr].std(0)
Xs = (X - mu) / sd; Xs = np.column_stack([np.ones(n), Xs])
w = np.zeros(Xs.shape[1])
for _ in range(2000):   # gradient descent logistic regression
    p = 1 / (1 + np.exp(-Xs[tr] @ w)); w -= 0.5 * Xs[tr].T @ (p - y[tr]) / len(tr)
score = Xs[te] @ w; yt = y[te]

def auc(s, t):
    order = np.argsort(s); ranks = np.empty(len(s)); ranks[order] = np.arange(1, len(s) + 1)
    pos = t == 1; npos, nneg = pos.sum(), (~pos).sum()
    return (ranks[pos].sum() - npos * (npos + 1) / 2) / (npos * nneg)

pred = score > np.quantile(score, 0.99)   # top 1% ko fraud maana
tp = (pred & (yt == 1)).sum(); fp = (pred & (yt == 0)).sum(); fn = ((~pred) & (yt == 1)).sum()
print(f"Logistic regression (test): AUC={auc(score, yt):.3f}")
print(f"Top 1% flag: precision={tp/(tp+fp):.3f}, recall={tp/(tp+fn):.3f}")
print(f"Random baseline precision ~ fraud rate = {100*yt.mean():.2f}%")
