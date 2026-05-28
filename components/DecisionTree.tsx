"use client";
import { useState } from "react";

interface Question {
  id: string;
  text: string;
  yes: string;
  no: string;
}

interface Result {
  id: string;
  recommendation: string;
  reason: string;
  color: string;
}

const questions: Record<string, Question> = {
  q1: { id: "q1", text: "Does your task require up-to-date or proprietary knowledge not in the base model?", yes: "q2", no: "q3" },
  q2: { id: "q2", text: "Do you need citations / traceable sources in the output?", yes: "rag", no: "q4" },
  q3: { id: "q3", text: "Do you need consistent style, tone, or domain-specific reasoning the base model lacks?", yes: "q5", no: "prompting" },
  q4: { id: "q4", text: "Does the knowledge change frequently (days/weeks)?", yes: "rag", no: "q5" },
  q5: { id: "q5", text: "Will you run >100k inferences/month, OR is latency <200ms a hard requirement?", yes: "finetune", no: "q6" },
  q6: { id: "q6", text: "Do you have 500+ high-quality labeled examples for this specific task?", yes: "finetune", no: "prompting_few" },
};

const results: Record<string, Result> = {
  prompting: {
    id: "prompting", recommendation: "Prompting is enough",
    reason: "The base model has the knowledge and capability. Invest in prompt engineering, few-shot examples, and a solid eval suite before reaching for heavier tools.",
    color: "var(--green)",
  },
  prompting_few: {
    id: "prompting_few", recommendation: "Prompting with few-shot examples",
    reason: "You need behavior shaping but don't have enough data to fine-tune reliably. Focus on curating 10-20 high-quality few-shot examples and structure the prompt carefully.",
    color: "var(--green)",
  },
  rag: {
    id: "rag", recommendation: "RAG (Retrieval-Augmented Generation)",
    reason: "Your knowledge is external, changes, or needs to be traceable. Invest in chunking strategy, embedding model selection, and hybrid search before the LLM choice matters.",
    color: "var(--accent)",
  },
  finetune: {
    id: "finetune", recommendation: "Fine-tuning",
    reason: "High volume, strict latency, or strong style/domain requirements justify the maintenance cost. Curate your training data carefully — it matters more than model architecture.",
    color: "var(--purple)",
  },
};

export default function DecisionTree() {
  const [current, setCurrent] = useState<string>("q1");
  const [history, setHistory] = useState<string[]>([]);

  const answer = (next: string) => {
    setHistory((h) => [...h, current]);
    setCurrent(next);
  };

  const back = () => {
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrent(prev);
  };

  const reset = () => { setCurrent("q1"); setHistory([]); };

  const isResult = current in results;
  const result = isResult ? results[current] : null;
  const question = !isResult ? questions[current] : null;

  return (
    <div className="rounded-lg p-6 my-8" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-mono uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          Decision Tool — Prompting vs. RAG vs. Fine-tuning
        </span>
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          Step {history.length + 1}
        </span>
      </div>

      {question && (
        <div>
          <p className="text-base mb-6" style={{ color: "var(--text-primary)" }}>{question.text}</p>
          <div className="flex gap-3">
            <button onClick={() => answer(question.yes)}
              className="px-5 py-2.5 rounded text-sm font-medium transition-colors"
              style={{ background: "var(--accent-subtle)", color: "var(--accent)", border: "1px solid var(--accent)" }}>
              Yes
            </button>
            <button onClick={() => answer(question.no)}
              className="px-5 py-2.5 rounded text-sm font-medium transition-colors"
              style={{ background: "var(--bg)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
              No
            </button>
          </div>
        </div>
      )}

      {result && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg font-semibold" style={{ color: result.color }}>
              {result.recommendation}
            </span>
          </div>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{result.reason}</p>
          <button onClick={reset} className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
            ← Start over
          </button>
        </div>
      )}

      {history.length > 0 && !isResult && (
        <button onClick={back} className="mt-4 text-xs block" style={{ color: "var(--text-muted)" }}>
          ← Back
        </button>
      )}
    </div>
  );
}
