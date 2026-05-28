const lesson = {
  sections: [
    {
      heading: "The problem feature stores solve",
      body: `Without a feature store, feature engineering happens in three separate places that inevitably diverge:

**Training pipeline**: A Spark or Python job that reads historical data, computes features, and writes a training dataset. Lives in the DS team's repo. Updated when a new model experiment runs.

**Serving API**: An endpoint that receives a prediction request, computes features in real-time, and calls the model. Lives in the engineering team's repo. Updated when the serving layer changes.

**Reporting/monitoring**: A query or dashboard that computes the same features for business review. Lives in a BI tool or analytics repo. Updated when someone notices a discrepancy.

These three implementations start identical and diverge through independent maintenance. The feature store pattern collapses them into one: a central system that stores precomputed feature values (offline store) and serves them at low latency (online store), with a single feature computation definition that's shared by all consumers.

The offline store is typically a columnar data warehouse (BigQuery, Redshift, Iceberg) optimized for batch reads. The online store is a low-latency key-value store (Redis, DynamoDB, Cassandra) optimized for serving a feature vector for a single entity in <10ms.`,
    },
    {
      heading: "The point-in-time join problem",
      body: `The hardest part of building a feature store isn't the infrastructure — it's point-in-time correctness.

When you train a model, you need the feature values that *would have been available* at each prediction time in your training data. If you naively join features to your training labels, you risk using future feature values.

Example: you're training a churn model. Your training label is "did the user churn in the next 30 days?" For each user, you want their 30-day login count — but the 30-day login count *as of the prediction date*, not as of today.

A naive join gives you today's login count for historical records. The correct join gives you the login count at each prediction timestamp. This requires a "point-in-time join" or "time travel" query.

Most feature stores implement this natively. In Feast, you use **get_historical_features()** which handles point-in-time joins automatically. In raw SQL, it requires window functions or lateral joins that are easy to get wrong.`,
    },
    {
      heading: "Feast: concepts and practical patterns",
      body: `Feast is the most widely-used open-source feature store. Its core concepts:

**Entity**: The object a feature describes. A user, a transaction, a product. Identified by an entity key.

**Feature View**: A set of features derived from a data source, associated with an entity and a timestamp column. Feast uses this definition for both offline training data retrieval and online serving.

**Data Source**: Where the raw data lives — a Parquet file, a BigQuery table, a Kafka stream.

**Online Store**: Where materialized feature values live for low-latency serving. Feast supports Redis, DynamoDB, SQLite, and others.

The workflow:
1. Define feature views in Python (the single source of truth)
2. **feast materialize** pushes computed features into the online store
3. During training: **store.get_historical_features()** with your entity timestamps
4. During serving: **store.get_online_features()** with current entity keys

The critical insight: you define the feature logic once. Both the historical and online retrieval paths use that same definition, eliminating computation divergence.

Feast limitations to know: it doesn't compute features — it stores and retrieves them. You're still responsible for the transformation logic. For real-time feature computation (e.g., "number of logins in the last 5 minutes"), you need a stream processing layer upstream of Feast.`,
    },
    {
      heading: "When to build vs. buy",
      body: `Feature stores have a real operational cost. Before adopting one, assess:

**Build a feature store when:**
- Multiple models share the same features (the ROI multiplies per consumer)
- You have a production serving SLA that requires <50ms feature retrieval
- Training/serving skew has caused production incidents
- Your team size makes coordination on feature logic impractical

**Don't build a feature store when:**
- You have one or two models and full control over the feature pipeline
- All your models are batch (no real-time serving) — a shared feature library is sufficient
- Your dataset fits in memory — a well-disciplined Pandas/Polars pipeline is simpler

**Managed alternatives**: Tecton (expensive but full-featured), SageMaker Feature Store (if AWS-native), Vertex AI Feature Store (GCP). These handle the infrastructure you'd otherwise build, at the cost of vendor lock-in and significant cost.

**The minimal viable approach**: before a full feature store, a shared Python library (**features/**) imported by both training and serving, combined with a feature snapshot in S3/GCS for point-in-time joins. This eliminates 80% of skew with 20% of the complexity.`,
    },
  ],
  codeExamples: [
    {
      filename: "feast_feature_definitions.py",
      code: `# pip install feast[redis]
from datetime import timedelta
from feast import Entity, Feature, FeatureView, Field, FileSource
from feast.types import Float32, Int64, String

# --- Define entities ---
user = Entity(name="user_id", description="A platform user")

# --- Define data source (Parquet file or BigQuery table) ---
user_stats_source = FileSource(
    path="s3://my-bucket/features/user_stats/",
    timestamp_field="event_timestamp",
)

# --- Define feature view ---
user_activity_fv = FeatureView(
    name="user_activity",
    entities=[user],
    ttl=timedelta(days=30),
    schema=[
        Field(name="login_count_7d",      dtype=Int64),
        Field(name="session_duration_avg", dtype=Float32),
        Field(name="pages_viewed_7d",      dtype=Int64),
        Field(name="last_active_days_ago", dtype=Int64),
    ],
    source=user_stats_source,
    tags={"team": "growth", "owner": "ml-platform"},
)

# --- Retrieve historical features for training (point-in-time correct) ---
from feast import FeatureStore
import pandas as pd

store = FeatureStore(repo_path=".")

# These timestamps represent when the prediction would have been made
entity_df = pd.DataFrame({
    "user_id":         [1001, 1002, 1003, 1004],
    "event_timestamp": pd.to_datetime([
        "2024-01-15", "2024-02-01", "2024-02-20", "2024-03-05"
    ]),
    "label":           [1, 0, 1, 0],  # churned or not
})

# Feast handles the point-in-time join internally
training_df = store.get_historical_features(
    entity_df=entity_df,
    features=[
        "user_activity:login_count_7d",
        "user_activity:session_duration_avg",
        "user_activity:pages_viewed_7d",
        "user_activity:last_active_days_ago",
    ],
).to_df()

print("Training data with features:")
print(training_df.head())

# --- Serve features at inference time ---
feature_vector = store.get_online_features(
    features=[
        "user_activity:login_count_7d",
        "user_activity:session_duration_avg",
    ],
    entity_rows=[{"user_id": 1001}, {"user_id": 1002}],
).to_dict()

print("\\nOnline features for scoring:")
for k, v in feature_vector.items():
    print(f"  {k}: {v}")`,
    },
    {
      filename: "point_in_time_join_manual.py",
      code: `# Manual point-in-time join without a feature store
# Useful to understand what Feast is doing under the hood
import pandas as pd
import numpy as np

# Simulate: event log with user features computed at various times
feature_history = pd.DataFrame({
    "user_id":           [1, 1, 1, 2, 2, 3],
    "feature_timestamp": pd.to_datetime([
        "2024-01-01", "2024-01-15", "2024-02-01",
        "2024-01-10", "2024-02-05",
        "2024-01-20",
    ]),
    "login_count_7d":    [3, 7, 2, 5, 1, 9],
    "session_avg_min":   [12.5, 8.3, 15.1, 6.2, 22.0, 4.8],
})

# Training labels with prediction timestamps
labels = pd.DataFrame({
    "user_id":            [1,            2,            3],
    "prediction_time":    pd.to_datetime(["2024-01-20", "2024-01-25", "2024-02-01"]),
    "churned_next_30d":   [0,            1,            0],
})

def point_in_time_join(labels_df, features_df, on="user_id",
                        label_time_col="prediction_time",
                        feature_time_col="feature_timestamp"):
    """For each label row, find the most recent feature row before prediction_time."""
    result_rows = []
    feature_cols = [c for c in features_df.columns if c not in [on, feature_time_col]]

    for _, label_row in labels_df.iterrows():
        entity_val = label_row[on]
        pred_time = label_row[label_time_col]

        # Get all feature rows for this entity before prediction time
        candidates = features_df[
            (features_df[on] == entity_val) &
            (features_df[feature_time_col] <= pred_time)
        ].sort_values(feature_time_col)

        row = label_row.to_dict()
        if len(candidates) > 0:
            latest = candidates.iloc[-1]
            for col in feature_cols:
                row[col] = latest[col]
            row["feature_lag_days"] = (pred_time - latest[feature_time_col]).days
        else:
            for col in feature_cols:
                row[col] = np.nan
            row["feature_lag_days"] = np.nan

        result_rows.append(row)

    return pd.DataFrame(result_rows)

training_data = point_in_time_join(labels, feature_history)
print(training_data[["user_id", "prediction_time", "login_count_7d",
                       "session_avg_min", "feature_lag_days", "churned_next_30d"]])`,
    },
  ],
  checklist: [
    "Define feature computation once — shared by training, serving, and monitoring",
    "Use point-in-time joins for all training data — never join features naively by entity key only",
    "Start with a shared feature library before building feature store infrastructure",
    "The online store should serve a feature vector for one entity in <10ms",
    "Materialize features on a schedule that keeps them fresh enough for your TTL requirements",
    "Before adopting a feature store, count how many models share the same features — if <3, a library is enough",
  ],
  gotchas: [
    {
      title: "Feature stores don't compute features — they store and serve them",
      body: "A common misconception: Feast/Tecton will run your feature transformation logic. They won't. You're responsible for writing a pipeline that computes feature values and loads them into the store. The feature store handles storage, retrieval, and point-in-time correctness — not transformation.",
    },
    {
      title: "Materialization lag creates staleness bugs",
      body: "If you materialize user features every hour, a user who just completed a transaction will have stale features for up to an hour. For real-time-sensitive features (transaction counts, session activity), you need streaming ingestion into the online store — not batch materialization. Know the staleness tolerance for each feature before choosing your ingestion pattern.",
    },
  ],
};

export default lesson;
