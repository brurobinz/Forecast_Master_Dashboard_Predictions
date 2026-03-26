import json
from pathlib import Path

import pandas as pd

ROOT_DIR = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = ROOT_DIR / "artifacts_demo"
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

x = seed_df[feature_cols].copy().apply(pd.to_numeric, errors="coerce")

print("=" * 100)
print("SEED TIMESTAMP:", seed_df.loc[0, time_col])
print("=" * 100)

print("NA COUNT:", int(x.isna().sum().sum()))
print("\nTOP 30 FEATURE VALUES:")
for col in feature_cols[:30]:
    print(f"{col}: {x.iloc[0][col]}")