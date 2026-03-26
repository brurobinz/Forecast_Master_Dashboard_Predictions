import json
from pathlib import Path

import joblib
import pandas as pd


ROOT_DIR = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = ROOT_DIR / "artifacts"
MODELS_DIR = ARTIFACTS_DIR / "models"
INPUTS_DIR = ARTIFACTS_DIR / "inputs"

MODEL_PATH = MODELS_DIR / "xgb_h01.joblib"
SEED_FILE = INPUTS_DIR / "forecast_seed.csv"
SEED_META_FILE = INPUTS_DIR / "forecast_seed_metadata.json"
FEATURE_TABLE_FILE = INPUTS_DIR / "forecast_feature_table.csv"


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def safe_float(x):
    try:
        return float(x)
    except Exception:
        return None


def main():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Không tìm thấy model: {MODEL_PATH}")
    if not SEED_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy file seed: {SEED_FILE}")
    if not SEED_META_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy metadata: {SEED_META_FILE}")

    meta = load_json(SEED_META_FILE)
    time_col = meta["time_col"]
    target_col = meta["base_target_col"]
    feature_cols = meta["feature_cols"]

    print("=" * 80)
    print("1) LOAD MODEL")
    print("=" * 80)
    model = joblib.load(MODEL_PATH)
    print("Model type:", type(model).__name__)
    print("Model path:", MODEL_PATH)

    model_features = list(getattr(model, "feature_names_in_", []))
    print("Num model features:", len(model_features))

    print("\nFirst 10 model features:")
    for col in model_features[:10]:
        print(" -", col)

    print("\n" + "=" * 80)
    print("2) CHECK FORECAST SEED")
    print("=" * 80)
    seed_df = pd.read_csv(SEED_FILE)

    if len(seed_df) != 1:
        raise ValueError(f"forecast_seed.csv phải có đúng 1 dòng, hiện có {len(seed_df)} dòng")

    missing_seed_cols = [c for c in [time_col] + feature_cols if c not in seed_df.columns]
    if missing_seed_cols:
        raise ValueError(f"forecast_seed.csv thiếu cột: {missing_seed_cols}")

    seed_timestamp = pd.to_datetime(seed_df.iloc[0][time_col])
    X_seed = seed_df[feature_cols].copy()

    for col in feature_cols:
        X_seed[col] = pd.to_numeric(X_seed[col], errors="coerce")

    nan_cols = X_seed.columns[X_seed.isna().any()].tolist()
    print("Seed timestamp:", seed_timestamp)
    print("Seed shape:", X_seed.shape)
    print("NaN columns in seed:", nan_cols if nan_cols else "None")

    if model_features:
        missing_for_model = [c for c in model_features if c not in X_seed.columns]
        extra_in_seed = [c for c in X_seed.columns if c not in model_features]
        print("Missing for model:", missing_for_model if missing_for_model else "None")
        print("Extra in seed:", extra_in_seed[:10] if extra_in_seed else "None")
        X_seed = X_seed[model_features]

    raw_pred_seed = model.predict(X_seed)[0]
    print("\nRaw prediction on forecast_seed.csv (h+1):", safe_float(raw_pred_seed))

    important_debug_cols = [
        time_col,
        "hour",
        "dayofweek",
        "month",
        "is_weekend",
        "total_consumption_mw_lag_1",
        "total_consumption_mw_lag_24",
        "total_consumption_mw_roll_mean_24",
        "total_consumption_mw_diff_1",
        "Temperature",
        "Humidity",
        "Wind",
    ]

    print("\nSeed debug values:")
    for col in important_debug_cols:
        if col in seed_df.columns:
            print(f" - {col}: {seed_df.iloc[0][col]}")

    print("\n" + "=" * 80)
    print("3) TEST ON LAST FEW REAL ROWS OF forecast_feature_table.csv")
    print("=" * 80)

    if not FEATURE_TABLE_FILE.exists():
        print("Không có forecast_feature_table.csv -> bỏ qua phần test row thật.")
        return

    feature_df = pd.read_csv(FEATURE_TABLE_FILE)
    required_cols = [time_col, target_col] + feature_cols
    missing_feature_table_cols = [c for c in required_cols if c not in feature_df.columns]
    if missing_feature_table_cols:
        raise ValueError(f"forecast_feature_table.csv thiếu cột: {missing_feature_table_cols}")

    feature_df[time_col] = pd.to_datetime(feature_df[time_col])
    feature_df = feature_df.sort_values(time_col).reset_index(drop=True)

    # Chỉ test các row còn actual t+1 thật
    valid_rows = feature_df.iloc[:-1].copy()
    if valid_rows.empty:
        print("Không đủ dữ liệu để test row thật.")
        return

    # Lấy 8 row cuối có actual t+1
    sample_df = valid_rows.tail(8).copy()

    results = []
    for idx in sample_df.index:
        row = feature_df.loc[idx]
        next_row = feature_df.loc[idx + 1]

        X_row = pd.DataFrame([row[feature_cols].values], columns=feature_cols)
        for col in feature_cols:
            X_row[col] = pd.to_numeric(X_row[col], errors="coerce")

        if model_features:
            X_row = X_row[model_features]

        raw_pred = model.predict(X_row)[0]
        actual_t1 = next_row[target_col]

        results.append({
            "seed_ts": pd.to_datetime(row[time_col]).strftime("%Y-%m-%d %H:%M:%S"),
            "target_ts": pd.to_datetime(next_row[time_col]).strftime("%Y-%m-%d %H:%M:%S"),
            "pred_h1": safe_float(raw_pred),
            "actual_h1": safe_float(actual_t1),
            "abs_error": safe_float(abs(float(raw_pred) - float(actual_t1))),
        })

    result_df = pd.DataFrame(results)

    print(result_df.to_string(index=False))

    if not result_df.empty:
        mae = result_df["abs_error"].mean()
        pred_min = result_df["pred_h1"].min()
        pred_max = result_df["pred_h1"].max()

        print("\nSummary on sampled real rows:")
        print(" - Mean absolute error:", safe_float(mae))
        print(" - Prediction min:", safe_float(pred_min))
        print(" - Prediction max:", safe_float(pred_max))
        print(" - Any negative prediction?:", bool((result_df["pred_h1"] < 0).any()))


if __name__ == "__main__":
    main()