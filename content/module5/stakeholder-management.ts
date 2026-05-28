const lesson = {
  sections: [
    {
      heading: "The translation problem",
      body: `Data scientists are trained to evaluate models on metrics: AUC, F1, RMSE, calibration error. Stakeholders are trained to make decisions on: revenue impact, customer satisfaction, risk, compliance. These vocabularies don't overlap.

"Our model achieves 0.87 AUC with calibration error of 0.03" communicates nothing useful to a VP of Product. It sounds good, but they have no frame of reference for whether 0.87 AUC is excellent or just-barely-acceptable for this specific problem.

The translation work is not optional and not someone else's job. If you hand a stakeholder a metric they don't understand, they'll either make a poor decision or ask you to tell them what to conclude — at which point you're making the decision, not them.

The goal of translation: stakeholders should be able to answer "Is this model good enough to ship?" without your help. That requires you to answer three questions for them:
1. What does the model get wrong, and how often?
2. When it's wrong, how costly is the error?
3. How does this compare to the current alternative (no model, rules, human decision)?`,
    },
    {
      heading: "Translating metrics to business language",
      body: `**AUC → discrimination ability**: "The model correctly ranks a fraudulent transaction above a legitimate one 87% of the time." Most stakeholders understand ranking better than area under a curve.

**Precision → false alarm rate**: "When the model flags a transaction as fraud, it's correct 73% of the time. The other 27% are legitimate transactions we'd be blocking." Now they can calculate customer friction costs.

**Recall → miss rate**: "The model catches 91% of actual fraud. The remaining 9% get through undetected." Now they can calculate financial exposure.

**Calibration → "can you trust the probability?"**: "When the model says 80% chance of churn, users actually churn 78% of the time — it's well-calibrated." vs. "The model's 80% confidence actually corresponds to 60% actual rate — you shouldn't trust the numbers, just the ranking."

**The confusion matrix in business terms**: Build a table that shows each cell of the confusion matrix in dollar terms. TP = fraud blocked (saved X per event). FP = legitimate transaction blocked (cost Y per event in customer service, refunds, trust erosion). FN = fraud missed (cost Z). TN = correctly allowed (no cost). Now the stakeholder can evaluate the model using a number they understand: expected daily net value.`,
    },
    {
      heading: "Communicating uncertainty",
      body: `Models have uncertainty. Business people make decisions. These two facts are in tension — stakeholders want a number, and "it depends" is not a useful answer.

The right approach: give them a number AND the range. "Our model predicts this customer will churn with 68% probability. Based on our calibration data, you should expect the actual rate for customers like this to be between 55-75%." This is more honest and lets the stakeholder decide whether the uncertainty is acceptable for their decision.

**What to do with confidence intervals on model performance**:
When reporting model metrics, use bootstrap confidence intervals. "The model's F1 on our test set is 0.76 (95% CI: 0.71–0.80)" is more honest than "0.76." The CI tells you whether a 0.76 vs. 0.78 comparison is meaningful.

**Scenario analysis is more useful than point estimates**:
Instead of "the model will reduce churn by 8%," present: "Under optimistic assumptions: 12% churn reduction. Under our base case: 8%. Under pessimistic assumptions: 4%." Let stakeholders know which scenarios they're most concerned about.

**Communicating model limitations proactively**:
Tell stakeholders where the model is unreliable before they discover it in a post-mortem. "The model performs well for our core user base but we've seen degraded performance on users who joined in the last 30 days — we don't have enough data on them yet." This builds credibility when you're right about the limitation.`,
    },
    {
      heading: "Managing expectations through the model lifecycle",
      body: `Model performance degrades over time. This is not a failure of engineering — it's physics. The world changes; models trained on historical data become less relevant. Stakeholders who aren't told this in advance will blame the DS team when it happens.

**Set expectations at launch**: "Model accuracy is measured on held-out data from the past 6 months. We expect performance to remain stable for 3-6 months before retraining is needed, based on how quickly our user behavior has changed historically."

**Define monitoring thresholds in advance**: Agree with stakeholders on the metric threshold that triggers a model review. "If precision drops below 0.65, we'll investigate and retrain." This turns model degradation from a surprise into a process.

**The retraining conversation**: Make the case for retraining before it becomes urgent. Show the trend: "Precision was 0.74 at launch. It's been declining 0.5pp/month. We're at 0.71 now. I'd recommend scheduling a retrain in the next sprint before we hit our 0.65 threshold." Proactive is much easier than reactive.

**Document model decisions**: For any model in production, maintain a one-page doc that captures: what decisions it influences, what metrics we track, what the thresholds are, who owns it, and when it was last retrained. This makes ownership and handoff explicit rather than implicit.`,
    },
  ],
  codeExamples: [
    {
      filename: "business_impact_confusion_matrix.py",
      code: `# Translate model performance into business value
import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix

# Fraud detection model evaluation
np.random.seed(42)
n_test = 10_000

# Simulate test set: 2% fraud rate
y_true = np.random.choice([0, 1], n_test, p=[0.98, 0.02])

# Model predictions (AUC ~0.85)
scores = np.where(
    y_true == 1,
    np.random.beta(8, 3, n_test),   # fraud: high scores
    np.random.beta(2, 8, n_test),   # legit: low scores
)

# Try multiple thresholds
thresholds = [0.3, 0.4, 0.5, 0.6, 0.7]

# Business parameters
avg_fraud_amount = 450    # dollars per fraudulent transaction
block_cost       = 25     # customer service cost per blocked legit transaction
fraud_liability  = 0.7    # fraction of fraud cost the company bears

print("Threshold Analysis — Fraud Detection Model")
print("=" * 80)
print(f"{'Threshold':>10} {'Precision':>10} {'Recall':>8} {'FP/day':>8} "
      f"{'Miss/day':>8} {'Net Value/day':>14}")
print("-" * 80)

daily_txns = 50_000
fraud_rate = 0.02

for threshold in thresholds:
    preds = (scores >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, preds).ravel()

    precision = tp / (tp + fp + 1e-10)
    recall    = tp / (tp + fn + 1e-10)

    # Scale to daily volume
    daily_fraud   = daily_txns * fraud_rate
    daily_legit   = daily_txns * (1 - fraud_rate)
    detection_rate = recall
    false_alarm_rate = fp / (fp + tn + 1e-10)

    blocked_fraud_per_day  = daily_fraud * detection_rate
    missed_fraud_per_day   = daily_fraud * (1 - detection_rate)
    blocked_legit_per_day  = daily_legit * false_alarm_rate

    value_blocked_fraud = blocked_fraud_per_day * avg_fraud_amount * fraud_liability
    cost_false_alarms   = blocked_legit_per_day * block_cost
    cost_missed_fraud   = missed_fraud_per_day  * avg_fraud_amount * fraud_liability

    net_daily_value = value_blocked_fraud - cost_false_alarms - cost_missed_fraud

    print(f"{threshold:>10.1f} {precision:>10.3f} {recall:>8.3f} "
          f"{blocked_legit_per_day:>8.0f} {missed_fraud_per_day:>8.1f} "
          f"\${net_daily_value:>13,.0f}")

print("\\nRecommendation: pick the threshold that maximizes net daily value")
print("for your business parameters — not the one with best F1.")`,
    },
    {
      filename: "calibration_check.py",
      code: `# Check and communicate model calibration to stakeholders
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.calibration import calibration_curve
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split

X, y = make_classification(n_samples=10_000, n_features=20,
                            n_informative=10, random_state=42)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)

# Two models: one well-calibrated, one overconfident
lr = LogisticRegression(max_iter=1000).fit(X_train, y_train)
gb = GradientBoostingClassifier(n_estimators=100, random_state=42).fit(X_train, y_train)

fig, axes = plt.subplots(1, 2, figsize=(12, 5))

for ax, model, name in [(axes[0], lr, "Logistic Regression (well-calibrated)"),
                          (axes[1], gb, "Gradient Boosting (often overconfident)")]:
    probs = model.predict_proba(X_test)[:, 1]
    frac_pos, mean_pred = calibration_curve(y_test, probs, n_bins=10)

    ax.plot([0, 1], [0, 1], "k--", label="Perfect calibration")
    ax.plot(mean_pred, frac_pos, "s-", label=name, markersize=6)
    ax.set_xlabel("Mean Predicted Probability")
    ax.set_ylabel("Fraction of Positives (Actual Rate)")
    ax.set_title(name)
    ax.legend(fontsize=8)
    ax.grid(alpha=0.3)

    # Calibration error summary
    ece = np.mean(np.abs(frac_pos - mean_pred))
    ax.text(0.05, 0.9, f"Expected Calibration Error: {ece:.3f}",
            transform=ax.transAxes, fontsize=9,
            bbox=dict(boxstyle="round", facecolor="wheat", alpha=0.5))

plt.tight_layout()
plt.savefig("/tmp/calibration_plot.png", dpi=150, bbox_inches="tight")
print("Calibration plot saved to /tmp/calibration_plot.png")
print()
print("Stakeholder interpretation guide:")
print("  - Points above the diagonal: model is underconfident (actual rate > predicted)")
print("  - Points below the diagonal: model is overconfident (actual rate < predicted)")
print("  - ECE < 0.05: well-calibrated, you can trust the probabilities")
print("  - ECE > 0.10: don't use raw probabilities for business decisions, use ranking only")`,
    },
  ],
  checklist: [
    "Express model metrics in business terms (dollars, customer friction, risk) not just statistical terms",
    "Build a confusion matrix in dollar values before any model launch conversation",
    "Set retraining thresholds with stakeholders at launch, not after performance degrades",
    "Bootstrap confidence intervals on all reported metrics — point estimates without uncertainty are misleading",
    "Document model limitations proactively — tell stakeholders where the model is unreliable before they find out",
    "Calibration determines whether you can trust model probabilities — check it and communicate it",
  ],
  gotchas: [
    {
      title: "AUC is an aggregate metric that hides subgroup failures",
      body: "A model with 0.87 AUC can perform terribly on your most important customer segment if that segment is small. Always break down metrics by business-relevant segments (customer tier, geography, product line) before declaring a model ready for production. Overall AUC being great while enterprise AUC is poor is a common and painful surprise.",
    },
    {
      title: "Presenting uncertainty makes you look more credible, not less",
      body: "Many DS present point estimates because uncertainty feels like weakness. The opposite is true: stakeholders who trust you have given them 80% CI bounds will use your estimates. Stakeholders who've been burned by overconfident point estimates will second-guess everything. Communicating uncertainty honestly is a credibility investment.",
    },
  ],
};

export default lesson;
