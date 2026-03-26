const path = require("path");
const { PYTHON_DIR } = require("../config/paths");
const { runPythonScript } = require("./pythonRunner.service");

async function getNext72hForecast() {
  const scriptPath = path.join(PYTHON_DIR, "forecast_next_72h.py");
  const pythonResult = await runPythonScript(scriptPath);

  if (!pythonResult) {
    throw new Error("Python forecast returned empty result.");
  }

  if (pythonResult?.error) {
    throw new Error(pythonResult.message || "Python forecast failed.");
  }

  return {
    meta: {
      model: pythonResult.meta?.model || "XGBoost",
      horizonHours: 72,
      forecastType:
        pythonResult.meta?.forecastType || "direct_multi_horizon",
      dataMode:
        pythonResult.meta?.dataMode || "end_of_dataset_seed_forecast",
      seedTimestamp: pythonResult.meta?.seedTimestamp || null,
      lastHistoricalTime: pythonResult.meta?.seedTimestamp || null,
      forecastStartTime: pythonResult.meta?.forecastStartTime || null,
      forecastEndTime: pythonResult.meta?.forecastEndTime || null,
      featureCount: pythonResult.meta?.featureCount ?? null,
      negativeRawCount: pythonResult.meta?.negativeRawCount ?? 0,
      targetTransform: pythonResult.meta?.targetTransform || null,
      predictionInverseTransform:
        pythonResult.meta?.predictionInverseTransform || null,
      generatedAt: new Date().toISOString(),
    },
    kpis: {
      rmse: null,
      mae: null,
      r2: null,
      mape: null,
      smape: null,
    },
    history: Array.isArray(pythonResult.history) ? pythonResult.history : [],
    forecast: Array.isArray(pythonResult.forecast) ? pythonResult.forecast : [],
    debug:
      pythonResult.debug && typeof pythonResult.debug === "object"
        ? pythonResult.debug
        : {},
  };
}

module.exports = {
  getNext72hForecast,
};