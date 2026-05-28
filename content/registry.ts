import type { Lesson } from "./module4/lessons";

export interface ModuleMeta {
  id: number;
  slug: string;
  title: string;
  description: string;
  tags: string[];
  available: boolean;
}

export const modules: ModuleMeta[] = [
  {
    id: 1, slug: "1",
    title: "Production ML Systems",
    description: "Feature stores, training/serving skew, shadow deployment, model versioning. The operational layer that makes or breaks production ML.",
    tags: ["feature-stores", "serving-skew", "shadow-deployment", "versioning"],
    available: true,
  },
  {
    id: 2, slug: "2",
    title: "Stats That Actually Trips People Up",
    description: "A/B testing gotchas, causal inference, Bayesian methods, Simpson's paradox. The statistics that experienced practitioners still get wrong.",
    tags: ["causal-inference", "a/b-testing", "bayesian", "confounding"],
    available: true,
  },
  {
    id: 3, slug: "3",
    title: "Scaling & Performance",
    description: "Pandas → Polars/DuckDB, distributed training pitfalls, efficient serving with quantization. Make your pipelines run 10x faster.",
    tags: ["polars", "distributed-training", "quantization", "onnx"],
    available: true,
  },
  {
    id: 4, slug: "4",
    title: "LLMs for DS Practitioners",
    description: "Fine-tuning vs. RAG vs. prompting decisions. Structured evals. LLMs as pipeline components. 7 lessons, runnable code, real datasets.",
    tags: ["rag", "fine-tuning", "evals", "prompt-engineering", "pipeline"],
    available: true,
  },
  {
    id: 5, slug: "5",
    title: "DS in Organizations",
    description: "When NOT to use ML. Stakeholder management. Experiment design for messy data. Technical debt. The skills that determine whether DS delivers value.",
    tags: ["stakeholder-mgmt", "ml-debt", "when-not-to-ml", "experiments"],
    available: true,
  },
];

export async function getModuleLessons(moduleId: string): Promise<Lesson[]> {
  switch (moduleId) {
    case "1": return (await import("./module1/lessons")).lessons;
    case "2": return (await import("./module2/lessons")).lessons;
    case "3": return (await import("./module3/lessons")).lessons;
    case "4": return (await import("./module4/lessons")).lessons;
    case "5": return (await import("./module5/lessons")).lessons;
    default:  return [];
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getLessonData(moduleId: string, slug: string): Promise<any> {
  try {
    switch (moduleId) {
      case "1": {
        if (slug === "training-serving-skew") return (await import("./module1/training-serving-skew")).default;
        if (slug === "feature-stores")        return (await import("./module1/feature-stores")).default;
        return null;
      }
      case "2": {
        if (slug === "ab-testing-gotchas") return (await import("./module2/ab-testing-gotchas")).default;
        if (slug === "causal-inference")   return (await import("./module2/causal-inference")).default;
        return null;
      }
      case "3": {
        if (slug === "pandas-to-polars") return (await import("./module3/pandas-to-polars")).default;
        if (slug === "model-serving")    return (await import("./module3/model-serving")).default;
        return null;
      }
      case "4": {
        if (slug === "mental-model")       return (await import("./module4/lesson1")).lesson1;
        if (slug === "decision-framework") return (await import("./module4/lesson2")).lesson2;
        return null;
      }
      case "5": {
        if (slug === "when-not-to-use-ml")      return (await import("./module5/when-not-to-use-ml")).default;
        if (slug === "stakeholder-management")  return (await import("./module5/stakeholder-management")).default;
        return null;
      }
      default: return null;
    }
  } catch {
    return null;
  }
}
