import json
from pathlib import Path

import joblib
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
model = joblib.load(MODELS_DIR / "xgb_h01.joblib")

seed_cols = set(seed_df.columns.tolist())
model_cols = set(model.feature_names_in_.tolist())
meta_cols = set(meta["feature_cols"])

missing_in_seed = sorted(list(model_cols - seed_cols))
extra_in_seed = sorted(list(seed_cols - model_cols))
missing_in_meta = sorted(list(model_cols - meta_cols))
extra_in_meta = sorted(list(meta_cols - model_cols))

print("=" * 100)
print("NUM SEED COLUMNS:", len(seed_cols))
print("NUM MODEL FEATURES:", len(model_cols))
print("NUM META FEATURES:", len(meta_cols))
print("=" * 100)

print("MISSING IN SEED:")
print(missing_in_seed[:50])

print("\nEXTRA IN SEED:")
print(extra_in_seed[:50])

print("\nMISSING IN META:")
print(missing_in_meta[:50])

print("\nEXTRA IN META:")
print(extra_in_meta[:50])

print("\nFIRST 20 MODEL FEATURES:")
print(list(model.feature_names_in_)[:20])

print("\nFIRST 20 META FEATURES:")
print(meta["feature_cols"][:20])