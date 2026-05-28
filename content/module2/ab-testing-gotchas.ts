const lesson = {
  sections: [
    {
      heading: "The peeking problem",
      body: `Standard A/B testing uses a fixed-horizon design: you decide your sample size in advance (based on minimum detectable effect and desired power), run the experiment until you hit it, then look at the results once. This is the only setting in which the p-value has the interpretation you think it does.

What almost everyone does instead: check the results daily. Stop when p < 0.05. Call it significant.

This is the peeking problem. When you check repeatedly, each check is a chance to see a significant result by random chance. With daily checks over a 30-day test, the effective false positive rate isn't 5% — it can exceed 25-30%.

The math: if you check after every observation and stop when p < 0.05, you'll declare significance on approximately 22% of null-effect experiments. Your "5%" threshold has become a "22%" threshold without any changes to the formula.

The fix isn't "check less often." The fix is to use a statistical method designed for sequential checking — one that controls error rates regardless of when you look.`,
    },
    {
      heading: "Sequential testing: how to check early without inflating errors",
      body: `Sequential testing methods allow you to look at results as they accumulate without inflating the false positive rate. Two practical approaches:

**Alpha spending (O'Brien-Fleming)**: Allocates your error budget across multiple looks. Early looks require a very low p-value (e.g., p < 0.001) to stop; the threshold relaxes as you approach the planned end. Implemented in most clinical trial software and increasingly in industry A/B tools.

**Always-Valid Inference (mSPRT)**: A mixture sequential probability ratio test that produces p-values you can interpret correctly at any stopping time. Implemented in Optimizely, Statsig, and available in Python via the **anytime** package. The practical tradeoff: you need ~1.5-2x the sample size of a fixed-horizon test to achieve the same power.

Both methods require you to pre-specify:
1. Your minimum detectable effect (MDE) — the smallest business-meaningful difference
2. Your maximum sample size — the test ends if significance isn't reached by then

Pre-registration is the key discipline: decide these values before the experiment, not after you see the data.`,
    },
    {
      heading: "Novelty effects",
      body: `A novelty effect occurs when users engage with a new variant simply because it's different from what they're used to. The initial lift is real in the data but not durable — it disappears as users habituate to the change.

Typical signature: strong initial effect that decays to near-zero over 1-3 weeks.

**How to detect it**: Segment your experiment results by how long each user has been exposed to the variant. If new users (day 1-3 of exposure) show much larger effects than users who've been in the variant for 10+ days, you're looking at a novelty effect.

**The holdback pattern**: Keep a small holdback group (5-10%) in the control indefinitely. After shipping, compare holdback vs. full treatment after 30/60/90 days. This measures the durable effect after novelty fades.

**The honest answer**: many "significant" A/B test wins in consumer products are novelty effects that decay. The companies with the most disciplined A/B testing programs (Netflix, Booking.com) routinely see shipped variants fail holdback checks. This is not a failure of the experiment — it's the experiment doing its job.`,
    },
    {
      heading: "Network effects and SUTVA violations",
      body: `Standard A/B testing assumes SUTVA: Stable Unit Treatment Value Assumption. Each user's outcome depends only on their own treatment assignment, not on what treatment their neighbors/connections received.

SUTVA is violated in:
- **Marketplaces**: A discount shown to buyers in the treatment group affects supply-side behavior too
- **Social platforms**: Users see each other's content; variant users' behavior changes what control users see
- **Two-sided platforms**: Pricing or ranking changes in treatment affect inventory available to all users

When SUTVA is violated, your experiment estimates are biased. The control group is contaminated by spillover effects.

Solutions by context:
- **Cluster randomization**: Randomize at the city, market, or friend-group level instead of the user level
- **Switchback designs**: Alternate treatment/control by time period rather than user (common in marketplaces)
- **Ego-network randomization**: Ensure a user and all their connections are in the same treatment arm

These designs require larger sample sizes and more careful analysis but produce unbiased estimates in the presence of network effects.`,
    },
  ],
  codeExamples: [
    {
      filename: "peeking_simulation.py",
      code: `# Demonstrate that peeking inflates false positive rates
import numpy as np
from scipy import stats

def simulate_peeking_fpr(
    n_simulations: int = 10_000,
    max_n_per_group: int = 1000,
    check_every: int = 50,
    alpha: float = 0.05,
    true_effect: float = 0.0,  # 0 = null hypothesis true
) -> float:
    """Returns the false positive rate when peeking at results every check_every samples."""
    false_positives = 0

    for _ in range(n_simulations):
        control_obs = []
        treatment_obs = []
        declared_significant = False

        for i in range(1, max_n_per_group + 1):
            control_obs.append(np.random.normal(0, 1))
            treatment_obs.append(np.random.normal(true_effect, 1))

            if i % check_every == 0:
                _, pval = stats.ttest_ind(control_obs, treatment_obs)
                if pval < alpha:
                    declared_significant = True
                    break

        if declared_significant:
            false_positives += 1

    return false_positives / n_simulations

print("Peeking frequency vs. effective false positive rate (true effect = 0)")
print(f"{'Check every N':>15} {'Effective FPR':>15}")
print("-" * 35)

scenarios = [
    ("Never (fixed)",  1000, 1000),
    ("Every 500",      1000, 500),
    ("Every 200",      1000, 200),
    ("Every 100",      1000, 100),
    ("Every 50",       1000, 50),
    ("Every 10",       1000, 10),
]

for label, max_n, check_every in scenarios:
    fpr = simulate_peeking_fpr(n_simulations=5000, max_n_per_group=max_n, check_every=check_every)
    flag = " ← INFLATED" if fpr > 0.07 else ""
    print(f"{label:>15}        {fpr:.3f}{flag}")`,
    },
    {
      filename: "power_analysis.py",
      code: `# Proper experiment design: compute sample size before starting
import numpy as np
from scipy import stats

def required_sample_size(
    baseline_rate: float,
    minimum_detectable_effect: float,
    alpha: float = 0.05,
    power: float = 0.80,
    two_tailed: bool = True,
) -> int:
    """
    Compute required n per group for a proportions test.
    MDE is relative: 0.05 means 5% relative lift on baseline_rate.
    """
    p1 = baseline_rate
    p2 = baseline_rate * (1 + minimum_detectable_effect)

    z_alpha = stats.norm.ppf(1 - alpha / (2 if two_tailed else 1))
    z_beta  = stats.norm.ppf(power)

    pooled = (p1 + p2) / 2
    n = ((z_alpha * np.sqrt(2 * pooled * (1 - pooled)) +
          z_beta  * np.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) /
         (p2 - p1)) ** 2

    return int(np.ceil(n))

def experiment_planner(
    daily_users: int,
    baseline_rate: float,
    mde: float,
    alpha: float = 0.05,
    power: float = 0.80,
) -> dict:
    n = required_sample_size(baseline_rate, mde, alpha, power)
    days_needed = np.ceil(2 * n / daily_users)  # both groups
    return {
        "n_per_group": n,
        "total_users":  2 * n,
        "days_at_current_traffic": int(days_needed),
        "baseline_rate": baseline_rate,
        "detectable_absolute_lift": round(baseline_rate * mde, 4),
        "detectable_relative_lift": f"{mde:.0%}",
    }

# --- Common scenarios ---
print("Experiment planning tool")
print("=" * 60)

scenarios = [
    ("Homepage CTA (baseline 8%, detect 10% relative lift)",  10_000, 0.08, 0.10),
    ("Checkout flow (baseline 3%, detect 15% relative lift)", 5_000,  0.03, 0.15),
    ("Email open rate (baseline 22%, detect 5% lift)",        50_000, 0.22, 0.05),
    ("Aggressive: detect 2% relative lift",                   10_000, 0.08, 0.02),
]

for label, daily_users, baseline, mde in scenarios:
    plan = experiment_planner(daily_users, baseline, mde)
    print(f"\\n{label}")
    print(f"  Sample per group:  {plan['n_per_group']:,}")
    print(f"  Test duration:     {plan['days_at_current_traffic']} days")
    print(f"  Absolute lift:     {plan['detectable_absolute_lift']:.4f} ({plan['detectable_relative_lift']} relative)")`,
    },
  ],
  checklist: [
    "Set sample size and MDE before starting any experiment — never decide these after seeing the data",
    "Use sequential testing (mSPRT or alpha spending) if you need to peek — never plain t-test with peeking",
    "Segment results by exposure duration to detect novelty effects before declaring a win",
    "Check for SUTVA violations in your experiment design — does one user's treatment affect others?",
    "Use cluster randomization for marketplace and social platform experiments",
    "The holdback pattern (keep 5% in control post-ship) is the only reliable way to measure durable effects",
  ],
  gotchas: [
    {
      title: "Sample ratio mismatch (SRM) indicates a broken experiment",
      body: "If you assign 50/50 but observe 48/52 or worse, your randomization is broken. Causes: bot traffic, caching bugs, session vs. user-level assignment mismatches. An experiment with SRM has invalid results regardless of what the metrics show. Check for SRM before interpreting any result.",
    },
    {
      title: "Two-sided vs. one-sided tests",
      body: "One-sided tests (only testing for improvement) have lower p-value thresholds for the same data, which feels like 'more power.' But they're wrong to use when the variant could also make things worse — which is almost always true. Use two-sided tests unless you have a principled pre-registered reason not to.",
    },
  ],
};

export default lesson;
