const lesson = {
  sections: [
    {
      heading: "The ML opportunity cost problem",
      body: `Every ML project you build has an opportunity cost: the simpler solution you didn't build instead.

A gradient boosting model has real costs beyond training time:
- Infrastructure: serving endpoint, monitoring, retraining pipeline
- Maintenance: data drift, model decay, feature schema changes
- Debugging: model failures are harder to diagnose than rule failures
- Ownership: someone needs to understand and maintain this indefinitely
- Latency: model inference adds latency that rules don't

A well-designed rule set has almost none of these costs. Rules are instantly readable, trivially testable, version-controlled with the rest of your code, and require no specialized ML infrastructure to serve.

The question isn't "can ML do this?" (ML can do almost anything). The question is "does ML do this *better enough* to justify its total cost of ownership?"

For many business problems, the honest answer is no. The cases where ML is clearly worth it:
- The task requires pattern recognition humans struggle to specify explicitly (image content, NLP sentiment, recommendation ranking)
- The scale makes manual rules maintenance impractical
- The accuracy gap between ML and rules is large and business-critical
- The decision needs to continuously adapt to a changing distribution`,
    },
    {
      heading: "The decision framework",
      body: `Before modeling, answer these five questions:

**1. Can you write the rules?**
If a senior domain expert can articulate the decision logic in an afternoon, write the rules first. Test them. Only consider ML if the rules fail on a significant fraction of real cases that matter.

**2. How often does the rule logic change?**
Rules that change weekly favor ML — maintaining 200 if/else statements is painful. Rules that haven't changed in 2 years favor rules — ML adds risk of unexplained behavior changes.

**3. What does a wrong answer cost?**
High-stakes errors (medical, financial, legal) often require explainable decisions. "The model said so" is not an acceptable explanation to a regulator or a wronged customer. Rules are inherently explainable.

**4. How much labeled data do you have?**
Less than ~1,000 examples: rules or a simple model. A gradient boosting model with 300 training examples is often worse than 10 rules written by a domain expert.

**5. What's the maintenance burden comparison?**
Be honest. Rules maintained by 3 people may be better maintained than an ML model owned by 1 person who's also on-call.`,
    },
    {
      heading: "Where rules reliably beat ML",
      body: `There are whole problem classes where rules consistently outperform ML in practice — not theoretically, but in the actual operational reality of running a business:

**Business logic enforcement**: "Never show a price below cost." "Never approve a loan above 5x income." These are constraints, not predictions. ML should never be in the loop for hard constraints.

**Low-data, high-stakes classification**: Fraud rules for rare attack patterns you've seen 3 times. You don't have enough examples to train a reliable model, but you can write: **if merchant_country != card_country AND transaction > 500 AND hour_of_day BETWEEN 2 AND 5 AND is_new_merchant**.

**SLA routing and escalation logic**: "If CSAT < 3 AND product = Enterprise AND days_to_renewal < 60, escalate to senior support." The business can maintain this. An ML model adds opacity with no accuracy benefit.

**Regulatory compliance**: Many regulated industries require decisions that can be explained on paper. Rules have a paper trail; a feature importance plot is not the same thing.

**The honest test**: build both. Compare on a held-out set of real cases. If rules are within 5% accuracy on the metric that matters, ship the rules.`,
    },
    {
      heading: "Making the argument internally",
      body: `"Just use rules" can be a hard sell in teams where ML is the default answer and rules feel like regression.

**Frame it as a baseline, not a ceiling**: "Before we build the model, let's see what rules achieve. If they get us to 80% of the way there, we'll understand exactly what the model needs to solve that rules can't."

**Quantify total cost of ownership**: Time to build + time to maintain + infrastructure cost + on-call burden. Compare this honestly between the ML approach and the rules approach. Include ongoing costs, not just initial build.

**Point to the iteration speed**: Rules can be updated in hours. A model update cycle (data collection → training → eval → deploy) takes days to weeks. For problems that need frequent adjustment, rules win on cycle time.

**Use accuracy parity as the argument**: If you can demonstrate rules within 3% of the model's accuracy on the actual problem metric, the default choice should be rules unless there's a specific reason not to. The burden of proof is on the more complex solution.`,
    },
  ],
  codeExamples: [
    {
      filename: "rules_vs_ml_comparison.py",
      code: `# Systematically compare a rule-based system vs. ML on a classification task
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, f1_score
from typing import Callable

np.random.seed(42)
n = 5000

# Simulate: support ticket escalation dataset
df = pd.DataFrame({
    "csat_score":         np.random.choice([1, 2, 3, 4, 5], n, p=[0.05, 0.10, 0.20, 0.35, 0.30]),
    "product_tier":       np.random.choice(["free", "starter", "pro", "enterprise"], n, p=[0.4, 0.3, 0.2, 0.1]),
    "days_to_renewal":    np.random.randint(0, 365, n),
    "open_tickets_count": np.random.poisson(2, n),
    "response_time_h":    np.random.exponential(4, n),
    "is_bug_report":      np.random.choice([0, 1], n, p=[0.7, 0.3]),
})

# True label: escalate if high-value + unhappy + urgent
df["should_escalate"] = (
    (df["csat_score"] <= 2) |
    ((df["product_tier"] == "enterprise") & (df["csat_score"] <= 3) & (df["days_to_renewal"] < 30)) |
    ((df["is_bug_report"] == 1) & (df["open_tickets_count"] >= 3) & (df["response_time_h"] > 8))
).astype(int)

# Add realistic noise
noise_mask = np.random.rand(n) < 0.05
df.loc[noise_mask, "should_escalate"] = 1 - df.loc[noise_mask, "should_escalate"]

train, test = train_test_split(df, test_size=0.2, random_state=42)

# --- Approach 1: Rule-based (written by a domain expert in 1 hour) ---
def apply_rules(row: pd.Series) -> int:
    if row["csat_score"] <= 2:
        return 1
    if (row["product_tier"] == "enterprise" and
            row["csat_score"] <= 3 and row["days_to_renewal"] < 30):
        return 1
    if (row["is_bug_report"] == 1 and
            row["open_tickets_count"] >= 3 and row["response_time_h"] > 8):
        return 1
    return 0

test_rules_preds = test.apply(apply_rules, axis=1)
rules_f1 = f1_score(test["should_escalate"], test_rules_preds)

# --- Approach 2: Gradient Boosting ---
feature_cols = ["csat_score", "days_to_renewal", "open_tickets_count",
                "response_time_h", "is_bug_report"]
train_enc = pd.get_dummies(train, columns=["product_tier"])
test_enc  = pd.get_dummies(test,  columns=["product_tier"])
# Align columns
train_enc, test_enc = train_enc.align(test_enc, join="left", axis=1, fill_value=0)
all_features = [c for c in train_enc.columns
                if c not in ["should_escalate"] and c not in df.columns.difference(feature_cols + ["product_tier"]).tolist()
                or c.startswith("product_tier_")]
all_features = [c for c in train_enc.columns if c != "should_escalate"]

gb = GradientBoostingClassifier(n_estimators=100, random_state=42)
gb.fit(train_enc[all_features], train["should_escalate"])
ml_preds = gb.predict(test_enc[all_features])
ml_f1 = f1_score(test["should_escalate"], ml_preds)

# --- Compare ---
print(f"{'Method':<20} {'F1 Score':>10}  {'Explainable':>12}  {'Maintainable':>14}")
print("-" * 62)
print(f"{'Rule-based':<20} {rules_f1:>10.4f}  {'Yes':>12}  {'Yes (if/else)':>14}")
print(f"{'Gradient Boosting':<20} {ml_f1:>10.4f}  {'Partial':>12}  {'Requires ML eng':>14}")
print(f"\\nF1 gap: {abs(ml_f1 - rules_f1):.4f}")
print(f"Verdict: {'Ship the rules' if abs(ml_f1 - rules_f1) < 0.05 else 'ML wins on accuracy'}")`,
    },
  ],
  checklist: [
    "Build a rule-based baseline before any ML model — quantify the accuracy gap first",
    "If rules are within 5% on your key metric, the burden of proof is on ML to justify its TCO",
    "Hard business constraints (pricing floors, regulatory limits) should always be rules, never ML predictions",
    "Estimate total cost of ownership: build + maintain + infra + on-call — not just training time",
    "Rules updated weekly: ML may win on maintainability. Rules stable for years: rules almost always win.",
    "For <1,000 labeled examples, rules written by domain experts usually beat data-hungry models",
  ],
  gotchas: [
    {
      title: "Rules that work can make ML look bad for the wrong reason",
      body: "If your rules are already capturing 90% of the easy cases, an ML model trained on the same data will look like it's only marginally better. This can lead to 'rules are good enough' when the model might be much better on the hard cases that matter most. Always evaluate on stratified subsets, not just overall accuracy.",
    },
    {
      title: "Rules drift invisibly too",
      body: "Rules have maintenance problems that are easy to underestimate. They accumulate over years — 'temporary' special cases become permanent, original authors leave, and nobody knows why rule #47 exists. A well-maintained ML model with proper monitoring can outperform a legacy rule system with 200 undocumented conditions. Don't assume rules are maintenance-free.",
    },
  ],
};

export default lesson;
