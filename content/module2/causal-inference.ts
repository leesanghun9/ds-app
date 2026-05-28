const lesson = {
  sections: [
    {
      heading: "The fundamental problem of causal inference",
      body: `The core challenge: to measure a causal effect, you'd need to observe the same unit under both treatment and control simultaneously. That's impossible — you can never know what would have happened to a specific user if they hadn't received the email.

The counterfactual: for every treated unit, there's a counterfactual world where they weren't treated. You can't observe both outcomes for the same unit. You can only observe one.

Randomized experiments (A/B tests) solve this by making the treatment and control groups statistically identical before treatment. The observed difference in outcomes is then the average causal effect — not because we observed counterfactuals, but because we made the groups exchangeable.

Observational data doesn't have this property. Users who received emails (or made purchases, or visited the store) may be fundamentally different from those who didn't. The email didn't cause the purchase — both were caused by a third variable: being a highly engaged user.

This third variable is a **confounder**: a variable that affects both treatment assignment and the outcome. Confounders make correlation ≠ causation.`,
    },
    {
      heading: "Confounders: how to identify and handle them",
      body: `A confounder is a common cause: it causes both the treatment and the outcome. If you don't adjust for it, your causal estimate is biased.

**Example**: Studying whether seatbelt use reduces injury severity.
- Confounder 1: speed — fast drivers may wear seatbelts less AND get more severe injuries
- Confounder 2: age — older drivers may wear seatbelts more AND get more severe injuries

If you don't adjust for these, your seatbelt estimate mixes the true causal effect with these confounding associations.

**Adjustment methods**:

*Regression adjustment*: Include confounders as covariates in a regression model. Works when you've measured all important confounders and the relationship is approximately linear.

*Propensity score matching*: Estimate the probability of treatment given observed covariates (the "propensity score"). Match treated and control units with similar propensity scores. Creates a pseudo-randomized comparison group.

*Inverse probability weighting (IPW)*: Weight observations by the inverse of their propensity score. Reweights the sample so treated and control groups have similar covariate distributions.

All of these methods share a critical assumption: **no unmeasured confounders** (also called "unconfoundedness" or "ignorability"). If there are important confounders you haven't measured, these methods won't remove their bias. Randomization is the only design that removes unmeasured confounders.`,
    },
    {
      heading: "Difference-in-differences",
      body: `Difference-in-differences (DiD) is a quasi-experimental method for when you have:
- A treatment group and a control group
- Observations from before and after treatment
- No randomization (some external event or policy caused the treatment)

The DiD estimate: (post-treatment change in treatment group) − (post-treatment change in control group).

This removes time-invariant confounders: things that differ between groups but stay constant over time. The key assumption is **parallel trends**: in the absence of treatment, the treatment and control groups would have followed the same trend.

**Common business applications**:
- Measuring the effect of a price change rolled out to some markets before others
- Evaluating a policy change using comparison to similar companies or regions that didn't change
- Assessing the impact of opening a new store location using similar markets as controls

**The parallel trends assumption is strong and often wrong**. If the treatment group was trending differently from the control group before treatment (e.g., you opened stores in high-growth markets), DiD will be biased. Always plot pre-treatment trends for both groups and check visually.`,
    },
    {
      heading: "Practical causal tools",
      body: `**DoWhy (Microsoft)**: A Python library with a principled four-step framework: model the causal graph, identify the causal estimand, estimate it, refute the estimate. Forces you to be explicit about your assumptions.

**CausalML (Uber)**: Focused on heterogeneous treatment effects — estimating not just the average effect but how effects vary across subgroups. Useful for targeting (who should receive the treatment?).

**EconML (Microsoft)**: Implements Double ML, causal forests, and instrumental variables. Better for continuous treatments and policy learning.

**The refutation step (DoWhy's key insight)**: After estimating a causal effect, run sensitivity tests:
- *Add random common cause*: Add a random variable as a confounder. Effect shouldn't change.
- *Placebo treatment*: Replace treatment with random assignment. Effect should go to zero.
- *Data subset refuter*: Estimate on random subsets. Effect should be stable.

An effect that survives these tests is more credible than one that doesn't. This doesn't prove causality, but it catches the most obvious invalidations.`,
    },
  ],
  codeExamples: [
    {
      filename: "propensity_score_matching.py",
      code: `# Propensity score matching to estimate causal effect of email on purchase
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

np.random.seed(42)
n = 5000

# Simulate confounded observational data
# True causal effect of email: +5% purchase probability
# Confounder: engagement_score (affects both email receipt and purchase)
engagement = np.random.beta(2, 5, n)  # right-skewed, 0-1

# Treatment: high-engagement users get more emails (confounded!)
email_prob = 0.2 + 0.6 * engagement
email_received = np.random.binomial(1, email_prob)

# Outcome: influenced by engagement AND email (but email effect is small)
true_email_effect = 0.05
purchase_prob = 0.05 + 0.5 * engagement + true_email_effect * email_received
purchase_prob = np.clip(purchase_prob, 0, 1)
purchased = np.random.binomial(1, purchase_prob)

df = pd.DataFrame({
    "engagement":      engagement,
    "email_received":  email_received,
    "purchased":       purchased,
})

# Naive estimate: biased because of confounding
naive_effect = df[df.email_received == 1].purchased.mean() - df[df.email_received == 0].purchased.mean()
print(f"Naive estimate (biased):         {naive_effect:.4f}  (true = {true_email_effect:.4f})")

# Propensity score matching
scaler = StandardScaler()
X = scaler.fit_transform(df[["engagement"]])

lr = LogisticRegression()
lr.fit(X, df["email_received"])
df["propensity"] = lr.predict_proba(X)[:, 1]

# 1:1 nearest neighbor matching
treated   = df[df.email_received == 1].copy()
untreated = df[df.email_received == 0].copy()

matched_controls = []
for _, t_row in treated.iterrows():
    dists = (untreated["propensity"] - t_row["propensity"]).abs()
    best_match = untreated.loc[dists.idxmin()]
    matched_controls.append(best_match)
    untreated = untreated.drop(dists.idxmin())  # no replacement

matched_df = pd.concat([treated, pd.DataFrame(matched_controls)], ignore_index=True)

psm_effect = (matched_df[matched_df.email_received == 1].purchased.mean() -
              matched_df[matched_df.email_received == 0].purchased.mean())
print(f"Propensity score matched:        {psm_effect:.4f}  (true = {true_email_effect:.4f})")

# Regression adjustment (alternative)
from sklearn.linear_model import LinearRegression
ols = LinearRegression()
ols.fit(df[["email_received", "engagement"]], df["purchased"])
regression_effect = ols.coef_[0]
print(f"Regression adjusted:             {regression_effect:.4f}  (true = {true_email_effect:.4f})")`,
    },
    {
      filename: "difference_in_differences.py",
      code: `# Difference-in-differences for quasi-experimental evaluation
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

np.random.seed(42)

# Simulate: a price reduction rolled out in 3 of 6 markets
# True causal effect: +12% conversion rate
markets = [f"Market_{i}" for i in range(6)]
treated_markets = markets[:3]
periods = list(range(-8, 12))  # -8 to +11 (0 = treatment start)

rows = []
for market in markets:
    is_treated = market in treated_markets
    base_rate = np.random.uniform(0.08, 0.15)  # market-specific baseline

    for t in periods:
        # Pre-trend noise + market-specific time trend
        trend = base_rate * 0.005 * t
        noise = np.random.normal(0, 0.005)

        treatment_effect = 0.12 * base_rate if (is_treated and t >= 0) else 0

        rate = base_rate + trend + noise + treatment_effect
        rows.append({"market": market, "period": t,
                     "treated": is_treated, "conversion_rate": max(rate, 0)})

df = pd.DataFrame(rows)

# DiD estimate (manual)
pre  = df[df.period < 0]
post = df[df.period >= 0]

pre_treated   = pre[pre.treated].conversion_rate.mean()
pre_control   = pre[~pre.treated].conversion_rate.mean()
post_treated  = post[post.treated].conversion_rate.mean()
post_control  = post[~post.treated].conversion_rate.mean()

did_estimate = (post_treated - pre_treated) - (post_control - pre_control)

print(f"DiD estimate:              {did_estimate:.4f}")
print(f"True effect (approx):      {0.12 * df[df.treated].groupby('market').first()['conversion_rate'].mean():.4f}")

# Parallel trends check: pre-period trends should be similar
print("\\nPre-period average by group:")
print(f"  Treated:  {pre_treated:.4f}")
print(f"  Control:  {pre_control:.4f}")

# Regression DiD (standard approach)
df["post"] = (df["period"] >= 0).astype(int)
df["treated_x_post"] = df["treated"].astype(int) * df["post"]

from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import LabelEncoder

le = LabelEncoder()
df["market_id"] = le.fit_transform(df["market"])

X = pd.get_dummies(df[["market_id", "post"]], columns=["market_id"], drop_first=True)
X["treated_x_post"] = df["treated_x_post"]

reg = LinearRegression().fit(X, df["conversion_rate"])
did_coef = reg.coef_[-1]
print(f"\\nRegression DiD coefficient: {did_coef:.4f}")`,
    },
  ],
  checklist: [
    "Ask 'why did this unit receive treatment?' before any observational analysis — this reveals confounders",
    "Randomized experiments are the only design that controls for unmeasured confounders",
    "For observational estimates, list your confounders explicitly and verify you've measured them",
    "Always plot pre-treatment trends before using DiD — parallel trends is an assumption, not a guarantee",
    "Run refutation tests (DoWhy) on any causal estimate before presenting it",
    "Propensity score matching removes measured confounder bias; it cannot remove unmeasured confounder bias",
  ],
  gotchas: [
    {
      title: "Collider bias: controlling for the wrong variable makes things worse",
      body: "Not all third variables are confounders. A collider is caused by both the treatment and the outcome. Conditioning on a collider (including it in your regression) introduces bias that didn't previously exist. Example: controlling for 'hospitalized' when studying the effect of smoking on disease creates a spurious negative correlation. If you're unsure whether a variable is a confounder or a collider, draw the causal DAG first.",
    },
    {
      title: "External validity: your causal estimate may not generalize",
      body: "Even a perfectly estimated causal effect is local: it applies to your specific population, in your specific context, at your specific time. The effect of a discount email on purchase probability at your company may be completely different from the same intervention at another company, in another country, or on a different user segment. Be precise about the target population when presenting causal estimates.",
    },
  ],
};

export default lesson;
