const { WEATHER_CSV_PATH } = require("../config/paths");
const { readCsv } = require("../utils/csvLoader");
const {
  round,
  pearsonCorrelation,
  average,
  max,
  isValidNumber,
} = require("../utils/stats");

const FACTOR_MAP = {
  temperature: "Temperature",
  humidity: "Humidity",
  precipitation: "Precipitation",
  wind: "Wind",
  windGust: "Wind Gust",
  cloudCover: "Cloud Cover",
  visibility: "Visibility",
  chanceOfSnow: "Chance of snow",
};

function normalizeRows(rows) {
  return rows
    .filter((row) => row.timestamp && isValidNumber(row.total_consumption_mw))
    .map((row) => ({
      timestamp: row.timestamp,
      load: row.total_consumption_mw,
      temperature: row["Temperature"],
      humidity: row["Humidity"],
      precipitation: row["Precipitation"],
      wind: row["Wind"],
      windGust: row["Wind Gust"],
      cloudCover: row["Cloud Cover"],
      visibility: row["Visibility"],
      chanceOfSnow: row["Chance of snow"],
      hour: row["hour"],
      isWeekend: row["is_weekend"],
      isHoliday: row["is_holiday"],
    }));
}

function getAllRows() {
  const raw = readCsv(WEATHER_CSV_PATH);
  return normalizeRows(raw);
}

function getOverview() {
  const rows = getAllRows();

  const latestRows = rows.slice(-240); // khoảng 10 ngày nếu dữ liệu theo giờ

  const series = latestRows.map((row) => ({
    timestamp: row.timestamp,
    load: row.load,
    temperature: row.temperature,
    humidity: row.humidity,
    precipitation: row.precipitation,
    wind: row.wind,
    windGust: row.windGust,
    cloudCover: row.cloudCover,
  }));

  const loadSeries = rows.map((r) => r.load);

  const correlations = Object.entries(FACTOR_MAP).map(([key, colName]) => {
    const factorSeries = rows.map((r) => r[key]);
    const corr = pearsonCorrelation(factorSeries, loadSeries);
    return {
      key,
      factor: colName,
      correlation: round(corr),
      absCorrelation: round(Math.abs(corr ?? 0)),
    };
  }).sort((a, b) => (b.absCorrelation ?? 0) - (a.absCorrelation ?? 0));

  const peakLoad = max(loadSeries);
  const avgTemperature = average(rows.map((r) => r.temperature));
  const avgHumidity = average(rows.map((r) => r.humidity));

  const strongest = correlations[0];

  return {
    kpis: {
      peakLoad: round(peakLoad, 2),
      avgTemperature: round(avgTemperature, 2),
      avgHumidity: round(avgHumidity, 2),
      strongestFactor: strongest?.factor ?? null,
      strongestCorrelation: strongest?.correlation ?? null,
    },
    series,
    correlations,
  };
}

function getScatter(factor = "temperature", limit = 1200) {
  const rows = getAllRows();
  const factorKey = FACTOR_MAP[factor] ? factor : "temperature";

  const points = rows
    .filter((row) => isValidNumber(row[factorKey]) && isValidNumber(row.load))
    .slice(-Number(limit))
    .map((row) => ({
      timestamp: row.timestamp,
      x: row[factorKey],
      y: row.load,
    }));

  return {
    factor,
    factorLabel: FACTOR_MAP[factorKey],
    points,
  };
}

function getGroupedAnalysis() {
  const rows = getAllRows();

  const byHour = Array.from({ length: 24 }, (_, hour) => {
    const subset = rows.filter((r) => r.hour === hour);
    return {
      hour,
      avgLoad: round(average(subset.map((r) => r.load)), 2),
      avgTemperature: round(average(subset.map((r) => r.temperature)), 2),
      avgHumidity: round(average(subset.map((r) => r.humidity)), 2),
    };
  });

  const weekendVsWeekday = [
    {
      label: "Ngày thường",
      avgLoad: round(
        average(rows.filter((r) => !r.isWeekend).map((r) => r.load)),
        2
      ),
    },
    {
      label: "Cuối tuần",
      avgLoad: round(
        average(rows.filter((r) => !!r.isWeekend).map((r) => r.load)),
        2
      ),
    },
  ];

  return {
    byHour,
    weekendVsWeekday,
  };
}

module.exports = {
  getOverview,
  getScatter,
  getGroupedAnalysis,
};