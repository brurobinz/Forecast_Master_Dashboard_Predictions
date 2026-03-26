const path = require("path");
const { readCsvFile } = require("../utils/csv");
const { getNext72hForecast } = require("../services/forecast72h.service");

function normalizeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function getPredictionFileNameByHorizon(horizon) {
  const fileMap = {
    "24h": "xgb_24h_predictions_long.csv",
    "72h": "xgb_72h_predictions_long.csv",
  };

  const fileName = fileMap[horizon];
  if (!fileName) {
    throw new Error("Horizon không hợp lệ. Chỉ hỗ trợ 24h hoặc 72h.");
  }

  return fileName;
}

function getSummaryFileNameByHorizon(horizon) {
  const fileMap = {
    "24h": "xgb_24h_summary.csv",
    "72h": "xgb_72h_summary.csv",
  };

  const fileName = fileMap[horizon];
  if (!fileName) {
    throw new Error("Horizon không hợp lệ. Chỉ hỗ trợ 24h hoặc 72h.");
  }

  return fileName;
}

function getFeatureImportanceFileNameByHorizon(horizon) {
  const fileMap = {
    "1h": "xgb_h01_feature_importance.csv",
    "24h": "xgb_h24_feature_importance.csv",
    "72h": "xgb_h72_feature_importance.csv",
  };

  const fileName = fileMap[horizon];
  if (!fileName) {
    throw new Error("Horizon không hợp lệ. Chỉ hỗ trợ 1h, 24h hoặc 72h.");
  }

  return fileName;
}

function getPredictionsLongFilePath(horizon) {
  return path.join(
    __dirname,
    "../../../artifacts/predictions",
    getPredictionFileNameByHorizon(horizon)
  );
}

function getSummaryFilePath(horizon) {
  return path.join(
    __dirname,
    "../../../artifacts/reports",
    getSummaryFileNameByHorizon(horizon)
  );
}

function getFeatureImportanceFilePath(horizon) {
  return path.join(
    __dirname,
    "../../../artifacts/reports",
    getFeatureImportanceFileNameByHorizon(horizon)
  );
}

function getHorizonLimit(horizon) {
  if (horizon === "24h") return 24;
  if (horizon === "72h") return 72;
  throw new Error("Horizon không hợp lệ. Chỉ hỗ trợ 24h hoặc 72h.");
}

function buildSessions(rows) {
  const uniqueTs = [...new Set(rows.map((row) => row.ts).filter(Boolean))];

  return uniqueTs
    .sort((a, b) => new Date(b) - new Date(a))
    .map((ts) => ({
      value: ts,
      label: `Phiên dự báo ${ts}`,
    }));
}

function buildKpis(rows) {
  if (!rows.length) {
    return {
      avgLoad: 0,
      peakLoad: 0,
      minLoad: 0,
      peakTime: "-",
      mae: 0,
      avgResidual: 0,
      maxAbsResidual: 0,
    };
  }

  const forecasts = rows.map((row) => row.forecast).filter((v) => v != null);
  const absResiduals = rows
    .map((row) =>
      row.actual != null && row.forecast != null
        ? Math.abs(row.actual - row.forecast)
        : null
    )
    .filter((v) => v != null);

  const signedResiduals = rows
    .map((row) =>
      row.actual != null && row.forecast != null
        ? row.actual - row.forecast
        : null
    )
    .filter((v) => v != null);

  if (!forecasts.length) {
    return {
      avgLoad: 0,
      peakLoad: 0,
      minLoad: 0,
      peakTime: "-",
      mae: 0,
      avgResidual: 0,
      maxAbsResidual: 0,
    };
  }

  const avgLoad =
    forecasts.reduce((sum, value) => sum + value, 0) / forecasts.length;

  const peakLoad = Math.max(...forecasts);
  const minLoad = Math.min(...forecasts);
  const peakItem = rows.find((row) => row.forecast === peakLoad);

  const mae = absResiduals.length
    ? absResiduals.reduce((sum, value) => sum + value, 0) / absResiduals.length
    : 0;

  const avgResidual = signedResiduals.length
    ? signedResiduals.reduce((sum, value) => sum + value, 0) /
      signedResiduals.length
    : 0;

  const maxAbsResidual = absResiduals.length ? Math.max(...absResiduals) : 0;

  return {
    avgLoad,
    peakLoad,
    minLoad,
    peakTime: peakItem?.targetTime || "-",
    mae,
    avgResidual,
    maxAbsResidual,
  };
}

function buildInsights(rows, kpis) {
  if (!rows.length) return [];

  const peakItem = rows.find((row) => row.targetTime === kpis.peakTime);

  const maxErrorRow = rows.reduce((maxRow, row) => {
    const currentError =
      row.actual != null && row.forecast != null
        ? Math.abs(row.actual - row.forecast)
        : -1;

    const maxError =
      maxRow.actual != null && maxRow.forecast != null
        ? Math.abs(maxRow.actual - maxRow.forecast)
        : -1;

    return currentError > maxError ? row : maxRow;
  }, rows[0]);

  const trendText =
    rows.length >= 2
      ? rows[rows.length - 1].forecast > rows[0].forecast
        ? "Phụ tải dự báo có xu hướng tăng về cuối phiên."
        : "Phụ tải dự báo có xu hướng giảm về cuối phiên."
      : "Chưa đủ dữ liệu để xác định xu hướng.";

  return [
    `Đỉnh tải dự báo xuất hiện tại ${peakItem?.targetTime || "-"}.`,
    `Phụ tải dự báo trung bình trong phiên là ${Math.round(kpis.avgLoad)} MW.`,
    `Sai lệch lớn nhất xuất hiện tại ${maxErrorRow?.targetTime || "-"}.`,
    trendText,
  ];
}

async function readSummaryMetrics(horizon) {
  const filePath = getSummaryFilePath(horizon);
  const rawRows = await readCsvFile(filePath);

  if (!rawRows.length) {
    return {
      model: `XGBoost_${horizon}`,
      avg_RMSE: 0,
      avg_MAE: 0,
      avg_R2: 0,
      avg_MAPE: 0,
      avg_sMAPE: 0,
    };
  }

  const row = rawRows[0];

  return {
    model: row.model || `XGBoost_${horizon}`,
    avg_RMSE: normalizeNumber(row.avg_RMSE),
    avg_MAE: normalizeNumber(row.avg_MAE),
    avg_R2: normalizeNumber(row.avg_R2),
    avg_MAPE: normalizeNumber(row["avg_MAPE(%)"] ?? row.avg_MAPE),
    avg_sMAPE: normalizeNumber(row["avg_sMAPE(%)"] ?? row.avg_sMAPE),
  };
}

async function getForecastSessions(req, res) {
  try {
    const { horizon = "24h" } = req.query;
    const filePath = getPredictionsLongFilePath(horizon);
    const rawRows = await readCsvFile(filePath);

    const rows = rawRows.map((row) => ({
      ts: row.ts,
    }));

    const sessions = buildSessions(rows);

    return res.status(200).json({
      model: "XGBoost",
      horizon,
      sessions,
    });
  } catch (error) {
    console.error("getForecastSessions error:", error);
    return res.status(500).json({
      message: error.message || "Không thể đọc danh sách phiên dự báo",
    });
  }
}

async function getForecastData(req, res) {
  try {
    const { horizon = "24h", session } = req.query;
    const horizonLimit = getHorizonLimit(horizon);
    const filePath = getPredictionsLongFilePath(horizon);

    const rawRows = await readCsvFile(filePath);

    let rows = rawRows.map((row) => {
      const actual = normalizeNumber(row.actual);
      const forecast = normalizeNumber(row.prediction);

      return {
        ts: row.ts,
        horizon: normalizeNumber(row.horizon),
        label: row.label,
        actual,
        forecast,
        targetTime: row.target_time,
        residual:
          actual != null && forecast != null ? actual - forecast : null,
        absResidual:
          actual != null && forecast != null
            ? Math.abs(actual - forecast)
            : null,
      };
    });

    rows = rows.filter(
      (row) => row.horizon != null && row.horizon <= horizonLimit
    );

    if (session) {
      rows = rows.filter((row) => row.ts === session);
    }

    rows = rows.sort((a, b) => new Date(a.targetTime) - new Date(b.targetTime));

    const kpis = buildKpis(rows);
    const insights = buildInsights(rows, kpis);
    const summary = await readSummaryMetrics(horizon);

    return res.status(200).json({
      model: "XGBoost",
      horizon,
      session: session || null,
      kpis,
      insights,
      summary,
      rows,
    });
  } catch (error) {
    console.error("getForecastData error:", error);
    return res.status(500).json({
      message: error.message || "Không thể đọc dữ liệu forecast",
    });
  }
}

async function getFeatureImportance(req, res) {
  try {
    const { horizon = "72h" } = req.query;
    const filePath = getFeatureImportanceFilePath(horizon);

    const rawRows = await readCsvFile(filePath);

    const rows = rawRows
      .map((row) => ({
        feature: row.feature || "",
        importance: normalizeNumber(row.importance) || 0,
        horizon:
          normalizeNumber(row.horizon) ||
          normalizeNumber(horizon.replace("h", "")),
      }))
      .filter((row) => row.feature)
      .sort((a, b) => b.importance - a.importance);

    return res.status(200).json({
      model: "XGBoost",
      horizon,
      rows,
    });
  } catch (error) {
    console.error("getFeatureImportance error:", error);
    return res.status(500).json({
      message: error.message || "Không thể đọc dữ liệu feature importance",
    });
  }
}

async function getNext72hForecastController(req, res) {
  try {
    const data = await getNext72hForecast();

    return res.status(200).json({
      success: true,
      message: "Lấy dự báo 72h thành công",
      data,
    });
  } catch (error) {
    console.error("getNext72hForecastController:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy dự báo 72h",
      error: error.message,
    });
  }
}

module.exports = {
  getForecastSessions,
  getForecastData,
  getFeatureImportance,
  getNext72hForecastController,
};