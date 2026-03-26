const fs = require("fs");
const path = require("path");
const Papa = require("papaparse");

const CSV_PATH = path.join(__dirname, "../../../artifacts/df_fe_24h_multistep.csv");
// Nếu bạn vẫn để file trong artifacts ở root project thì dùng:
// const CSV_PATH = path.join(__dirname, "../../../artifacts/df_fe_24h_multistep.csv");

function isValidNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function average(values) {
  const valid = values.filter(isValidNumber);
  if (!valid.length) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

function max(values) {
  const valid = values.filter(isValidNumber);
  if (!valid.length) return null;
  return Math.max(...valid);
}

function pearsonCorrelation(x, y) {
  const pairs = [];
  const n = Math.min(x.length, y.length);

  for (let i = 0; i < n; i += 1) {
    if (isValidNumber(x[i]) && isValidNumber(y[i])) {
      pairs.push([x[i], y[i]]);
    }
  }

  if (pairs.length < 2) return null;

  const xs = pairs.map((p) => p[0]);
  const ys = pairs.map((p) => p[1]);

  const meanX = average(xs);
  const meanY = average(ys);

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < pairs.length; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denominator = Math.sqrt(denomX * denomY);
  if (!denominator) return null;

  return numerator / denominator;
}

function safeNumber(row, key) {
  const value = row[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function loadWeatherCsv() {
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`Không tìm thấy file CSV tại: ${CSV_PATH}`);
  }

  const csvText = fs.readFileSync(CSV_PATH, "utf8");
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });

  if (parsed.errors?.length) {
    console.error("CSV parse errors:", parsed.errors.slice(0, 5));
  }

  return parsed.data;
}

function normalizeRows(rows) {
  return rows
    .filter((row) => row.timestamp && isValidNumber(row.total_consumption_mw))
    .map((row) => ({
      timestamp: row.timestamp,
      load: safeNumber(row, "total_consumption_mw"),
      temperature: safeNumber(row, "Temperature"),
      humidity: safeNumber(row, "Humidity"),
      precipitation: safeNumber(row, "Precipitation"),
      wind: safeNumber(row, "Wind"),
      windGust: safeNumber(row, "Wind Gust"),
      windDegree: safeNumber(row, "Wind Degree"),
      cloudCover: safeNumber(row, "Cloud Cover"),
      visibility: safeNumber(row, "Visibility"),
      chanceOfSnow: safeNumber(row, "Chance of snow"),
      hour: safeNumber(row, "hour"),
      isWeekend: row.is_weekend === 1 || row.is_weekend === true,
      isHoliday: row.is_holiday === 1 || row.is_holiday === true,
    }));
}

function getAllRows() {
  const rawRows = loadWeatherCsv();
  return normalizeRows(rawRows);
}

function getOverviewData() {
  const rows = getAllRows();
  const series = rows.slice(-240); // khoảng 10 ngày gần nhất nếu dữ liệu theo giờ

  const loadSeries = rows.map((r) => r.load);

  const factorDefs = [
    { key: "temperature", label: "Nhiệt độ" },
    { key: "humidity", label: "Độ ẩm" },
    { key: "precipitation", label: "Lượng mưa" },
    { key: "wind", label: "Tốc độ gió" },
    { key: "windGust", label: "Gió giật" },
    { key: "windDegree", label: "Hướng gió (độ)" },
    { key: "cloudCover", label: "Mây che phủ" },
    { key: "visibility", label: "Tầm nhìn" },
    { key: "chanceOfSnow", label: "Khả năng có tuyết" },
  ];

  const correlations = factorDefs
    .map((factor) => {
      const factorSeries = rows.map((r) => r[factor.key]);
      const corr = pearsonCorrelation(factorSeries, loadSeries);
      return {
        key: factor.key,
        factor: factor.label,
        correlation: round(corr),
        absCorrelation: round(Math.abs(corr ?? 0)),
      };
    })
    .sort((a, b) => (b.absCorrelation ?? 0) - (a.absCorrelation ?? 0));

  const strongest = correlations[0];

  return {
    kpis: {
      peakLoad: round(max(loadSeries), 2),
      avgTemperature: round(average(rows.map((r) => r.temperature)), 2),
      avgHumidity: round(average(rows.map((r) => r.humidity)), 2),
      strongestFactor: strongest?.factor ?? null,
      strongestCorrelation: strongest?.correlation ?? null,
    },
    series: series.map((row) => ({
      timestamp: row.timestamp,
      load: row.load,
      temperature: row.temperature,
      humidity: row.humidity,
      precipitation: row.precipitation,
      wind: row.wind,
      windGust: row.windGust,
      cloudCover: row.cloudCover,
    })),
    correlations,
  };
}

function getScatterData(factor = "temperature", limit = 1500) {
  const rows = getAllRows();

  const validFactors = {
    temperature: "Nhiệt độ",
    humidity: "Độ ẩm",
    precipitation: "Lượng mưa",
    wind: "Tốc độ gió",
    windGust: "Gió giật",
    windDegree: "Hướng gió (độ)",
    cloudCover: "Mây che phủ",
    visibility: "Tầm nhìn",
    chanceOfSnow: "Khả năng có tuyết",
  };

  const selectedFactor = validFactors[factor] ? factor : "temperature";

  const points = rows
    .filter((row) => isValidNumber(row[selectedFactor]) && isValidNumber(row.load))
    .slice(-Number(limit))
    .map((row) => ({
      timestamp: row.timestamp,
      x: row[selectedFactor],
      y: row.load,
    }));

  return {
    factor: selectedFactor,
    factorLabel: validFactors[selectedFactor],
    points,
  };
}

function getGroupedData() {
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
        average(rows.filter((r) => r.isWeekend).map((r) => r.load)),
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
  getOverviewData,
  getScatterData,
  getGroupedData,
};