export const lesson1 = {
  sections: [
    {
      heading: "Tokenization: The thing that bites you in production",
      body: `
LLMs don't see text. They see tokens — chunks of characters that the model learned during pretraining.
A token is roughly 0.75 words in English, but that ratio breaks down fast with code, numbers, non-English text,
and edge-case formatting.

Why it matters practically:

**Counting tokens is not counting words.** A 10,000-word document might be 14,000 tokens.
Your "128k context window" model fits less than you think when you add system prompts, few-shot examples,
and the output buffer.

**Numbers are expensive.** The number "123456789" is one token. In a different format — "1,234,56,789" —
it can be five. Financial data, IDs, and timestamps can inflate your token count significantly.

**Code tokenization is inconsistent.** Python tokenizes differently from JavaScript.
Variable names with underscores can split across token boundaries in ways that hurt model reasoning on code.

**The practical check:** always call your tokenizer before estimating costs or context window fit,
especially on non-prose data.
      `,
    },
    {
      heading: "Why LLMs hallucinate — and when it actually matters",
      body: `
LLMs are next-token predictors trained on human text. They don't retrieve facts — they generate plausible
continuations. Hallucination isn't a bug; it's the model doing exactly what it was trained to do,
applied to a context where you needed retrieval instead.

The useful mental model: **an LLM is an extremely well-read person with no internet access and imperfect memory**.
They can reason brilliantly about patterns they've seen, but they'll confidently fill in gaps they shouldn't.

When hallucination matters critically:
- Factual claims (dates, statistics, citations, names)
- Code that references specific APIs or library versions
- Anything the model can't verify against its training data

When hallucination matters less than you think:
- Style and tone generation
- Reasoning over content you provide in the prompt
- Classification and extraction tasks (where you provide the source)

The fix isn't a better model — it's architecture. If you need factual reliability,
you need to provide the facts in the prompt (RAG) or constrain the output format to reduce hallucination surface.
      `,
    },
    {
      heading: "Temperature and sampling: what the parameters actually control",
      body: `
Temperature doesn't control "creativity." It controls how concentrated the probability distribution is
over the next token.

**Temperature = 0**: Greedy decoding. Always picks the highest-probability next token.
Deterministic, but produces repetitive, low-entropy text. Good for: structured extraction, code.

**Temperature = 1**: Samples from the learned distribution as-is.
Good for: general use, most chat applications.

**Temperature > 1**: Flattens the distribution — boosts low-probability tokens.
Often introduces incoherence faster than creativity. Rarely worth going above 1.2.

**top_p (nucleus sampling)**: Limits sampling to the smallest set of tokens whose cumulative
probability exceeds p. Temperature = 1, top_p = 0.95 is the most common production default.

**The practical guidance**: For extraction and structured tasks, use temperature 0.
For everything else, leave temperature at 1 and top_p at 0.9–0.95.
Don't tune these parameters until you have an eval suite — you can't tell if you've improved without one.
      `,
    },
    {
      heading: "Context window: not a free lunch",
      body: `
Modern LLMs advertise large context windows (128k, 200k, 1M tokens).
The implication is that you can dump everything in and the model will figure it out.
This is wrong in three ways.

**Lost-in-the-middle problem**: Research shows LLMs perform significantly worse on content
buried in the middle of a long context. Performance is highest for content near the beginning
and end of the context. If your key information is on page 40 of a 100-page document shoved into a prompt,
expect degraded retrieval.

**Cost scales linearly (or worse)**: Most APIs charge per token in + out.
A 100k-token context is 100x more expensive than a 1k-token context per call.
If you're running this at scale, naive "stuff everything in" is unaffordable.

**Latency scales too**: Time-to-first-token and total generation time both increase with context length.
A 128k context prompt will have meaningfully higher latency than a 2k context prompt.

The conclusion: long context windows are a capability, not a strategy.
Use them for tasks where you genuinely need long context.
For everything else, retrieval and summarization are cheaper and often more accurate.
      `,
    },
  ],
  codeExamples: [
    {
      filename: "tokenization_exploration.py",
      code: `import tiktoken

enc = tiktoken.encoding_for_model("gpt-4o")

# Compare token counts across formats
samples = {
    "plain_number":     "1234567890",
    "formatted_number": "1,234,567,890",
    "date_iso":         "2024-01-15",
    "date_verbose":     "January 15th, 2024",
    "python_var":       "customer_lifetime_value",
    "camel_var":        "customerLifetimeValue",
}

print(f"{'Sample':<25} {'Tokens':>6}  {'Token strings'}")
print("-" * 70)
for label, text in samples.items():
    tokens = enc.encode(text)
    token_strs = [repr(enc.decode([t])) for t in tokens]
    print(f"{label:<25} {len(tokens):>6}  {', '.join(token_strs)}")

# Practical: estimate cost before a batch job
def estimate_cost(texts: list[str], cost_per_1k: float = 0.005) -> dict:
    total_tokens = sum(len(enc.encode(t)) for t in texts)
    return {
        "total_tokens": total_tokens,
        "estimated_cost_usd": round(total_tokens / 1000 * cost_per_1k, 4),
    }

texts = ["Sample document " * 50] * 1000  # 1000 docs, ~50 words each
print("\\nBatch estimate:", estimate_cost(texts))`,
    },
    {
      filename: "context_window_test.py",
      code: `# Demonstrate lost-in-the-middle degradation
# Based on: Liu et al., "Lost in the Middle" (2023)
from openai import OpenAI
import random

client = OpenAI()

def make_qa_prompt(documents: list[str], question: str, answer_doc_position: int) -> str:
    docs_text = "\\n\\n".join(
        f"Document [{i+1}]: {doc}" for i, doc in enumerate(documents)
    )
    return f"""You are given {len(documents)} documents. Answer the question using only information from the documents.

{docs_text}

Question: {question}
Answer:"""

# Create a retrieval task with the answer buried at different positions
N_DOCS = 20
answer_phrase = "The quarterly revenue was $4.2 billion"
filler_doc = "This document contains general company information about operations and strategy."
answer_doc = f"Financial Report Q3 2024: {answer_phrase}, representing 18% growth YoY."

positions_to_test = [0, 5, 10, 15, 19]  # beginning, various midpoints, end

for pos in positions_to_test:
    docs = [filler_doc] * N_DOCS
    docs[pos] = answer_doc

    prompt = make_qa_prompt(docs, "What was the quarterly revenue?", pos)
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0,
        max_tokens=50,
    )
    answer = response.choices[0].message.content.strip()
    correct = "4.2 billion" in answer.lower()
    print(f"Position {pos+1:>2}/{N_DOCS}: {'✓' if correct else '✗'}  {answer[:80]}")`,
    },
  ],
  checklist: [
    "Always call the tokenizer when estimating costs — don't rely on word count heuristics",
    "Hallucination is an architecture problem, not a model quality problem — fix it with RAG or constrained outputs",
    "Use temperature=0 for structured/extraction tasks; default (1.0) for everything else",
    "Long context windows have a 'lost in the middle' problem — critical content should be at the start or end",
    "Build a cost estimation step before any batch job that calls an LLM API",
  ],
  gotchas: [
    {
      title: "The 'more context = better' trap",
      body: "Stuffing more documents into the context window to improve accuracy often makes it worse, not better. LLMs degrade on middle-of-context content. Retrieval and reranking to find the 3 most relevant chunks typically outperforms shoving 30 chunks in.",
    },
    {
      title: "Temperature 0 isn't actually deterministic across versions",
      body: "OpenAI and Anthropic both warn that even temperature=0 can return different results across model versions, batching behavior changes, and infrastructure updates. For reproducible experiments, log your outputs — don't assume re-running will match.",
    },
  ],
};
