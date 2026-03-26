import pandas as pd
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = ROOT_DIR / "artifacts_demo"
PRED_DIR = ARTIFACTS_DIR / "predictions"

for h in [1, 6, 12, 24, 48, 72]:
    path = PRED_DIR / f"xgb_h{h:02d}_predictions.csv"
    if not path.exists():
        print(f"Missing: {path}")
        continue

    df = pd.read_csv(path)
    print("\n" + "=" * 100)
    print(f"HORIZON {h}")
    print(df.head(5))

    if "actual" in df.columns and "prediction" in df.columns:
        print("actual min/max/mean:",
              df["actual"].min(), df["actual"].max(), df["actual"].mean())
        print("pred   min/max/mean:",
              df["prediction"].min(), df["prediction"].max(), df["prediction"].mean())