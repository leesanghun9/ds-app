import type { Lesson } from "../module4/lessons";

export const lessons: Lesson[] = [
  {
    id: 1, slug: "pandas-to-polars",
    title: "Pandas → Polars and DuckDB",
    subtitle: "Why your feature pipelines are 10-100x slower than they need to be",
    duration: "35 min",
    tags: ["polars", "duckdb", "performance", "dataframes"],
    opening: "A DS was running a feature engineering pipeline on 100M rows. Pandas took 4.5 hours. A colleague rewrote it in Polars over a weekend — 8 minutes. Same logic, same output. The Pandas version had been 'fast enough' for two years, so nobody questioned it. But when the dataset grew and retraining frequency increased, 4.5 hours became a real blocker. Polars and DuckDB have reached the point where there's almost no good reason to use Pandas for large-scale data processing.",
  },
  {
    id: 2, slug: "distributed-training",
    title: "Distributed Training Pitfalls",
    subtitle: "Data parallelism, gradient accumulation, and the mistakes that waste GPU hours",
    duration: "40 min",
    tags: ["distributed-training", "pytorch", "data-parallelism", "gpu"],
    opening: "A team scaled their training from 1 GPU to 8 GPUs expecting roughly 8x speedup. They got 2.3x. The rest of the time was communication overhead, I/O bottlenecks, and one GPU waiting for the others due to uneven data sharding. Distributed training scales well in theory; in practice, it's full of subtle inefficiencies that only show up when you measure carefully. Most teams don't — they just conclude that distributed training is hard and overprovision GPUs.",
  },
  {
    id: 3, slug: "model-serving",
    title: "Efficient Model Serving",
    subtitle: "Quantization, ONNX, and batching — making models fast without buying more GPUs",
    duration: "35 min",
    tags: ["quantization", "onnx", "inference", "latency"],
    opening: "A fine-tuned BERT model ran in 45ms on an A100. On the CPU-only inference server in production, it took 9 seconds per request. 'Just use GPU' was the first suggestion. At the team's request volume, that would cost \$180k/year. INT8 quantization brought it to 340ms on CPU. ONNX export got it to 190ms. Proper batching got throughput to a level where the CPU instances were adequate. Total cost: two days of engineering. The GPU option would have been ordered before anyone thought to benchmark.",
  },
  {
    id: 4, slug: "memory-profiling",
    title: "Memory Profiling for ML Workloads",
    subtitle: "Finding where your pipeline is slow and expensive before optimizing the wrong thing",
    duration: "30 min",
    tags: ["profiling", "memory", "performance", "optimization"],
    opening: "Rule one of optimization: don't optimize before you profile. A DS spent a week rewriting a data loader in C++ extensions because 'data loading is always the bottleneck.' Profiling revealed the actual bottleneck was a single pandas merge that ran after the loader, taking 85% of total time. The C++ rewrite saved 3% end-to-end. The merge rewrite in DuckDB saved 60%. Always measure first.",
  },
  {
    id: 5, slug: "cost-optimization",
    title: "Cost Optimization at Scale",
    subtitle: "Spot instances, caching, batching, and model tiering — reducing ML costs by 60-80%",
    duration: "30 min",
    tags: ["cost", "spot-instances", "caching", "model-tiering"],
    opening: "A startup's ML infrastructure bill hit \$45k/month. Their biggest cost: running GPT-4o for every inference, including simple ones that could be handled by a smaller model. A routing layer that sent 80% of requests to a 7B fine-tuned model and only routed complex cases to the frontier model cut the bill to \$9k/month. The accuracy difference on the full request distribution was within noise. The \$36k/month saving was not.",
  },
];
