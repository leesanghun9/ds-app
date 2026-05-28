import type { Lesson } from "../module4/lessons";

export const lessons: Lesson[] = [
  {
    id: 1, slug: "when-not-to-use-ml",
    title: "When NOT to Use ML",
    subtitle: "The most underrated skill in data science — and why it's hard to practice in most orgs",
    duration: "25 min",
    tags: ["decision-making", "rules-vs-ml", "opportunity-cost"],
    opening: "A team spent 6 weeks building a gradient boosting model to predict which support tickets to escalate. After launch: 83% accuracy, F1 of 0.79. A junior engineer, skeptical, spent a day writing 15 if/else rules based on ticket keywords and SLA tier. Same accuracy. The rules ran instantly, needed no infrastructure, were debuggable by non-engineers, and could be updated in 20 minutes when business logic changed. The ML model required retraining, a serving endpoint, monitoring, and a data scientist to maintain it. The team shipped the rules. This is not a story about ML being bad — it's a story about matching the tool to the problem.",
  },
  {
    id: 2, slug: "stakeholder-management",
    title: "Stakeholder Management for DS",
    subtitle: "Translating model uncertainty into decisions stakeholders can actually make",
    duration: "30 min",
    tags: ["communication", "uncertainty", "business-impact"],
    opening: "A DS presents a model with 0.87 AUC. The VP of Product says 'great, ship it.' Six months later: 'why does the model keep getting it wrong on our enterprise customers?' The DS explains that AUC is an aggregate metric and the model is calibrated for the overall distribution. The VP hears: 'you built a model that doesn't work for our most important customers.' Both statements are true. The DS never asked: who are the high-stakes subgroups? What does a false positive cost vs. a false negative? Those questions determine whether a 0.87 AUC model is excellent or unshippable.",
  },
  {
    id: 3, slug: "experiment-design",
    title: "Experiment Design for Messy Data",
    subtitle: "Running valid experiments when you can't randomize cleanly",
    duration: "35 min",
    tags: ["experimentation", "quasi-experiments", "interference", "switchback"],
    opening: "A marketplace team wants to test a new pricing algorithm. They can't randomize at the user level — price changes on the same item affect all users simultaneously. They can't use geographic segments — they only operate in two cities. Their 'standard A/B test' would measure interference effects, not the algorithm's true impact. This is the norm in marketplace, supply-chain, and platform businesses. The answer isn't to give up on experiments — it's to use switchback tests, synthetic controls, or difference-in-differences properly.",
  },
  {
    id: 4, slug: "ml-technical-debt",
    title: "Technical Debt in ML Systems",
    subtitle: "Why ML debt compounds faster than software debt — and how to argue for paying it down",
    duration: "30 min",
    tags: ["technical-debt", "mlops", "maintenance", "legacy"],
    opening: "A team's 'temporary' feature engineering script from 2021 is now in the critical path for 4 production models. It has no tests, uses a pandas version three major releases old, and the original author left the company. Every time someone touches it, something breaks somewhere else. They've estimated it would take 2 weeks to rewrite properly. They've spent more than 2 weeks on incidents caused by it. The math is obvious. The politics of convincing leadership to pause feature work for infrastructure is not.",
  },
  {
    id: 5, slug: "ds-career-leverage",
    title: "Making High-Impact Contributions",
    subtitle: "How experienced DS practitioners create outsized value — and what gets in the way",
    duration: "25 min",
    tags: ["impact", "prioritization", "strategy", "career"],
    opening: "Two data scientists, same technical skill level. One spends their time answering ad-hoc data requests and maintaining existing models. The other spends half their time on that, and half identifying which business problems are actually worth modeling. After two years, one has a list of shipped models; the other has shipped fewer models but measurably moved business outcomes. The difference isn't technical skill — it's how they chose what to work on.",
  },
];
