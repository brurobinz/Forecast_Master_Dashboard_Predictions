import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd


# =========================================================
# CONFIG
# =========================================================
ROOT_DIR = Path(__file__).resolve().parents[3]  # sửa nếu cần
ARTIFACTS_DIR = ROOT_DIR / "artifacts"

MODELS_DIR = ARTIFACTS_DIR / "models"
INPUTS_DIR = ARTIFACTS_DIR / "inputs"
REPORTS_DIR = ARTIFACTS_DIR / "reports"

SEED_FILE = INPUTS_DIR / "forecast_seed.csv"
SEED_META_FILE = INPUTS_DIR / "forecast_seed_metadata.json"
FEATURE_TABLE_FILE = INPUTS_DIR / "forecast_feature_table.csv"
HISTORY_FILE = INPUTS_DIR / "last_48h_history.csv"

OUTPUT_DEBUG_CSV = REPORTS_DIR / "debug_negative_forecast_xgb_72h.csv"
OUTPUT_SUMMARY_JSON = REPORTS_DIR / "debug_negative_forecast_xgb_72h_summary.json"

NEGATIVE_THRESHOLD = 0.0
OUTLIER_Z_THRESHOLD = 4.0

IMPORTANT_FEATURE_KEYWORDS = [
    "lag_1",
    "lag_24",
    "lag_48",
    "lag_72",
    "lag_168",
    "roll_mean_24",
    "roll_mean_72",
    "roll_mean_168",
    "roll_std_24",
    "roll_std_72",
    "roll_std_168",
    "diff_1",
    "diff_24",
    "hour",
    "dayofweek",
    "month",
    "is_weekend",
    "Temperature",
    "Humidity",
    "Wind",
]


# =========================================================
# HELPERS
# =========================================================
def safe_float(x: Any):
    try:
        if pd.isna(x):
            return None
        return float(x)
    except Exception:
        return None


def load_json(path: Path):
    if not path.exists():
        raise FileNotFoundError(f"Không tìm thấy file JSON: {path}")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def resolve_model_path(horizon: int) -> Path:
    candidates = [
        MODELS_DIR / f"xgb_h{horizon:02d}.joblib",
        MODELS_DIR / f"xbg_h{horizon:02d}.joblib",
        MODELS_DIR / f"xgb_h{horizon}.joblib",
        MODELS_DIR / f"xbg_h{horizon}.joblib",
    ]
    for p in candidates:
        if p.exists():
            return p
    raise FileNotFoundError(
        f"Không tìm thấy model horizon={horizon}. Đã thử: {[str(x) for x in candidates]}"
    )


def load_seed_metadata():
    meta = load_json(SEED_META_FILE)
    required_keys = ["time_col", "base_target_col", "feature_cols"]
    missing = [k for k in required_keys if k not in meta]
    if missing:
        raise ValueError(f"forecast_seed_metadata.json thiếu khóa: {missing}")
    if not isinstance(meta["feature_cols"], list) or not meta["feature_cols"]:
        raise ValueError("feature_cols không hợp lệ trong forecast_seed_metadata.json")
    return meta


def load_seed_row(time_col: str, feature_cols: list[str]):
    if not SEED_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy seed file: {SEED_FILE}")

    seed_df = pd.read_csv(SEED_FILE)
    if len(seed_df) != 1:
        raise ValueError(f"forecast_seed.csv phải có đúng 1 dòng, hiện tại có {len(seed_df)} dòng")

    required_cols = [time_col] + feature_cols
    missing_cols = [c for c in required_cols if c not in seed_df.columns]
    if missing_cols:
        raise ValueError(f"forecast_seed.csv thiếu cột: {missing_cols}")

    seed_df[time_col] = pd.to_datetime(seed_df[time_col])
    seed_ts = seed_df.iloc[0][time_col]

    x_seed = seed_df[feature_cols].copy()
    for c in feature_cols:
        x_seed[c] = pd.to_numeric(x_seed[c], errors="coerce")

    return seed_ts, x_seed, seed_df


def load_feature_table():
    if not FEATURE_TABLE_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy feature table: {FEATURE_TABLE_FILE}")
    df = pd.read_csv(FEATURE_TABLE_FILE)
    return df


def load_history(time_col: str, base_target_col: str):
    if not HISTORY_FILE.exists():
        return pd.DataFrame()

    hist = pd.read_csv(HISTORY_FILE)
    missing = [c for c in [time_col, base_target_col] if c not in hist.columns]
    if missing:
        raise ValueError(f"last_48h_history.csv thiếu cột: {missing}")

    hist[time_col] = pd.to_datetime(hist[time_col])
    hist = hist.sort_values(time_col).reset_index(drop=True)
    return hist


def pick_important_features(all_features: list[str]) -> list[str]:
    picked = []
    for f in all_features:
        for kw in IMPORTANT_FEATURE_KEYWORDS:
            if kw == f or kw in f:
                picked.append(f)
                break
    # giữ thứ tự, bỏ trùng
    return list(dict.fromkeys(picked))


def align_features_for_model(model, x_seed: pd.DataFrame):
    if hasattr(model, "feature_names_in_"):
        expected = list(model.feature_names_in_)
        missing = [c for c in expected if c not in x_seed.columns]
        extra = [c for c in x_seed.columns if c not in expected]
        return x_seed[expected].copy(), expected, missing, extra
    else:
        return x_seed.copy(), list(x_seed.columns), [], []


def calc_feature_diagnostics(feature_table: pd.DataFrame, x_seed: pd.DataFrame, feature_cols: list[str]):
    rows = []

    numeric_table = feature_table.copy()
    for c in feature_cols:
        if c in numeric_table.columns:
            numeric_table[c] = pd.to_numeric(numeric_table[c], errors="coerce")

    seed_row = x_seed.iloc[0]

    for c in feature_cols:
        if c not in numeric_table.columns:
            rows.append({
                "feature": c,
                "seed_value": safe_float(seed_row.get(c)),
                "train_min": None,
                "train_max": None,
                "train_mean": None,
                "train_std": None,
                "is_nan": pd.isna(seed_row.get(c)),
                "below_train_min": None,
                "above_train_max": None,
                "zscore_abs": None,
                "is_outlier_z": None,
            })
            continue

        series = pd.to_numeric(numeric_table[c], errors="coerce").dropna()
        seed_val = pd.to_numeric(pd.Series([seed_row.get(c)]), errors="coerce").iloc[0]

        train_min = series.min() if len(series) else np.nan
        train_max = series.max() if len(series) else np.nan
        train_mean = series.mean() if len(series) else np.nan
        train_std = series.std(ddof=0) if len(series) else np.nan

        if pd.isna(seed_val) or pd.isna(train_mean) or pd.isna(train_std) or train_std == 0:
            z_abs = np.nan
        else:
            z_abs = abs((seed_val - train_mean) / train_std)

        rows.append({
            "feature": c,
            "seed_value": safe_float(seed_val),
            "train_min": safe_float(train_min),
            "train_max": safe_float(train_max),
            "train_mean": safe_float(train_mean),
            "train_std": safe_float(train_std),
            "is_nan": bool(pd.isna(seed_val)),
            "below_train_min": bool(seed_val < train_min) if pd.notna(seed_val) and pd.notna(train_min) else None,
            "above_train_max": bool(seed_val > train_max) if pd.notna(seed_val) and pd.notna(train_max) else None,
            "zscore_abs": safe_float(z_abs),
            "is_outlier_z": bool(z_abs > OUTLIER_Z_THRESHOLD) if pd.notna(z_abs) else None,
        })

    return pd.DataFrame(rows)


def get_model_importance(model, used_features: list[str], top_n: int = 15):
    if hasattr(model, "feature_importances_"):
        fi = pd.DataFrame({
            "feature": used_features,
            "importance": model.feature_importances_,
        }).sort_values("importance", ascending=False)
        return fi.head(top_n)
    return pd.DataFrame(columns=["feature", "importance"])


def try_load_metrics_for_horizon(h: int):
    # nếu bạn có file metrics theo kiểu khác thì sửa thêm ở đây
    possible_files = [
        REPORTS_DIR / "xgb_72h_test_metrics.csv",
        REPORTS_DIR / "xgb_test_metrics.csv",
    ]
    for p in possible_files:
        if p.exists():
            df = pd.read_csv(p)
            # cố gắng map horizon nếu có
            candidate_cols = ["horizon", "target", "label"]
            existing = [c for c in candidate_cols if c in df.columns]
            if "horizon" in df.columns:
                row = df[df["horizon"] == h]
                if not row.empty:
                    return row.iloc[0].to_dict()
    return {}


# =========================================================
# MAIN DEBUG
# =========================================================
def main():
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    meta = load_seed_metadata()
    time_col = meta["time_col"]
    base_target_col = meta["base_target_col"]
    meta_feature_cols = meta["feature_cols"]

    seed_ts, x_seed, seed_df = load_seed_row(time_col=time_col, feature_cols=meta_feature_cols)
    feature_table = load_feature_table()
    history_df = load_history(time_col=time_col, base_target_col=base_target_col)

    feature_diag_df = calc_feature_diagnostics(
        feature_table=feature_table,
        x_seed=x_seed,
        feature_cols=meta_feature_cols,
    )

    bad_feature_df = feature_diag_df[
        (feature_diag_df["is_nan"] == True) |
        (feature_diag_df["below_train_min"] == True) |
        (feature_diag_df["above_train_max"] == True) |
        (feature_diag_df["is_outlier_z"] == True)
    ].copy()

    important_features = pick_important_features(meta_feature_cols)
    important_feature_diag_df = feature_diag_df[feature_diag_df["feature"].isin(important_features)].copy()

    # Thống kê history
    history_summary = {}
    if not history_df.empty:
        hist_vals = pd.to_numeric(history_df[base_target_col], errors="coerce").dropna()
        if len(hist_vals):
            history_summary = {
                "history_count": int(len(hist_vals)),
                "history_min": safe_float(hist_vals.min()),
                "history_max": safe_float(hist_vals.max()),
                "history_mean": safe_float(hist_vals.mean()),
                "history_std": safe_float(hist_vals.std(ddof=0)),
                "last_actual": safe_float(hist_vals.iloc[-1]),
            }

    model_rows = []
    negative_model_details = []

    for h in range(1, 73):
        row = {
            "horizon": h,
            "model_exists": False,
            "model_file": None,
            "load_ok": False,
            "predict_ok": False,
            "n_features_in_model": None,
            "n_features_in_seed_meta": len(meta_feature_cols),
            "missing_features_for_model": None,
            "extra_features_in_seed": None,
            "raw_pred": None,
            "is_negative_raw": None,
            "target_time": None,
            "metrics_hint_rmse": None,
            "metrics_hint_mae": None,
            "metrics_hint_r2": None,
        }

        try:
            model_path = resolve_model_path(h)
            row["model_exists"] = True
            row["model_file"] = model_path.name

            model = joblib.load(model_path)
            row["load_ok"] = True

            x_input, used_features, missing, extra = align_features_for_model(model, x_seed)
            row["n_features_in_model"] = len(used_features)
            row["missing_features_for_model"] = ", ".join(missing) if missing else ""
            row["extra_features_in_seed"] = ", ".join(extra) if extra else ""

            if missing:
                raise ValueError(f"Thiếu feature cho model h={h}: {missing}")

            pred = float(model.predict(x_input)[0])
            row["raw_pred"] = pred
            row["is_negative_raw"] = bool(pred < NEGATIVE_THRESHOLD)
            row["predict_ok"] = True
            row["target_time"] = str(seed_ts + pd.Timedelta(hours=h))

            metric_hint = try_load_metrics_for_horizon(h)
            for k_src, k_dst in [("RMSE", "metrics_hint_rmse"), ("MAE", "metrics_hint_mae"), ("R2", "metrics_hint_r2")]:
                if k_src in metric_hint:
                    row[k_dst] = safe_float(metric_hint[k_src])

            if row["is_negative_raw"]:
                fi = get_model_importance(model, used_features, top_n=15)
                fi = fi.merge(
                    feature_diag_df[["feature", "seed_value", "train_min", "train_max", "zscore_abs",
                                     "below_train_min", "above_train_max", "is_outlier_z"]],
                    on="feature",
                    how="left",
                )
                fi["horizon"] = h
                negative_model_details.append(fi)

        except Exception as e:
            row["error"] = str(e)

        model_rows.append(row)

    model_diag_df = pd.DataFrame(model_rows)

    if negative_model_details:
        negative_feature_df = pd.concat(negative_model_details, ignore_index=True)
    else:
        negative_feature_df = pd.DataFrame()

    # Kết luận tự động sơ bộ
    n_total = len(model_diag_df)
    n_load_ok = int(model_diag_df["load_ok"].fillna(False).sum())
    n_predict_ok = int(model_diag_df["predict_ok"].fillna(False).sum())
    n_negative = int(model_diag_df["is_negative_raw"].fillna(False).sum())
    n_missing_feature_models = int(
        model_diag_df["missing_features_for_model"].fillna("").str.len().gt(0).sum()
    )
    n_bad_features = len(bad_feature_df)

    auto_conclusions = []

    if n_load_ok != 72:
        auto_conclusions.append(
            f"Có model không load được: load_ok={n_load_ok}/72. Trước tiên cần sửa file joblib hoặc đường dẫn."
        )

    if n_missing_feature_models > 0:
        auto_conclusions.append(
            f"Có mismatch feature giữa seed và model ở {n_missing_feature_models} horizon."
        )

    if n_predict_ok == 72 and n_negative == 0:
        auto_conclusions.append(
            "Tất cả model đều predict được và không có raw prediction âm."
        )

    if n_negative > 0 and n_bad_features > 0:
        auto_conclusions.append(
            "Có raw prediction âm và seed có feature bất thường/out-of-range. Khả năng cao lỗi nằm ở seed/input cuối hoặc phân phối cuối tập."
        )

    if n_negative > 0 and n_bad_features == 0:
        auto_conclusions.append(
            "Có raw prediction âm nhưng seed không lệch mạnh khỏi feature table. Khả năng cao do bản thân model direct multi-horizon chưa ổn định hoặc quality kém ở các horizon này."
        )

    if n_predict_ok < 72:
        auto_conclusions.append(
            "Có horizon predict lỗi. Cần đọc cột error trong file debug để xác định lỗi cụ thể."
        )

    # Ghi CSV chính
    model_diag_df.to_csv(OUTPUT_DEBUG_CSV, index=False)

    # Ghi thêm chi tiết feature
    feature_diag_path = REPORTS_DIR / "debug_seed_feature_diagnostics.csv"
    feature_diag_df.to_csv(feature_diag_path, index=False)

    important_feature_diag_path = REPORTS_DIR / "debug_seed_important_feature_diagnostics.csv"
    important_feature_diag_df.to_csv(important_feature_diag_path, index=False)

    if not negative_feature_df.empty:
        negative_feature_path = REPORTS_DIR / "debug_negative_models_top_features.csv"
        negative_feature_df.to_csv(negative_feature_path, index=False)
    else:
        negative_feature_path = None

    summary = {
        "seed_timestamp": str(seed_ts),
        "paths": {
            "models_dir": str(MODELS_DIR),
            "seed_file": str(SEED_FILE),
            "seed_meta_file": str(SEED_META_FILE),
            "feature_table_file": str(FEATURE_TABLE_FILE),
            "history_file": str(HISTORY_FILE),
            "output_debug_csv": str(OUTPUT_DEBUG_CSV),
            "feature_diag_csv": str(feature_diag_path),
            "important_feature_diag_csv": str(important_feature_diag_path),
            "negative_feature_diag_csv": str(negative_feature_path) if negative_feature_path else None,
        },
        "counts": {
            "total_models": n_total,
            "load_ok": n_load_ok,
            "predict_ok": n_predict_ok,
            "negative_raw_predictions": n_negative,
            "models_with_missing_features": n_missing_feature_models,
            "bad_seed_features": int(n_bad_features),
        },
        "history_summary": history_summary,
        "negative_horizons": model_diag_df.loc[
            model_diag_df["is_negative_raw"] == True, "horizon"
        ].tolist(),
        "top_bad_seed_features": bad_feature_df.sort_values(
            ["is_nan", "is_outlier_z", "zscore_abs"],
            ascending=[False, False, False]
        ).head(20).to_dict(orient="records"),
        "auto_conclusions": auto_conclusions,
    }

    with open(OUTPUT_SUMMARY_JSON, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)

    # In ra màn hình
    print("=" * 90)
    print("DEBUG XGBOOST 72H - TỔNG KẾT")
    print("=" * 90)
    print(f"Seed timestamp              : {seed_ts}")
    print(f"Load OK                     : {n_load_ok}/72")
    print(f"Predict OK                  : {n_predict_ok}/72")
    print(f"Raw prediction âm           : {n_negative}/72")
    print(f"Model mismatch feature      : {n_missing_feature_models}")
    print(f"Seed feature bất thường     : {n_bad_features}")
    print("-" * 90)

    if auto_conclusions:
        print("KẾT LUẬN SƠ BỘ:")
        for i, c in enumerate(auto_conclusions, 1):
            print(f"{i}. {c}")
    else:
        print("Chưa đủ dấu hiệu để kết luận tự động.")

    print("-" * 90)
    print("Đã lưu file:")
    print(f"- {OUTPUT_DEBUG_CSV}")
    print(f"- {feature_diag_path}")
    print(f"- {important_feature_diag_path}")
    if negative_feature_path:
        print(f"- {negative_feature_path}")
    print(f"- {OUTPUT_SUMMARY_JSON}")
    print("=" * 90)


if __name__ == "__main__":
    main()