import type { Lesson } from "../module4/lessons";

export const lessons: Lesson[] = [
  {
    id: 1, slug: "ab-testing-gotchas",
    title: "A/B Testing Gotchas",
    subtitle: "Novelty effects, peeking, network effects — the mistakes that invalidate your results",
    duration: "35 min",
    tags: ["a/b-testing", "statistics", "peeking", "sequential-testing"],
    opening: "A growth team called their test early at day 3 after seeing p=0.03. They'd hit 'statistical significance' and didn't want to wait. They shipped the variant. Two weeks later, the effect was gone — the initial spike was a novelty effect from users engaging with something new. The team spent the next quarter trying to explain to leadership why their 'statistically significant' result didn't hold. This exact pattern plays out at most companies running A/B tests without a stopping rule.",
  },
  {
    id: 2, slug: "causal-inference",
    title: "Causal Inference vs. Correlation",
    subtitle: "When correlation gets you fired and causation actually matters",
    duration: "40 min",
    tags: ["causality", "confounding", "diff-in-diff", "observational"],
    opening: "A DS at a SaaS company proves that users who receive marketing emails have 2.3x higher revenue than users who don't. Marketing triples email frequency. Revenue doesn't move. The analyst had measured correlation: power users both opened emails AND bought more — the email didn't cause the purchase. Observational data is everywhere in DS. Knowing when you're looking at a confounder instead of a causal effect is the difference between recommendations that work and recommendations that look good in a slide.",
  },
  {
    id: 3, slug: "bayesian-ab-testing",
    title: "Bayesian A/B Testing",
    subtitle: "Interpretable results, optional stopping, and not needing to choose a sample size upfront",
    duration: "35 min",
    tags: ["bayesian", "a/b-testing", "pymc", "credible-intervals"],
    opening: "Frequentist A/B tests answer a question nobody actually cares about: 'If there were truly no difference, what's the probability of seeing data this extreme?' What stakeholders actually want to know: 'What's the probability that variant B is better?' and 'By how much?' Bayesian testing answers both directly — and lets you check the test at any point without inflating error rates.",
  },
  {
    id: 4, slug: "simpsons-paradox",
    title: "Simpson's Paradox and Confounding",
    subtitle: "When aggregated data lies — and how to spot it before it causes a bad decision",
    duration: "25 min",
    tags: ["confounding", "aggregation", "stratification"],
    opening: "A hospital's new treatment showed worse outcomes than the old one across the full patient population. Hospital leadership was about to cancel the rollout. A data scientist stratified by disease severity: among mild cases, the new treatment was better. Among severe cases, it was also better. The aggregate looked worse because the new treatment was disproportionately given to severe cases who would have done worse regardless. Simpson's paradox had nearly killed a better treatment.",
  },
  {
    id: 5, slug: "multiple-testing",
    title: "Multiple Testing and p-Hacking",
    subtitle: "Why your dashboard full of significant results is probably mostly noise",
    duration: "25 min",
    tags: ["multiple-testing", "fdr", "bonferroni", "p-hacking"],
    opening: "A team runs 50 A/B tests per quarter and reports the ones with p<0.05. At α=0.05, you'd expect 2-3 false positives from random chance alone even if none of the tests had a real effect. Add in the tests that get extended when they're 'close to significance,' the metrics that get swapped when the primary one doesn't move, and the segments that get analyzed post-hoc — and the actual false positive rate is far higher than 5%.",
  },
];
