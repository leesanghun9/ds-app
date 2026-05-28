import type { Lesson } from "../module4/lessons";

export const lessons: Lesson[] = [
  {
    id: 1, slug: "training-serving-skew",
    title: "Training/Serving Skew",
    subtitle: "The silent killer of production ML — and how to detect it before users do",
    duration: "35 min",
    tags: ["feature-engineering", "monitoring", "data-quality"],
    opening: "A recommendation model at a fintech hit 0.91 AUC in offline evaluation. In production, click-through rates barely moved. Three weeks of debugging later: the training pipeline computed a 'days since last transaction' feature using the label date as reference. The serving pipeline used wall-clock time. The model had learned to exploit a feature that didn't exist at inference time. By the time someone figured it out, the team had already blamed the model architecture and retrained twice.",
  },
  {
    id: 2, slug: "feature-stores",
    title: "Feature Stores",
    subtitle: "Why every team eventually rebuilds the same feature pipeline — and what to do about it",
    duration: "30 min",
    tags: ["feature-store", "feast", "data-infrastructure"],
    opening: "A team of six data scientists had three separate implementations of 'customer churn score': one in the training pipeline, one in the real-time serving API, and one in the weekly reporting job. They diverged gradually as each was maintained by different people. The churn model trained on one definition, scored customers using another, and the business reviewed a third. When the model was blamed for a bad quarter, no one could agree on what it had actually predicted.",
  },
  {
    id: 3, slug: "shadow-deployment",
    title: "Shadow Deployment and Canary Rollouts",
    subtitle: "Ship model updates without betting the business on them",
    duration: "25 min",
    tags: ["deployment", "canary", "a/b-testing"],
    opening: "A fraud detection team was confident in their new model — 15% better precision in offline eval, clean backtests. They swapped it into production on a Tuesday morning. By Thursday, dispute rates had spiked 30%. The new model had better average precision but much worse recall on a specific card type that represented 40% of their high-value customers. Shadow deployment would have caught this in hours, not days.",
  },
  {
    id: 4, slug: "model-versioning",
    title: "Model Versioning and Rollback",
    subtitle: "Treating model artifacts with the same discipline as code",
    duration: "25 min",
    tags: ["mlops", "versioning", "model-registry"],
    opening: "The on-call engineer gets paged at 2am: the pricing model is returning nonsense. She needs to roll back. The model file is in S3 with the key 'model_final_v3_ACTUALLY_FINAL.pkl'. There's no record of when it was deployed, what data it was trained on, or what the previous version was. This is not a story about bad engineers — it's a story about what happens when models are treated as files instead of versioned artifacts.",
  },
  {
    id: 5, slug: "online-offline-consistency",
    title: "Online vs. Offline Feature Consistency",
    subtitle: "Point-in-time correctness and why it's harder than it looks",
    duration: "30 min",
    tags: ["point-in-time", "data-leakage", "backtesting"],
    opening: "A credit risk model backtested beautifully — 8% lower default rate on held-out data. After six months in production: no improvement. The backtest used account balance as a feature, pulled at evaluation time. In production, balances were fetched at decision time, but the backtest data included balance snapshots taken after the decision point. The model had learned to use future information it would never have in production.",
  },
];
