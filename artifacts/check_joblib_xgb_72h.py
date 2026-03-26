#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""
check_joblib_xgb_72h.py

Mục đích:
- Kiểm tra 72 file joblib của mô hình XGBoost có load được hay không
- Kiểm tra model có nhận đúng feature đã train hay không
- Kiểm tra model có thể suy luận (predict) từ dòng cuối cùng hợp lệ của tập dữ liệu hay không
- Sinh ra file dự báo 72 giờ tương lai kể từ timestamp cuối cùng của dataset

Cách chạy:
    python check_joblib_xgb_72h.py

Hoặc chỉ định thư mục artifact:
    python check_joblib_xgb_72h.py --artifact-dir xgb_72h_artifacts

Kết quả chính:
- xgb_72h_artifacts/predictions/future_72h_from_last_timestamp.csv
- xgb_72h_artifacts/reports/check_joblib_xgb_72h_report.csv
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


def safe_to_datetime(series: pd.Series) -> pd.Series:
    return pd.to_datetime(series, errors="coerce")


def load_json(path: Path) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--artifact-dir",
        type=str,
        default="xgb_72h_artifacts",
        help="Thư mục artifact đã export từ notebook train",
    )
    args = parser.parse_args()

    artifact_dir = Path(args.artifact_dir)
    model_dir = artifact_dir / "models"
    pred_dir = artifact_dir / "predictions"
    report_dir = artifact_dir / "reports"
    input_dir = artifact_dir / "inputs"

    experiment_meta_path = report_dir / "experiment_metadata.json"
    seed_meta_path = input_dir / "forecast_seed_metadata.json"
    seed_csv_path = input_dir / "forecast_seed.csv"
    feature_table_path = input_dir / "forecast_feature_table.csv"

    print("=" * 90)
    print("CHECK JOBLIB XGB 72H")
    print("=" * 90)
    print(f"Artifact dir : {artifact_dir.resolve()}")

    required_paths = [
        model_dir,
        pred_dir,
        report_dir,
        input_dir,
        experiment_meta_path,
        seed_meta_path,
        seed_csv_path,
    ]
    missing_required = [str(p) for p in required_paths if not p.exists()]
    if missing_required:
        print("\n[ERROR] Thiếu các file/thư mục bắt buộc:")
        for p in missing_required:
            print(" -", p)
        return 1

    experiment_meta = load_json(experiment_meta_path)
    seed_meta = load_json(seed_meta_path)
    seed_df = pd.read_csv(seed_csv_path)

    time_col = experiment_meta.get("time_col", seed_meta.get("time_col", "timestamp"))
    base_target_col = experiment_meta.get("base_target_col", seed_meta.get("base_target_col", "total_consumption_mw"))
    feature_cols = experiment_meta.get("feature_cols") or seed_meta.get("feature_cols") or []
    horizons = seed_meta.get("horizons") or list(range(1, 73))

    if not feature_cols:
        print("[ERROR] Không tìm thấy feature_cols trong metadata.")
        return 1

    if seed_df.empty:
        print("[ERROR] forecast_seed.csv đang rỗng.")
        return 1

    if len(seed_df) != 1:
        print(f"[WARN] forecast_seed.csv có {len(seed_df)} dòng. Script sẽ dùng dòng cuối cùng.")
        seed_df = seed_df.tail(1).copy()

    if time_col not in seed_df.columns:
        print(f"[ERROR] forecast_seed.csv không có cột thời gian: {time_col}")
        return 1

    missing_seed_features = [c for c in feature_cols if c not in seed_df.columns]
    if missing_seed_features:
        print("[ERROR] forecast_seed.csv thiếu feature:")
        for c in missing_seed_features[:20]:
            print(" -", c)
        if len(missing_seed_features) > 20:
            print(f" ... và thêm {len(missing_seed_features) - 20} cột khác")
        return 1

    seed_df[time_col] = safe_to_datetime(seed_df[time_col])
    seed_timestamp = seed_df[time_col].iloc[0]
    if pd.isna(seed_timestamp):
        print(f"[ERROR] Không parse được seed timestamp từ cột {time_col}")
        return 1

    X_seed = seed_df[feature_cols].copy()

    # Ép numeric tối đa có thể
    for c in X_seed.columns:
        X_seed[c] = pd.to_numeric(X_seed[c], errors="coerce")

    if X_seed.isna().any().any():
        nan_cols = X_seed.columns[X_seed.isna().any()].tolist()
        print("[ERROR] Seed có NaN ở feature, không thể predict ổn định.")
        print("Các cột NaN đầu tiên:", nan_cols[:20])
        return 1

    # Dùng feature_table để gắn actual nếu target_time vẫn nằm trong dữ liệu lịch sử
    actual_lookup_df = None
    dataset_last_timestamp = None
    if feature_table_path.exists():
        try:
            feature_table_df = pd.read_csv(feature_table_path)
            if time_col in feature_table_df.columns:
                feature_table_df[time_col] = safe_to_datetime(feature_table_df[time_col])
                dataset_last_timestamp = feature_table_df[time_col].max()
                if base_target_col in feature_table_df.columns:
                    actual_lookup_df = (
                        feature_table_df[[time_col, base_target_col]]
                        .dropna()
                        .drop_duplicates(subset=[time_col], keep="last")
                        .rename(columns={time_col: "target_time", base_target_col: "actual_if_exists"})
                    )
        except Exception as e:
            print(f"[WARN] Không đọc được forecast_feature_table.csv để đối chiếu actual: {e}")

    print(f"Seed timestamp          : {seed_timestamp}")
    print(f"Số feature dùng predict : {len(feature_cols)}")
    if dataset_last_timestamp is not None:
        print(f"Last timestamp in data  : {dataset_last_timestamp}")

    rows = []
    missing_models = []
    load_fail_models = []
    predict_fail_models = []

    for h in horizons:
        model_path = model_dir / f"xgb_h{int(h):02d}.joblib"
        row = {
            "horizon": int(h),
            "model_file": str(model_path),
            "model_exists": model_path.exists(),
            "load_ok": False,
            "predict_ok": False,
            "seed_timestamp": seed_timestamp,
            "target_time": seed_timestamp + pd.Timedelta(hours=int(h)),
            "prediction": np.nan,
            "status": "",
            "n_features_in_model": np.nan,
            "n_features_in_seed": len(feature_cols),
            "feature_count_match": np.nan,
            "feature_names_match": np.nan,
            "actual_if_exists": np.nan,
            "is_true_future_beyond_dataset_end": np.nan,
            "note": "",
        }

        if not model_path.exists():
            row["status"] = "missing_model_file"
            row["note"] = "Không tìm thấy file joblib"
            missing_models.append(int(h))
            rows.append(row)
            continue

        try:
            model = joblib.load(model_path)
            row["load_ok"] = True
        except Exception as e:
            row["status"] = "load_failed"
            row["note"] = f"Load lỗi: {repr(e)}"
            load_fail_models.append(int(h))
            rows.append(row)
            continue

        n_features_in_model = getattr(model, "n_features_in_", np.nan)
        row["n_features_in_model"] = n_features_in_model
        if pd.notna(n_features_in_model):
            row["feature_count_match"] = int(n_features_in_model) == len(feature_cols)

        model_feature_names = getattr(model, "feature_names_in_", None)
        if model_feature_names is not None:
            model_feature_names = list(model_feature_names)
            row["feature_names_match"] = model_feature_names == list(feature_cols)
            X_input = X_seed.reindex(columns=model_feature_names)
        else:
            row["feature_names_match"] = np.nan
            X_input = X_seed.copy()

        try:
            pred = model.predict(X_input)
            if len(pred) != 1:
                raise ValueError(f"Model trả về {len(pred)} giá trị, kỳ vọng 1 giá trị")
            row["prediction"] = float(pred[0])
            row["predict_ok"] = True
            row["status"] = "ok"
        except Exception as e:
            row["status"] = "predict_failed"
            row["note"] = f"Predict lỗi: {repr(e)}"
            predict_fail_models.append(int(h))
            rows.append(row)
            continue

        rows.append(row)

    report_df = pd.DataFrame(rows).sort_values("horizon").reset_index(drop=True)

    if actual_lookup_df is not None and not actual_lookup_df.empty:
        report_df = report_df.merge(actual_lookup_df, on="target_time", how="left", suffixes=("", "_merged"))
        if "actual_if_exists_merged" in report_df.columns:
            report_df["actual_if_exists"] = report_df["actual_if_exists_merged"]
            report_df = report_df.drop(columns=["actual_if_exists_merged"])

    if dataset_last_timestamp is not None:
        report_df["is_true_future_beyond_dataset_end"] = report_df["target_time"] > dataset_last_timestamp

    pred_dir.mkdir(parents=True, exist_ok=True)
    report_dir.mkdir(parents=True, exist_ok=True)

    future_pred_path = pred_dir / "future_72h_from_last_timestamp.csv"
    report_path = report_dir / "check_joblib_xgb_72h_report.csv"

    future_cols = [
        "horizon",
        "seed_timestamp",
        "target_time",
        "prediction",
        "actual_if_exists",
        "is_true_future_beyond_dataset_end",
        "status",
    ]
    report_df[future_cols].to_csv(future_pred_path, index=False)
    report_df.to_csv(report_path, index=False)

    ok_count = int((report_df["status"] == "ok").sum())
    total_count = int(len(report_df))
    true_future_count = (
        int(report_df["is_true_future_beyond_dataset_end"].fillna(False).sum())
        if "is_true_future_beyond_dataset_end" in report_df.columns
        else 0
    )

    print("\n" + "=" * 90)
    print("TỔNG KẾT")
    print("=" * 90)
    print(f"Tổng số horizon                : {total_count}")
    print(f"Số model predict thành công    : {ok_count}")
    print(f"Số model thiếu file            : {len(missing_models)}")
    print(f"Số model load lỗi              : {len(load_fail_models)}")
    print(f"Số model predict lỗi           : {len(predict_fail_models)}")
    print(f"Số điểm là tương lai thực sự   : {true_future_count}")

    if missing_models:
        print("Missing models :", missing_models)
    if load_fail_models:
        print("Load failed    :", load_fail_models)
    if predict_fail_models:
        print("Predict failed :", predict_fail_models)

    if ok_count > 0:
        print("\n5 dòng dự báo đầu tiên:")
        ok_preview = report_df.loc[report_df["status"] == "ok", future_cols].head()
        print(ok_preview.to_string(index=False))

    print("\nĐã lưu:")
    print(" -", future_pred_path)
    print(" -", report_path)

    if dataset_last_timestamp is not None:
        if true_future_count == ok_count and ok_count > 0:
            print(
                "\nKẾT LUẬN: Các joblib đang tạo ra dự báo cho các target_time lớn hơn mốc thời gian cuối "
                "của dữ liệu lịch sử. Tức là chúng có thể sinh dự báo tương lai từ dòng cuối dataset."
            )
            print(
                "Lưu ý: vì đây là tương lai vượt khỏi dataset, cột actual_if_exists sẽ thường là NaN. "
                "Đó là bình thường, không phải lỗi."
            )
        elif ok_count > 0:
            print(
                "\nLưu ý: một phần target_time có thể vẫn nằm trong vùng dữ liệu lịch sử, "
                "nên script đã cố gắng gắn actual_if_exists nếu có."
            )
    else:
        print(
            "\nKhông xác định được mốc cuối dataset từ forecast_feature_table.csv, "
            "nhưng script vẫn đã kiểm tra được việc load + predict từ dòng seed cuối."
        )

    # Mã thoát khác 0 nếu có lỗi bất kỳ
    if ok_count != total_count:
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
