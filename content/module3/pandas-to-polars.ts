const lesson = {
  sections: [
    {
      heading: "Why Polars is faster — the actual reasons",
      body: `Polars is faster than Pandas for large-scale processing due to three fundamental design differences, not just implementation quality:

**Apache Arrow columnar memory format**: Polars uses Arrow as its in-memory representation. Columnar storage means operations on a single column (the vast majority of analytical operations) are cache-friendly — the values are contiguous in memory. Pandas stores data in row-oriented NumPy arrays, so column operations jump around in memory.

**Lazy evaluation with query optimization**: Polars has a lazy API (**pl.scan_***) that builds a logical query plan rather than executing immediately. Before running, it applies optimizations: predicate pushdown (filter early), projection pushdown (only load needed columns), join reordering. Pandas executes eagerly — every operation runs immediately with no global optimization.

**Multi-threaded execution by default**: Polars uses Rayon (Rust's thread pool) to parallelize operations across all available CPU cores. Pandas is single-threaded by default. On a machine with 16 cores, this alone can explain a 10x difference.

**When Pandas is still fine**: DataFrames that fit in memory with <5M rows, one-off exploration work, and code that interfaces with scikit-learn's expected API. Polars has a steeper learning curve and some pandas idioms don't translate directly. Don't rewrite working pipelines for speed you don't need.`,
    },
    {
      heading: "Key API differences",
      body: `Polars has a different API philosophy from Pandas. The main differences to internalize:

**No index**: Polars has no row index. This is a feature — indices are a common source of bugs in Pandas (implicit index alignment, reset_index boilerplate, etc.).

**Expressions, not method chaining on columns**: Instead of \**df['col'].apply(func)**, you use **pl.col('col').map_elements(func)** or vectorized expressions. The expression API is the key to Polars' performance — expressions can be evaluated in parallel and pushed into the query optimizer.

****select** vs **with_columns****: **select** returns only the specified columns. **with_columns** adds/replaces columns while keeping the rest. This distinction is more explicit than Pandas' implicit column assignment.

****filter** instead of boolean indexing**: **df.filter(pl.col("age") > 30)** instead of **df[df["age"] > 30]**. More readable and composable in lazy context.

**String operations**: **pl.col("name").str.to_uppercase()** instead of **df["name"].str.upper()**. Polars string expressions are vectorized and run in parallel.

**The **.lazy()** habit**: Any pipeline that processes >1M rows should use **scan_parquet()** / **.lazy()** instead of **read_parquet()**. This enables predicate pushdown and avoids loading data you don't need.`,
    },
    {
      heading: "DuckDB: when SQL beats dataframes",
      body: `DuckDB is an in-process analytical database that can query Parquet files, Arrow tables, and Pandas/Polars DataFrames directly from Python. No server, no setup.

**When DuckDB wins over Polars**:
- Complex multi-table joins (SQL's natural habitat)
- You already have the logic in SQL and don't want to rewrite it
- Queries on Parquet files where only a subset of columns/rows are needed (DuckDB's Parquet scanner is exceptional)
- Aggregations with many groupby keys — DuckDB's hash aggregation is extremely efficient

**When Polars wins over DuckDB**:
- Complex window functions and rolling calculations (Polars expression API is more ergonomic)
- Chained transformations that mix data and logic
- When you need to pass the result to sklearn or other Python ML tools without conversion overhead

In practice, many pipelines use both: DuckDB for the initial SQL-style data extraction and join logic, Polars for the row-level feature engineering that follows.

DuckDB can query Polars DataFrames natively: **duckdb.query("SELECT * FROM my_polars_df WHERE age > 30").pl()**. The **.pl()** suffix returns a Polars DataFrame.`,
    },
  ],
  codeExamples: [
    {
      filename: "polars_vs_pandas_benchmark.py",
      code: `# Direct comparison: Pandas vs Polars on common DS operations
# pip install polars pandas pyarrow
import polars as pl
import pandas as pd
import numpy as np
import time

np.random.seed(42)
N = 5_000_000

# Generate a large dataset
print(f"Generating {N:,} row dataset...")
data = {
    "user_id":      np.random.randint(1, 100_000, N),
    "product_id":   np.random.randint(1, 10_000, N),
    "amount":       np.random.lognormal(3, 1, N),
    "timestamp":    pd.date_range("2023-01-01", periods=N, freq="s"),
    "category":     np.random.choice(["A", "B", "C", "D", "E"], N),
    "is_returned":  np.random.choice([True, False], N, p=[0.05, 0.95]),
}

# --- Task: groupby aggregation ---
def task_groupby_pandas(df_pd):
    return (df_pd
            .groupby("user_id")
            .agg(
                total_spend=("amount", "sum"),
                n_orders=("amount", "count"),
                return_rate=("is_returned", "mean"),
            )
            .reset_index())

def task_groupby_polars(df_pl):
    return (df_pl
            .group_by("user_id")
            .agg([
                pl.col("amount").sum().alias("total_spend"),
                pl.col("amount").count().alias("n_orders"),
                pl.col("is_returned").mean().alias("return_rate"),
            ]))

# Warm up
pd_df = pd.DataFrame(data)
pl_df = pl.DataFrame(data)

for label, fn, df in [("Pandas groupby", task_groupby_pandas, pd_df),
                       ("Polars groupby", task_groupby_polars, pl_df)]:
    times = []
    for _ in range(3):
        t0 = time.perf_counter()
        _ = fn(df)
        times.append(time.perf_counter() - t0)
    print(f"{label:<20}: {min(times):.3f}s  (best of 3)")

# --- Task: string operation + filter ---
def task_filter_pandas(df_pd):
    return df_pd[
        (df_pd["category"].isin(["A", "B"])) &
        (df_pd["amount"] > 50) &
        (~df_pd["is_returned"])
    ][["user_id", "amount", "category"]]

def task_filter_polars(df_pl):
    return df_pl.filter(
        pl.col("category").is_in(["A", "B"]) &
        (pl.col("amount") > 50) &
        (~pl.col("is_returned"))
    ).select(["user_id", "amount", "category"])

print()
for label, fn, df in [("Pandas filter",  task_filter_pandas,  pd_df),
                       ("Polars filter",  task_filter_polars,  pl_df)]:
    t0 = time.perf_counter()
    result = fn(df)
    elapsed = time.perf_counter() - t0
    print(f"{label:<20}: {elapsed:.3f}s  ({len(result):,} rows)")`,
    },
    {
      filename: "polars_lazy_pipeline.py",
      code: `# Lazy Polars pipeline for large Parquet files
# This loads only the columns/rows you need — essential for multi-GB files
import polars as pl
from pathlib import Path

# Simulate: save a sample file first
import numpy as np
N = 1_000_000
pl.DataFrame({
    "user_id":    np.random.randint(1, 100_000, N),
    "event_type": np.random.choice(["view", "click", "purchase", "bounce"], N),
    "amount":     np.random.lognormal(3, 1, N),
    "session_id": np.random.randint(1, 200_000, N),
    "country":    np.random.choice(["US", "UK", "DE", "FR", "JP", "CA"], N),
    "ts":         pl.Series(range(N)).cast(pl.Int64),
}).write_parquet("/tmp/events.parquet")

# Lazy scan — file is NOT loaded yet
q = (
    pl.scan_parquet("/tmp/events.parquet")  # no I/O yet
    .filter(pl.col("event_type") == "purchase")  # predicate pushdown: filter at read time
    .filter(pl.col("country").is_in(["US", "UK"]))
    .select([                                    # projection pushdown: load only these columns
        "user_id", "amount", "session_id", "country"
    ])
    .group_by("user_id")
    .agg([
        pl.col("amount").sum().alias("total_spend"),
        pl.col("session_id").n_unique().alias("purchase_sessions"),
        pl.col("country").first().alias("country"),
    ])
    .filter(pl.col("total_spend") > 100)
    .sort("total_spend", descending=True)
)

# Explain the query plan before running
print("Query plan:")
print(q.explain())

# Execute — now Polars reads only what it needs
result = q.collect()
print(f"\\nResult: {len(result):,} users  |  columns: {result.columns}")
print(result.head(5))

# DuckDB on Polars
import duckdb
high_value = duckdb.query("""
    SELECT country, COUNT(*) as users, AVG(total_spend) as avg_spend
    FROM result
    GROUP BY country
    ORDER BY avg_spend DESC
""").pl()  # returns a Polars DataFrame
print("\\nBy country:")
print(high_value)`,
    },
  ],
  checklist: [
    "Use **scan_parquet()** / **.lazy()** for any file >100MB — it enables predicate and projection pushdown",
    "Replace **df.apply()** with Polars expressions — apply() bypasses Polars' parallelism",
    "Benchmark before rewriting — 5M rows in Pandas may be fast enough for your use case",
    "Use DuckDB for complex multi-table SQL logic; use Polars for chained row-level transformations",
    "Polars has no index — if your code relies heavily on index alignment, plan the migration carefully",
    "Set **pl.Config.set_tbl_rows(20)** in notebooks for more readable DataFrame previews",
  ],
  gotchas: [
    {
      title: "map_elements() is a performance escape hatch, not a first choice",
      body: "Polars' **map_elements()** (equivalent of Pandas' **apply()**) runs Python code element-by-element and loses most of Polars' performance benefits. Use it only for logic that can't be expressed as vectorized Polars expressions. If you're using **map_elements()** frequently, you're probably not using the expression API correctly.",
    },
    {
      title: "Polars' lazy API can't always push predicates through joins",
      body: "Polars' query optimizer will push filters before a join if the filter is on the join key. But filters on non-key columns after a join may not be pushed down. For very large joins, manually filter both sides before joining rather than relying on the optimizer.",
    },
  ],
};

export default lesson;
