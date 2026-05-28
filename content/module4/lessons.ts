export interface Lesson {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  duration: string;
  tags: string[];
  opening: string;
}

export const lessons: Lesson[] = [
  {
    id: 1,
    slug: "mental-model",
    title: "What You Actually Need to Know About LLMs",
    subtitle: "The mental model that changes how you use them — skipping the transformer math",
    duration: "25 min",
    tags: ["foundations", "tokenization", "context-window"],
    opening: "A team at a mid-size fintech spent three weeks fine-tuning GPT-3.5 to summarize support tickets. The model kept hallucinating ticket IDs that didn't exist. They assumed it was a fine-tuning data problem. It wasn't. They were stuffing 15 tickets into a single prompt and the model was confusing entities across the context window. Understanding *why* this happens — not just that it does — would have saved them the entire detour.",
  },
  {
    id: 2,
    slug: "decision-framework",
    title: "Prompting vs. RAG vs. Fine-tuning",
    subtitle: "A decision framework built on real tradeoffs, not hype",
    duration: "30 min",
    tags: ["rag", "fine-tuning", "architecture"],
    opening: "Ask ten ML engineers when to fine-tune and you'll get ten different answers, mostly vibes. The real answer depends on four constraints: how often your knowledge changes, what your latency SLA is, your inference volume, and whether you need traceable citations. Miss any one of them and you'll build the wrong system.",
  },
  {
    id: 3,
    slug: "prompt-engineering",
    title: "Prompt Engineering That Actually Scales",
    subtitle: "Treating prompts as software artifacts, not magic incantations",
    duration: "35 min",
    tags: ["prompting", "chain-of-thought", "structured-output"],
    opening: "The worst-maintained codebase you've ever worked in probably had good intentions. Prompt 'engineering' at most companies looks the same: a string buried in application code, no versioning, no tests, changed by whoever last touched the feature. When it breaks in production, nobody knows why.",
  },
  {
    id: 4,
    slug: "rag-in-practice",
    title: "RAG in Practice (Not the Tutorial Version)",
    subtitle: "The failure modes that only show up with real data",
    duration: "40 min",
    tags: ["rag", "embeddings", "chunking", "retrieval"],
    opening: "Every RAG tutorial uses a clean PDF, a perfect vector store, and a question the document answers directly. Your production data will be a 200-page spec with inconsistent formatting, tables embedded as images, and users asking questions that require synthesizing three different sections. The tutorial version will fail on all of this.",
  },
  {
    id: 5,
    slug: "evals",
    title: "Structured Evals (Not Vibes)",
    subtitle: "Building an eval suite you can actually trust",
    duration: "40 min",
    tags: ["evals", "llm-as-judge", "regression-testing"],
    opening: "\"It feels better\" is not an eval. Neither is manually checking 20 outputs before a deploy. Yet that's the eval story at most companies using LLMs in production. The result: regressions slip through, prompt changes feel risky, and every model upgrade is a leap of faith.",
  },
  {
    id: 6,
    slug: "pipeline-components",
    title: "LLMs as Pipeline Components",
    subtitle: "Using LLMs inside data systems, not just as chatbot endpoints",
    duration: "35 min",
    tags: ["data-engineering", "feature-extraction", "labeling"],
    opening: "The most underused pattern in data science: dropping an LLM into the middle of a data pipeline. Not as a product feature. As a processing step — replacing a regex, a rules engine, or a human labeler. The economics are surprisingly good when you size it right.",
  },
  {
    id: 7,
    slug: "fine-tuning",
    title: "Fine-tuning in Practice",
    subtitle: "Why fine-tuning is mostly a data problem, not a model problem",
    duration: "45 min",
    tags: ["fine-tuning", "qlora", "data-preparation"],
    opening: "The most common fine-tuning mistake: scraping 50k examples from the internet and training on them. More data feels safer. It isn't. Fine-tuning amplifies what's in your data — noise, inconsistencies, bad examples, and all. 800 carefully curated examples will beat 50k scraped ones almost every time.",
  },
];
