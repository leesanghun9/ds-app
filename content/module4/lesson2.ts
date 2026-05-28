export const lesson2 = {
  sections: [
    {
      heading: "The decision most teams get wrong",
      body: `
Most teams reach for fine-tuning because it feels like "proper ML." They've done supervised learning before —
collecting labels, training a model, measuring accuracy. Fine-tuning fits that mental model.

The problem: fine-tuning is the highest-cost option in terms of data curation, training infrastructure,
serving complexity, and ongoing maintenance. It's often the *last* tool you should reach for, not the first.

The actual decision order: **Prompting → few-shot prompting → RAG → fine-tuning**.
Move right only when the option to the left demonstrably fails on a good eval suite.

This isn't a rule about LLMs being powerful enough. It's about engineering economics:
the further right you go, the more things can go wrong, the more you need to maintain,
and the harder it is to update when requirements change.
      `,
    },
    {
      heading: "When prompting is enough (most of the time)",
      body: `
Prompting works when:
- The task is within the model's training distribution (reasoning, writing, classification, summarization)
- You can describe the task precisely in a system prompt
- You don't need knowledge the model doesn't have
- Volume is low enough that API cost isn't prohibitive

Common mistake: teams abandon prompting after trying once with a poorly written prompt.
A well-engineered prompt with a clear instruction structure, a few well-chosen examples,
and explicit output format requirements will outperform naive prompting on most tasks by a significant margin.

Before deciding prompting isn't enough, verify that you've:
- Stated the task precisely (no ambiguity)
- Specified the output format explicitly
- Added 3-5 high-quality few-shot examples
- Tested on 50+ diverse examples with an eval metric
      `,
    },
    {
      heading: "When RAG wins over fine-tuning",
      body: `
RAG (Retrieval-Augmented Generation) beats fine-tuning when:

**The knowledge changes.** Fine-tuned models have static knowledge. A fine-tuned model trained on
your Q3 docs doesn't know about Q4. RAG can index new documents in minutes.

**You need traceable citations.** Fine-tuned models absorb knowledge into weights — you can't trace
which training example produced which output. RAG retrieves explicit source chunks you can show users.

**Your dataset is small.** Fine-tuning on <500 examples is unreliable.
RAG has no minimum dataset size — even a 10-document index is useful.

**The underrated case for RAG:** it fails more visibly. When RAG fails, you can inspect the retrieval step —
see what chunks were retrieved, why they were or weren't relevant. Fine-tuning failures are often silent:
the model confidently answers incorrectly and you have no retrieval trace to debug.
      `,
    },
    {
      heading: "When fine-tuning actually wins",
      body: `
Fine-tuning genuinely wins in these situations:

**High volume + cost sensitivity.** At 10M+ inferences/month, fine-tuning a smaller model
(Mistral 7B, Llama 3 8B) to match GPT-4o quality on your specific task is often 10-50x cheaper per inference.
The economics flip at scale.

**Strict latency requirements.** A fine-tuned 7B model running on your own GPU can be 5-10x faster
than an API call to a 70B+ model. If you have a <200ms SLA, fine-tuning may be your only option.

**Style and tone at scale.** RAG doesn't change how a model writes — it only changes what it knows.
If you need consistent brand voice, domain-specific terminology usage, or a particular response format
baked into every output, fine-tuning is the right lever.

**Domain-specific reasoning.** For specialized domains (medical, legal, financial),
fine-tuning on in-domain data can improve not just knowledge but *how the model reasons*.
This is different from factual knowledge and RAG doesn't help with it.

The hidden cost caveat: none of this is free. Fine-tuning requires curated training data,
retraining when the base model updates, monitoring for drift, and versioning infrastructure.
Budget for maintenance, not just the initial training run.
      `,
    },
  ],
  codeExamples: [
    {
      filename: "prompting_baseline.py",
      code: `# Before deciding you need RAG or fine-tuning, build a proper prompting baseline
# This is the step most teams skip
from openai import OpenAI
from dataclasses import dataclass
import json

client = OpenAI()

@dataclass
class ClassificationResult:
    label: str
    confidence: str
    reasoning: str

SYSTEM_PROMPT = """You are a support ticket classifier for a B2B SaaS product.

Classify each support ticket into exactly one category:
- billing: payment issues, invoice questions, subscription changes
- technical: bugs, errors, performance issues, feature not working
- feature_request: asking for new functionality
- account: login, permissions, user management
- other: anything that doesn't fit above

Respond with JSON only, no explanation outside the JSON.
Format: {"label": "<category>", "confidence": "high|medium|low", "reasoning": "<one sentence>"}"""

FEW_SHOT_EXAMPLES = [
    ("We got charged twice this month and need a refund immediately",
     '{"label": "billing", "confidence": "high", "reasoning": "Explicit mention of charge and refund request."}'),
    ("The export button does nothing when I click it on Chrome",
     '{"label": "technical", "confidence": "high", "reasoning": "Specific UI element not functioning as expected."}'),
    ("Would love to see bulk user import via CSV",
     '{"label": "feature_request", "confidence": "high", "reasoning": "Requesting new functionality not currently available."}'),
]

def classify_ticket(ticket_text: str) -> ClassificationResult:
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    # Few-shot examples as conversation turns
    for user_msg, assistant_msg in FEW_SHOT_EXAMPLES:
        messages.append({"role": "user", "content": user_msg})
        messages.append({"role": "assistant", "content": assistant_msg})

    messages.append({"role": "user", "content": ticket_text})

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        temperature=0,
        response_format={"type": "json_object"},
    )

    result = json.loads(response.choices[0].message.content)
    return ClassificationResult(**result)

# Test it
tickets = [
    "I can't log in with my SSO — getting a 403 error",
    "Need to add 5 more seats to our Enterprise plan",
    "The API response time has doubled since last Tuesday",
]

for ticket in tickets:
    result = classify_ticket(ticket)
    print(f"[{result.label.upper():<16}] ({result.confidence}) {ticket[:60]}")`,
    },
    {
      filename: "rag_vs_finetune_cost.py",
      code: `# Cost modeling: when does fine-tuning's per-inference cost saving offset training cost?
from dataclasses import dataclass

@dataclass
class CostModel:
    # API (e.g. GPT-4o-mini)
    api_cost_per_1k_tokens: float = 0.00015  # $0.15/1M input tokens
    avg_tokens_per_call: int = 2000

    # Fine-tuned small model (self-hosted)
    gpu_hourly_cost: float = 2.0        # A10G on Lambda/RunPod
    tokens_per_second: int = 800        # 7B model throughput
    training_cost: float = 150.0        # One-time: data prep + GPU hours
    retraining_frequency_days: int = 90 # How often you retrain

def break_even_analysis(model: CostModel, monthly_inferences: int) -> dict:
    # API cost
    api_monthly = (monthly_inferences * model.avg_tokens_per_call / 1000) * model.api_cost_per_1k_tokens

    # Fine-tuned model cost
    seconds_per_inference = model.avg_tokens_per_call / model.tokens_per_second
    gpu_hours_per_month = (monthly_inferences * seconds_per_inference) / 3600
    inference_monthly = gpu_hours_per_month * model.gpu_hourly_cost
    amortized_training = model.training_cost / (model.retraining_frequency_days / 30)
    finetune_monthly = inference_monthly + amortized_training

    return {
        "monthly_inferences": monthly_inferences,
        "api_monthly_usd": round(api_monthly, 2),
        "finetune_monthly_usd": round(finetune_monthly, 2),
        "savings_usd": round(api_monthly - finetune_monthly, 2),
        "finetune_wins": finetune_monthly < api_monthly,
    }

model = CostModel()
print(f"{'Inferences/mo':>15} {'API cost':>12} {'FT cost':>12} {'Savings':>10} {'FT wins?':>10}")
print("-" * 65)
for n in [1_000, 10_000, 100_000, 500_000, 1_000_000, 5_000_000]:
    r = break_even_analysis(model, n)
    print(f"{n:>15,} \${r['api_monthly_usd']:>10.2f} \${r['finetune_monthly_usd']:>10.2f} "
          f"\${r['savings_usd']:>9.2f} {'✓' if r['finetune_wins'] else '✗':>10}")`,
    },
  ],
  checklist: [
    "Build a prompting baseline before considering RAG or fine-tuning",
    "Use the decision tree: prompting → few-shot → RAG → fine-tuning; move right only when the previous fails",
    "RAG wins when knowledge changes, citations are needed, or dataset is small",
    "Fine-tuning wins at high inference volume, strict latency SLAs, or when style/reasoning must change",
    "Model the cost crossover point before committing to fine-tuning infrastructure",
    "Budget for fine-tuning maintenance (retraining, versioning, drift monitoring) not just the initial run",
  ],
  gotchas: [
    {
      title: "RAG doesn't improve reasoning, only knowledge",
      body: "A common misconception: RAG gives the model access to your documents, so it will reason about them better. It won't. RAG improves factual accuracy about the retrieved content. If the model's baseline reasoning on your task is poor, RAG won't fix that — you need prompting improvements or fine-tuning.",
    },
    {
      title: "Fine-tuning on API models locks you in",
      body: "Fine-tuning GPT-4o or Claude means your fine-tuned model lives on Anthropic/OpenAI's infrastructure. When they deprecate the base model, your fine-tuned version disappears too. For long-term production use, fine-tuning open-source models (Llama, Mistral) gives you more control.",
    },
  ],
};
