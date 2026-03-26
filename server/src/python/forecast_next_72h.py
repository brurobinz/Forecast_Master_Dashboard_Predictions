import json
import sys
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from xgboost import XGBRegressor
import hashlib

def file_md5(path: Path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(8192)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()

def to_jsonable(obj):
    if isinstance(obj, dict):
        return {k: to_jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [to_jsonable(v) for v in obj]
    if isinstance(obj, np.bool_):
        return bool(obj)
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    return obj


try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass


def debug_log(*args):
    print(*args, file=sys.stderr)


ROOT_DIR = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = ROOT_DIR / "xgb_72h_artifacts"

MODELS_DIR = ARTIFACTS_DIR / "models"
INPUTS_DIR = ARTIFACTS_DIR / "inputs"

SEED_FILE = INPUTS_DIR / "forecast_seed.csv"
SEED_META_FILE = INPUTS_DIR / "forecast_seed_metadata.json"
HISTORY_FILE = INPUTS_DIR / "last_48h_history.csv"


def safe_float(x: Any):
    try:
        if pd.isna(x):
            return None
        return float(x)
    except Exception:
        return None


def safe_load_json(path: Path):
    if not path.exists():
        return None
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_seed_metadata():
    meta = safe_load_json(SEED_META_FILE)

    if meta is None:
        raise FileNotFoundError(f"Missing metadata: {SEED_META_FILE}")

    meta.setdefault("target_transform", "log1p")

    required = ["time_col", "base_target_col", "feature_cols"]
    missing = [k for k in required if k not in meta]
    if missing:
        raise ValueError(f"Metadata missing keys: {missing}")

    if not isinstance(meta["feature_cols"], list) or not meta["feature_cols"]:
        raise ValueError("Metadata feature_cols is invalid")

    return meta


def load_model(h):
    json_path = MODELS_DIR / f"xgb_h{h:02d}.json"
    if not json_path.exists():
        raise FileNotFoundError(f"Missing model JSON: {json_path}")

    if h in [1, 12, 72]:
        debug_log(f"API_JSON_H{h:02d}_PATH={json_path}")
        debug_log(f"API_JSON_H{h:02d}_MD5={file_md5(json_path)}")

    model = XGBRegressor()
    model.load_model(str(json_path))
    return model


def align_features(x: pd.DataFrame, feature_cols_from_meta):
    if not feature_cols_from_meta:
        raise ValueError("feature_cols_from_meta is empty")

    missing = [c for c in feature_cols_from_meta if c not in x.columns]
    if missing:
        raise ValueError(f"Missing features: {missing[:20]}")

    return x[feature_cols_from_meta].copy()


def load_seed(meta):
    if not SEED_FILE.exists():
        raise FileNotFoundError(f"Missing seed file: {SEED_FILE}")

    df = pd.read_csv(SEED_FILE)
    if len(df) != 1:
        raise ValueError("forecast_seed.csv must have 1 row")

    time_col = meta["time_col"]
    ts = pd.to_datetime(df.iloc[0][time_col])

    feature_cols = meta["feature_cols"]

    x = df[feature_cols].copy()
    x = x.apply(pd.to_numeric, errors="coerce")

    nan_cols = x.columns[x.isna().any()].tolist()
    if nan_cols:
        raise ValueError(f"Seed has NaN in features: {nan_cols[:20]}")

    debug_log(f"SEED_PATH={SEED_FILE}")
    debug_log(f"SEED_TS={ts}")
    debug_log(f"FEATURE_COUNT={len(feature_cols)}")

    return ts, x, feature_cols


def load_history(meta):
    if not HISTORY_FILE.exists():
        return []

    time_col = meta["time_col"]
    base_target_col = meta["base_target_col"]

    df = pd.read_csv(HISTORY_FILE)
    if time_col not in df.columns or base_target_col not in df.columns:
        raise ValueError(
            f"History file missing required columns: {time_col}, {base_target_col}"
        )

    df[time_col] = pd.to_datetime(df[time_col])
    df = df.sort_values(time_col).reset_index(drop=True)

    rows = []
    for _, r in df.iterrows():
        ts = pd.to_datetime(r[time_col])
        rows.append({
            "timestamp": ts.strftime("%Y-%m-%d %H:%M:%S"),
            "actual": safe_float(r[base_target_col]),
            "hourLabel": ts.strftime("%H:%M"),
            "date": ts.strftime("%Y-%m-%d"),
        })
    return rows


def inverse_pred(y, meta):
    target_transform = str(meta.get("target_transform", "log1p")).lower()

    pred = float(y)
    if target_transform == "log1p":
        pred = float(np.expm1(pred))

    return max(pred, 0.0)


def predict_72h(ts, x, meta, feature_cols):
    rows = []
    x_input_base = align_features(x, feature_cols)
    
    for h in range(1, 73):
        model = load_model(h)
        if h == 1:
            debug_log("API_X_INPUT_COLUMNS_FIRST10=", list(x_input_base.columns[:10]))
            debug_log(
                "API_X_INPUT_VALUES_FIRST10=",
                {c: float(x_input_base.iloc[0][c]) for c in list(x_input_base.columns[:10])}
             )
        if h == 1:
            api_feature_dump = {
            col: float(x_input_base.iloc[0][col]) for col in x_input_base.columns
            }
            debug_log("API_X_INPUT_FULL_JSON=", json.dumps(api_feature_dump, ensure_ascii=False))

        raw = float(model.predict(x_input_base)[0])
        pred = inverse_pred(raw, meta)

        target_time = ts + pd.Timedelta(hours=h)

        rows.append({
            "hourIndex": h,
            "timestamp": target_time.strftime("%Y-%m-%d %H:%M:%S"),
            "target_time": target_time.strftime("%Y-%m-%d %H:%M:%S"),
            "rawModelOutput": raw,
            "prediction": pred,
            "isNegativeModelOutput": bool(raw < 0),
            "wasAdjusted": False,
        })

    debug_log(
        "FORECAST_HEAD=",
        [
            {
                "h": r["hourIndex"],
                "raw": round(r["rawModelOutput"], 6),
                "pred": round(r["prediction"], 3),
            }
            for r in rows[:12]
        ],
    )

    return rows


def main():
    try:
        meta = load_seed_metadata()
        ts, x, feature_cols = load_seed(meta)
        history = load_history(meta)

        raw_rows = predict_72h(ts, x, meta, feature_cols)

        forecast = raw_rows
        stab_debug = {"enabled": False, "reason": "disabled_for_debug"}

        for row in forecast:
            pred = float(row["prediction"])
            band = max(pred * 0.08, 50.0)
            row["lower"] = max(pred - band, 0.0)
            row["upper"] = pred + band

        negative = [int(r["hourIndex"]) for r in raw_rows if r["isNegativeModelOutput"]]

        result = {
            "meta": {
                "model": "XGBoost",
                "horizonHours": 72,
                "forecastType": "direct_multi_horizon",
                "dataMode": "end_of_dataset_seed_forecast",
                "seedTimestamp": ts.strftime("%Y-%m-%d %H:%M:%S"),
                "lastHistoricalTime": ts.strftime("%Y-%m-%d %H:%M:%S"),
                "forecastStartTime": (ts + pd.Timedelta(hours=1)).strftime("%Y-%m-%d %H:%M:%S"),
                "forecastEndTime": (ts + pd.Timedelta(hours=72)).strftime("%Y-%m-%d %H:%M:%S"),
                "targetTransform": meta.get("target_transform"),
                "featureCount": int(x.shape[1]),
                "negativeRawCount": int(len(negative)),
                "predictionInverseTransform": "expm1_then_clip_nonnegative",
            },
            "kpis": {
                "rmse": None,
                "mae": None,
                "r2": None,
                "mape": None,
                "smape": None,
            },
            "history": history,
            "forecast": forecast,
            "debug": {
                "negativeHorizons": negative,
                "stabilization": stab_debug,
                "artifactsDir": str(ARTIFACTS_DIR),
                "modelsDir": str(MODELS_DIR),
                "inputsDir": str(INPUTS_DIR),
            },
        }

        print(json.dumps(to_jsonable(result), ensure_ascii=False))

    except Exception as e:
        print(json.dumps(to_jsonable({
            "error": True,
            "message": str(e),
        }), ensure_ascii=True))


if __name__ == "__main__":
    main()