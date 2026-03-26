import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = ROOT_DIR / "artifacts_demo"
MODELS_DIR = ARTIFACTS_DIR / "models"
INPUTS_DIR = ARTIFACTS_DIR / "inputs"

SEED_FILE = INPUTS_DIR / "forecast_seed.csv"
SEED_META_FILE = INPUTS_DIR / "forecast_seed_metadata.json"


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


meta = load_json(SEED_META_FILE)
seed_df = pd.read_csv(SEED_FILE)

time_col = meta["time_col"]
feature_cols = meta["feature_cols"]
target_transform = meta.get("target_transform", "log1p")

seed_ts = pd.to_datetime(seed_df.loc[0, time_col])
x = seed_df[feature_cols].copy().apply(pd.to_numeric, errors="coerce")

print("=" * 100)
print("SEED TIMESTAMP:", seed_ts)
print("=" * 100)

for h in [1, 2, 3, 4, 5, 6, 12, 24, 48, 72]:
    model_path = MODELS_DIR / f"xgb_h{h:02d}.joblib"
    model = joblib.load(model_path)

    x_input = x[list(model.feature_names_in_)].copy()
    raw = float(model.predict(x_input)[0])

    if target_transform == "log1p":
        pred = float(np.expm1(raw))
    else:
        pred = raw

    pred = max(pred, 0.0)

    print(
        f"H={h:02d} | raw_model_output={raw:.6f} | pred_after_inverse={pred:.3f}"
    )