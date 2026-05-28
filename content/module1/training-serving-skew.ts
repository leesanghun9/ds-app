const lesson = {
  sections: [
    {
      heading: "What is training/serving skew?",
      body: `Training/serving skew occurs when the feature values a model sees during training differ from the feature values it sees during inference — even for the same raw input.

It has three main forms, each with different causes and detection approaches:

**Feature computation skew**: The same feature is computed with different logic in the training pipeline vs. the serving pipeline. This is the most common form. It often starts as a "good enough" approximation in serving that slowly diverges as the training pipeline evolves.

**Distribution skew**: The statistical distribution of input data shifts after deployment. The model hasn't changed, but the world it's predicting on has. This is sometimes called data drift or covariate shift.

**Label leakage**: Training features inadvertently include information that's derived from the label or that wouldn't be available at inference time. The recommendation system example from the opening is classic label leakage — the feature was computed relative to the label date, not the prediction date.

All three cause the same symptom: offline metrics look great, production metrics don't. But the diagnosis and fix are completely different.`,
    },
    {
      heading: "Detection: catching it before users do",
      body: `The fundamental approach is to make your feature pipeline a single artifact used for both training and serving. If you compute features the same way using the same code path, computation skew is structurally impossible. This is the core value proposition of feature stores.

When a unified pipeline isn't feasible, monitoring is your second line of defense.

**Statistical feature monitoring**: For each feature, track its distribution over time (mean, std, percentiles, null rate). Alert when a feature's distribution deviates significantly from its training distribution. Tools: Evidently, Whylogs, Great Expectations, or a simple custom monitor with KS tests or PSI (Population Stability Index).

**Prediction distribution monitoring**: Track the distribution of your model's output scores or predictions. Unexplained shifts in output distribution often signal upstream feature problems before you have enough labeled data to measure accuracy degradation.

**Shadow scoring**: If you're deploying a new version, run both old and new models on live traffic and compare outputs. Large disagreements often reveal feature computation differences.

The most important signal: **training/serving feature comparison at deployment time**. Before any model goes to production, run the serving pipeline on your training examples and verify the feature values match. This catches computation skew immediately.`,
    },
    {
      heading: "The label leakage variant",
      body: `Label leakage is specifically when training features are computed using information that derives from or correlates with the label in a way that wouldn't exist at inference time.

Common forms:
- **Future data leakage**: Using a feature that's computed at a time after the prediction point (account balance post-transaction, post-event user behavior)
- **Target encoding computed on full dataset**: Computing target-encoded features on the entire dataset before splitting train/test
- **ID-based leakage**: Including a customer or session ID that the model can use to memorize specific examples from training

The dangerous thing about label leakage is that it makes models look better than they are. High offline metrics are a feature, not a bug — until production.

Detection: hold out a time-based validation set (not random split) and check if model performance degrades significantly. Temporal validation exposes most leakage because the future information isn't available in the hold-out period. If your model performs dramatically worse on temporal hold-out than on random hold-out, you likely have leakage.`,
    },
    {
      heading: "Prevention in practice",
      body: `The most reliable prevention: **make feature computation a shared library** imported by both training and serving. Not a "same logic" agreement — the same function call.

When that's not possible (e.g., online serving can't import your heavy training dependencies), write integration tests that:
1. Run the training feature computation on a sample of real requests
2. Run the serving feature computation on the same requests
3. Assert the feature values are identical (or within numerical tolerance)

Run these tests as part of every training pipeline run and every serving deployment. This catches divergence as it's introduced, not weeks later.

For label leakage prevention: enforce temporal splits in all evaluation pipelines. Ban random splits for time-series or event-based predictions. Build a checklist for feature review that asks: "For any record we'd predict on, would this feature value be available at prediction time?" If the answer requires thought, it probably needs a test.`,
    },
  ],
  codeExamples: [
    {
      filename: "feature_drift_monitor.py",
      code: `import numpy as np
import pandas as pd
from scipy import stats
from dataclasses import dataclass
from typing import Optional

@dataclass
class DriftReport:
    feature: str
    training_mean: float
    serving_mean: float
    ks_statistic: float
    ks_pvalue: float
    psi: float
    alert: bool

def population_stability_index(expected: np.ndarray, actual: np.ndarray, buckets: int = 10) -> float:
    """PSI > 0.2 = significant shift; > 0.1 = moderate shift."""
    breakpoints = np.percentile(expected, np.linspace(0, 100, buckets + 1))
    breakpoints[0] -= 1e-10
    breakpoints[-1] += 1e-10

    expected_counts = np.histogram(expected, bins=breakpoints)[0] / len(expected)
    actual_counts   = np.histogram(actual,   bins=breakpoints)[0] / len(actual)

    # Avoid log(0)
    expected_counts = np.clip(expected_counts, 1e-10, None)
    actual_counts   = np.clip(actual_counts,   1e-10, None)

    return np.sum((actual_counts - expected_counts) * np.log(actual_counts / expected_counts))

def monitor_feature_drift(
    training_df: pd.DataFrame,
    serving_df: pd.DataFrame,
    features: list[str],
    psi_threshold: float = 0.1,
) -> list[DriftReport]:
    reports = []
    for feat in features:
        train_vals   = training_df[feat].dropna().values
        serving_vals = serving_df[feat].dropna().values

        ks_stat, ks_pval = stats.ks_2samp(train_vals, serving_vals)
        psi = population_stability_index(train_vals, serving_vals)

        reports.append(DriftReport(
            feature=feat,
            training_mean=float(np.mean(train_vals)),
            serving_mean=float(np.mean(serving_vals)),
            ks_statistic=round(ks_stat, 4),
            ks_pvalue=round(ks_pval, 4),
            psi=round(psi, 4),
            alert=psi > psi_threshold,
        ))

    return reports

# --- Usage ---
# Simulate: two features, one drifting
np.random.seed(42)
n = 10_000
training = pd.DataFrame({
    "days_since_login":    np.random.exponential(7, n),
    "transaction_amount":  np.random.lognormal(4, 1, n),
})
# Drift: transaction_amount distribution shifts (mean up 2x)
serving = pd.DataFrame({
    "days_since_login":    np.random.exponential(7, n),
    "transaction_amount":  np.random.lognormal(5, 1, n),
})

reports = monitor_feature_drift(training, serving, ["days_since_login", "transaction_amount"])
for r in reports:
    status = "ALERT" if r.alert else "OK   "
    print(f"[{status}] {r.feature:<25} PSI={r.psi:.4f}  KS={r.ks_statistic:.4f}  "
          f"train_mean={r.training_mean:.2f}  serving_mean={r.serving_mean:.2f}")`,
    },
    {
      filename: "temporal_validation.py",
      code: `import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import roc_auc_score

# Demonstrate how random split vs. temporal split reveals label leakage

np.random.seed(42)
n = 50_000

# Simulate transaction data with a time component
df = pd.DataFrame({
    "transaction_date": pd.date_range("2023-01-01", periods=n, freq="h"),
    "amount":           np.random.lognormal(3, 1, n),
    "merchant_risk":    np.random.uniform(0, 1, n),
    "hour_of_day":      np.arange(n) % 24,
})
# Label: fraud
df["is_fraud"] = (
    (df["merchant_risk"] > 0.8) |
    (df["amount"] > np.exp(6))
).astype(int)

# Leaky feature: account status computed AFTER fraud detection
# (in practice: "was this account flagged within 24h of transaction")
df["account_flagged_24h"] = df["is_fraud"]  # This is pure leakage

features_clean = ["amount", "merchant_risk", "hour_of_day"]
features_leaky = features_clean + ["account_flagged_24h"]

def evaluate(df, features, split_type="random"):
    if split_type == "random":
        mask = np.random.rand(len(df)) < 0.8
        train, test = df[mask], df[~mask]
    else:  # temporal
        cutoff = df["transaction_date"].quantile(0.8)
        train = df[df["transaction_date"] <= cutoff]
        test  = df[df["transaction_date"] >  cutoff]

    clf = GradientBoostingClassifier(n_estimators=100, random_state=42)
    clf.fit(train[features], train["is_fraud"])
    preds = clf.predict_proba(test[features])[:, 1]
    return roc_auc_score(test["is_fraud"], preds)

results = {
    ("Clean features",  "Random split"):   evaluate(df, features_clean, "random"),
    ("Clean features",  "Temporal split"): evaluate(df, features_clean, "temporal"),
    ("Leaky features",  "Random split"):   evaluate(df, features_leaky, "random"),
    ("Leaky features",  "Temporal split"): evaluate(df, features_leaky, "temporal"),
}

print(f"{'Scenario':<35} {'AUC':>6}")
print("-" * 45)
for (feats, split), auc in results.items():
    flag = " ← leakage detected!" if feats == "Leaky features" and split == "Temporal split" and auc < 0.85 else ""
    print(f"{feats + ' / ' + split:<35} {auc:.4f}{flag}")

print("\\nLeakage signature: high AUC on random split, drops sharply on temporal split.")`,
    },
  ],
  checklist: [
    "Use a single feature computation code path for both training and serving — 'same logic' agreements rot",
    "Write integration tests that compare training vs. serving feature values on the same inputs before every deploy",
    "Always use temporal splits for evaluation, not random splits, on time-ordered data",
    "Monitor PSI and KS statistics per feature in production; alert at PSI > 0.1",
    "For any feature, ask: 'Would this value be available at prediction time?' — if uncertain, add a test",
    "If offline metrics are dramatically better than production, assume skew or leakage first",
  ],
  gotchas: [
    {
      title: "Preprocessing in notebooks that doesn't make it to serving",
      body: "The most common source of skew: a DS applies a log transform or imputation in a notebook during exploration, the model trains on it, but the serving API receives raw features. Normalize preprocessing into your feature library or a sklearn Pipeline that gets serialized with the model.",
    },
    {
      title: "Null handling differences between Pandas and your serving language",
      body: "Pandas fills nulls with NaN (float). Many serving stacks (Java, Go) represent missing values differently. A feature that was 0.0 in training (NaN filled with 0) can be -1 or null in serving, completely changing the model's behavior on missing data. Test explicitly with null inputs.",
    },
  ],
};

export default lesson;
