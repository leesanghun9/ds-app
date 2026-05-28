const lesson = {
  sections: [
    {
      heading: "The serving efficiency stack",
      body: `Model serving optimization has three independent levers. Apply them in this order — each one is cheaper than the next:

**1. Batching**: Serve multiple requests in a single forward pass. A batch of 32 inputs on CPU often takes the same wall-clock time as a batch of 1. Throughput multiplies; latency per request stays similar or improves. This is usually the highest-ROI optimization and the easiest to implement.

**2. Quantization**: Reduce model weight precision from FP32 to FP16, INT8, or INT4. A model stored in INT8 is 4x smaller than FP32, requires less memory bandwidth, and runs faster on CPUs/GPUs with INT8 acceleration. Quality impact ranges from negligible (FP16) to noticeable (aggressive INT4) depending on the model.

**3. ONNX export**: Convert the model to an optimized intermediate representation that specialized inference runtimes (ONNX Runtime, TensorRT, OpenVINO) can execute more efficiently than PyTorch or TensorFlow. ONNX Runtime with INT8 quantization is often the best option for CPU inference.

**Hardware last**: If software-level optimizations don't meet your SLA, then consider hardware. GPU instances are 5-10x more expensive per hour than CPU. The math only works at high request volume or when software options are exhausted.`,
    },
    {
      heading: "Quantization: what actually happens",
      body: `Quantization maps floating-point weights to lower-precision integers. The key variants:

**FP16 (half precision)**: Reduces model size by 2x with minimal accuracy loss on most tasks. Supported natively on modern GPUs and most inference runtimes. The default first step for GPU inference.

**INT8 (post-training quantization)**: Reduces size by 4x vs FP32. Requires a calibration dataset — a small sample of inputs used to compute activation ranges for the quantization mapping. Quality impact: typically <1% accuracy degradation on classification tasks, more noticeable on generative tasks.

**INT4 (GPTQ, AWQ for LLMs)**: Used primarily for large language models. Enables running 7B models on consumer GPUs. Quality impact is model-dependent; modern methods (AWQ) preserve quality better than naive INT4.

**Dynamic vs. static quantization**:
- *Dynamic*: Weights are quantized at load time; activations are quantized during runtime. Easier setup, good for CPU inference, slightly lower throughput than static.
- *Static*: Both weights and activations are quantized using calibration data. Higher throughput, requires a representative calibration set.

For BERT-class models on CPU: INT8 static quantization + ONNX Runtime is the standard approach. Expect 3-4x throughput improvement over FP32 PyTorch with <1% accuracy drop on most classification tasks.`,
    },
    {
      heading: "ONNX export workflow",
      body: `ONNX (Open Neural Network Exchange) is an intermediate format that separates the model definition from the inference runtime. Exporting to ONNX lets you run models in ONNX Runtime, TensorRT (NVIDIA), OpenVINO (Intel), or CoreML (Apple) — each optimized for its target hardware.

The standard workflow:
1. Train and evaluate your model in PyTorch/TensorFlow
2. Export to ONNX with \**torch.onnx.export()\** or \**model.save()\** in TF
3. Verify outputs match the original model
4. Apply quantization to the ONNX model
5. Run with ONNX Runtime in production

**ONNX Runtime optimization levels**: ONNX Runtime has built-in graph optimizations (operator fusion, constant folding, memory layout optimization) applied automatically at different levels. \**OrtOptimizationLevel.ORT_ENABLE_ALL\** applies all optimizations — use it in production.

**Practical limitation**: Dynamic control flow (if/else on input values, while loops with variable iterations) doesn't export cleanly to ONNX. Most standard architectures (transformers, CNNs, MLPs) export fine. Custom architectures may need adjustments.`,
    },
    {
      heading: "Batching in production",
      body: `Two batching patterns, suited to different latency/throughput profiles:

**Static batching**: Accumulate N requests, process them together. Simple to implement. Problem: the batch always waits for N requests — if traffic is low, latency spikes because you're waiting to fill the batch.

**Dynamic (continuous) batching**: Process a batch when either N requests have arrived OR a timeout T has elapsed, whichever comes first. More complex but much better in practice. This is what TorchServe, Triton Inference Server, and most production serving frameworks implement.

**Choosing batch size**: Start with 8-32. Profile throughput (requests/second) vs. batch size — it usually plateaus well before OOM. The optimal batch size maximizes throughput while keeping p99 latency within your SLA.

**GPU memory is the constraint for large models**: Larger batches use more GPU memory. If you're running close to memory limits, reduce batch size before you OOM mid-request. Build in headroom.

Triton Inference Server (NVIDIA, free, works with any model) is the most production-ready option for dynamic batching at scale. For simpler setups: FastAPI with asyncio batching, or TorchServe.`,
    },
  ],
  codeExamples: [
    {
      filename: "onnx_export_quantize.py",
      code: `# Export a HuggingFace model to ONNX and apply INT8 quantization
# pip install transformers onnx onnxruntime optimum
import numpy as np
import time
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
from optimum.onnxruntime import ORTModelForSequenceClassification
from optimum.onnxruntime.configuration import AutoQuantizationConfig
from optimum.onnxruntime import ORTQuantizer

MODEL_ID = "distilbert-base-uncased-finetuned-sst-2-english"

# Load original PyTorch model
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
pt_model  = AutoModelForSequenceClassification.from_pretrained(MODEL_ID)
pt_model.eval()

# Test inputs
texts = [
    "The model performance exceeded our expectations.",
    "Latency was terrible and the results were wrong.",
    "Average results, nothing special.",
] * 10  # batch of 30

def run_pytorch(texts):
    inputs = tokenizer(texts, return_tensors="pt", padding=True, truncation=True, max_length=128)
    with torch.no_grad():
        outputs = pt_model(**inputs)
    return outputs.logits.argmax(-1).numpy()

# Export to ONNX (FP32)
ort_model = ORTModelForSequenceClassification.from_pretrained(
    MODEL_ID, export=True
)

# Apply INT8 quantization
quantizer = ORTQuantizer.from_pretrained(ort_model)
qconfig = AutoQuantizationConfig.avx512_vnni(is_static=False, per_channel=False)
quantizer.quantize(save_dir="/tmp/quantized_model", quantization_config=qconfig)

ort_quantized = ORTModelForSequenceClassification.from_pretrained("/tmp/quantized_model")

def run_onnx(model, texts):
    inputs = tokenizer(texts, return_tensors="pt", padding=True, truncation=True, max_length=128)
    outputs = model(**inputs)
    return outputs.logits.argmax(-1).numpy()

# Benchmark
N_RUNS = 20
for label, fn, model_arg in [
    ("PyTorch FP32",   run_pytorch,    None),
    ("ONNX INT8",      run_onnx,       ort_quantized),
]:
    times = []
    for _ in range(N_RUNS):
        t0 = time.perf_counter()
        preds = fn(texts) if model_arg is None else fn(model_arg, texts)
        times.append(time.perf_counter() - t0)

    p50 = np.percentile(times, 50) * 1000
    p99 = np.percentile(times, 99) * 1000
    print(f"{label:<18} p50={p50:.1f}ms  p99={p99:.1f}ms  ({N_RUNS}x {len(texts)} samples)")`,
    },
    {
      filename: "dynamic_batching_server.py",
      code: `# Simple dynamic batching server with FastAPI + asyncio
# pip install fastapi uvicorn transformers torch
import asyncio
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Optional
import numpy as np
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from fastapi import FastAPI
from pydantic import BaseModel

MODEL_ID = "distilbert-base-uncased-finetuned-sst-2-english"
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_ID).eval()

# Labels
LABELS = model.config.id2label

MAX_BATCH_SIZE = 32
MAX_WAIT_MS = 20  # wait at most 20ms to fill a batch

@dataclass
class PendingRequest:
    text: str
    future: asyncio.Future = field(default_factory=lambda: asyncio.get_event_loop().create_future())

app = FastAPI()
pending_queue: deque[PendingRequest] = deque()
queue_lock = asyncio.Lock()

async def batch_processor():
    """Background task: drain queue every MAX_WAIT_MS or when MAX_BATCH_SIZE reached."""
    while True:
        await asyncio.sleep(MAX_WAIT_MS / 1000)

        async with queue_lock:
            if not pending_queue:
                continue
            batch = [pending_queue.popleft() for _ in range(min(MAX_BATCH_SIZE, len(pending_queue)))]

        if not batch:
            continue

        texts = [req.text for req in batch]
        inputs = tokenizer(texts, return_tensors="pt", padding=True, truncation=True, max_length=128)

        with torch.no_grad():
            logits = model(**inputs).logits
        probs = torch.softmax(logits, dim=-1)
        preds = logits.argmax(-1)

        for req, pred, prob in zip(batch, preds, probs):
            req.future.set_result({
                "label": LABELS[pred.item()],
                "confidence": round(prob[pred.item()].item(), 4),
            })

class TextRequest(BaseModel):
    text: str

@app.post("/predict")
async def predict(req: TextRequest):
    pending = PendingRequest(text=req.text)
    async with queue_lock:
        pending_queue.append(pending)
    return await pending.future

@app.on_event("startup")
async def startup():
    asyncio.create_task(batch_processor())

# Run with: uvicorn dynamic_batching_server:app --host 0.0.0.0 --port 8000`,
    },
  ],
  checklist: [
    "Profile before optimizing — measure actual latency breakdown (tokenization, model forward, serialization)",
    "Apply batching first — it's the highest ROI optimization and doesn't affect model quality",
    "FP16 is a free win on GPU with modern hardware; INT8 requires calibration but gives 3-4x on CPU",
    "Export to ONNX + ORT for CPU inference; TensorRT for NVIDIA GPU inference",
    "Use dynamic batching in production — static batching wastes latency when traffic is low",
    "Always verify ONNX output matches PyTorch output on a test set before deploying",
  ],
  gotchas: [
    {
      title: "Quantization calibration data matters",
      body: "INT8 static quantization calibrates activation ranges on a small dataset. If your calibration data doesn't represent the real distribution (e.g., you calibrate on short texts but serve long documents), the quantized model will perform worse than expected. Use at least 100 representative examples from your actual serving distribution.",
    },
    {
      title: "ONNX batch size must match at export time (or use dynamic axes)",
      body: "By default, **torch.onnx.export()** fixes the batch size to whatever you pass as a dummy input. If you export with batch=1 but serve with batch=32, you'll get a shape error. Always use **dynamic_axes** to allow variable batch sizes: **dynamic_axes={'input_ids': {0: 'batch_size'}, 'output': {0: 'batch_size'}}**.",
    },
  ],
};

export default lesson;
