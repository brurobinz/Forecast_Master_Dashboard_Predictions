import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  getWeatherOverview,
  getWeatherScatter,
  getWeatherGrouped,
} from "../api/weatherImpactApi";
import "./WeatherImpactPage.css";

function formatNumber(value, digits = 2) {
  if (value == null || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: digits,
  }).format(value);
}

function normalizeSeries(data, keys) {
  if (!Array.isArray(data) || !data.length) return [];

  const ranges = keys.reduce((acc, key) => {
    const values = data
      .map((item) => item[key])
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    const min = Math.min(...values);
    const max = Math.max(...values);
    acc[key] = { min, max };
    return acc;
  }, {});

  return data.map((item) => {
    const next = { ...item };
    keys.forEach((key) => {
      const value = item[key];
      const range = ranges[key];
      if (
        typeof value === "number" &&
        Number.isFinite(value) &&
        range &&
        range.max !== range.min
      ) {
        next[`${key}Normalized`] = ((value - range.min) / (range.max - range.min)) * 100;
      } else {
        next[`${key}Normalized`] = 0;
      }
    });
    return next;
  });
}

function getTrendLine(points) {
  if (!Array.isArray(points) || points.length < 2) return [];

  const valid = points.filter(
    (p) =>
      typeof p.x === "number" &&
      Number.isFinite(p.x) &&
      typeof p.y === "number" &&
      Number.isFinite(p.y)
  );

  if (valid.length < 2) return [];

  const n = valid.length;
  const sumX = valid.reduce((s, p) => s + p.x, 0);
  const sumY = valid.reduce((s, p) => s + p.y, 0);
  const sumXY = valid.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = valid.reduce((s, p) => s + p.x * p.x, 0);

  const denominator = n * sumXX - sumX * sumX;
  if (!denominator) return [];

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  const xs = valid.map((p) => p.x);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);

  return [
    { x: minX, y: slope * minX + intercept },
    { x: maxX, y: slope * maxX + intercept },
  ];
}

function getCorrelationTone(value) {
  if (value == null || Number.isNaN(value)) {
    return { label: "Không xác định", className: "neutral" };
  }
  const abs = Math.abs(value);
  if (abs >= 0.7) return { label: "Rất mạnh", className: "strong" };
  if (abs >= 0.4) return { label: "Trung bình", className: "medium" };
  if (abs >= 0.2) return { label: "Yếu", className: "weak" };
  return { label: "Rất yếu", className: "neutral" };
}

function factorUnit(factor) {
  const unitMap = {
    temperature: "°C",
    humidity: "%",
    precipitation: "mm",
    wind: "km/h",
    windGust: "km/h",
    cloudCover: "%",
  };
  return unitMap[factor] || "";
}

const factorOptions = [
  { value: "temperature", label: "Nhiệt độ" },
  { value: "humidity", label: "Độ ẩm" },
  { value: "precipitation", label: "Lượng mưa" },
  { value: "wind", label: "Tốc độ gió" },
  { value: "windGust", label: "Gió giật" },
  { value: "cloudCover", label: "Mây che phủ" },
];

const chartColorMap = {
  temperature: "#f97316",
  humidity: "#16a34a",
  precipitation: "#0ea5e9",
  wind: "#7c3aed",
  windGust: "#dc2626",
  cloudCover: "#64748b",
};

function MetricTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="weather-tooltip">
      <div className="weather-tooltip-title">{label}</div>
      {payload.map((item) => (
        <div key={item.dataKey} className="weather-tooltip-row">
          <span>{item.name}</span>
          <strong>{formatNumber(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function WeatherImpactPage() {
  const [overview, setOverview] = useState(null);
  const [grouped, setGrouped] = useState(null);
  const [scatter, setScatter] = useState(null);
  const [factor, setFactor] = useState("temperature");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPage() {
      try {
        setLoading(true);
        const [overviewData, groupedData, scatterData] = await Promise.all([
          getWeatherOverview(),
          getWeatherGrouped(),
          getWeatherScatter("temperature"),
        ]);
        setOverview(overviewData);
        setGrouped(groupedData);
        setScatter(scatterData);
      } catch (error) {
        console.error("Load weather page error:", error);
      } finally {
        setLoading(false);
      }
    }
    loadPage();
  }, []);

  useEffect(() => {
    async function loadScatter() {
      try {
        const scatterData = await getWeatherScatter(factor);
        setScatter(scatterData);
      } catch (error) {
        console.error("Load scatter error:", error);
      }
    }
    loadScatter();
  }, [factor]);

  const trendData = useMemo(() => overview?.series ?? [], [overview]);
  const correlationData = useMemo(() => overview?.correlations ?? [], [overview]);
  const hourData = useMemo(() => grouped?.byHour ?? [], [grouped]);
  const weekendData = useMemo(() => grouped?.weekendVsWeekday ?? [], [grouped]);

  const normalizedTrendData = useMemo(() => {
    return normalizeSeries(trendData, ["load", factor]);
  }, [trendData, factor]);

  const scatterTrendLine = useMemo(() => {
    return getTrendLine(scatter?.points ?? []);
  }, [scatter]);

  const strongestPositive = useMemo(() => {
    return [...correlationData]
      .filter((item) => item.correlation != null && item.correlation > 0)
      .sort((a, b) => b.correlation - a.correlation)[0];
  }, [correlationData]);

  const strongestNegative = useMemo(() => {
    return [...correlationData]
      .filter((item) => item.correlation != null && item.correlation < 0)
      .sort((a, b) => a.correlation - b.correlation)[0];
  }, [correlationData]);

  const selectedFactorMeta = useMemo(() => {
    return factorOptions.find((item) => item.value === factor);
  }, [factor]);

  const selectedCorrelation = useMemo(() => {
    return correlationData.find((item) => item.key === factor) || null;
  }, [correlationData, factor]);

  const selectedTone = getCorrelationTone(selectedCorrelation?.correlation);

  if (loading) {
    return (
      <div className="weather-page">
        <div className="weather-loading">Đang tải dữ liệu phân tích thời tiết...</div>
      </div>
    );
  }

  return (
    <div className="weather-page">
      <section className="weather-hero">
        <div>
          <span className="weather-badge">Weather Analytics</span>
          <h1>Phân tích ảnh hưởng của thời tiết lên phụ tải điện</h1>
          <p>
            Dữ liệu được đọc trực tiếp từ file huấn luyện để đánh giá mối liên hệ
            giữa các yếu tố thời tiết và công suất tiêu thụ điện theo thời gian.
          </p>
        </div>

        <div className="weather-hero-side">
          <label htmlFor="factor-select">Yếu tố đang phân tích</label>
          <select
            id="factor-select"
            className="weather-select"
            value={factor}
            onChange={(e) => setFactor(e.target.value)}
          >
            {factorOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <div className={`weather-correlation-pill ${selectedTone.className}`}>
            Tương quan: {formatNumber(selectedCorrelation?.correlation)} · {selectedTone.label}
          </div>
        </div>
      </section>

      <section className="weather-kpis">
        <div className="weather-kpi-card">
          <span>Đỉnh phụ tải</span>
          <strong>{formatNumber(overview?.kpis?.peakLoad)} MW</strong>
          <p>Mức tiêu thụ cao nhất trong lịch sử.</p>
        </div>

        <div className="weather-kpi-card">
          <span>Nhiệt độ trung bình</span>
          <strong>{formatNumber(overview?.kpis?.avgTemperature)} °C</strong>
          <p>Phản ánh bối cảnh thời tiết chung của tập dữ liệu.</p>
        </div>

        <div className="weather-kpi-card">
          <span>Yếu tố tăng cùng phụ tải mạnh nhất</span>
          <strong>{strongestPositive?.factor || "-"}</strong>
          <p>Hệ số tương quan: {formatNumber(strongestPositive?.correlation)}</p>
        </div>

        <div className="weather-kpi-card">
          <span>Yếu tố giảm/ngược chiều rõ nhất</span>
          <strong>{strongestNegative?.factor || "-"}</strong>
          <p>Hệ số tương quan: {formatNumber(strongestNegative?.correlation)}</p>
        </div>
      </section>

      <section className="weather-insight-strip">
        <div className="weather-insight-box">
          <h3>Nhận định nhanh</h3>
          <p>
            {selectedFactorMeta?.label} đang có mức tương quan{" "}
            <strong>{selectedTone.label.toLowerCase()}</strong> với phụ tải điện.
            Đây là cơ sở để giải thích các giai đoạn tăng giảm phụ tải trong thực tế.
          </p>
        </div>
        <div className="weather-insight-box">
          <h3>Ý nghĩa khi demo</h3>
          <p>
            Trang này không chỉ hiển thị dự báo mà còn giúp giải thích{" "}
            <strong>vì sao phụ tải thay đổi</strong> dựa trên điều kiện thời tiết.
          </p>
        </div>
      </section>

      <div className="weather-grid two-cols">
        <section className="weather-card">
          <div className="weather-card-header">
            <h3>Xu hướng phụ tải và thời tiết theo thời gian</h3>
            <p>
              Quan sát biến động tăng giảm của phụ tải điện cùng{" "}
              {selectedFactorMeta?.label.toLowerCase()}.
            </p>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" hide />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<MetricTooltip />} />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="load"
                  name="Phụ tải điện"
                  stroke="#2563eb"
                  strokeWidth={2.8}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey={factor}
                  name={selectedFactorMeta?.label}
                  stroke={chartColorMap[factor]}
                  strokeWidth={2.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="weather-card">
          <div className="weather-card-header">
            <h3>So sánh chuẩn hóa xu hướng tăng giảm</h3>
            <p>
              Đưa phụ tải và {selectedFactorMeta?.label.toLowerCase()} về cùng thang 0–100
              để dễ nhìn mối quan hệ đồng biến hoặc nghịch biến.
            </p>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={340}>
              <AreaChart data={normalizedTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" hide />
                <YAxis domain={[0, 100]} />
                <Tooltip content={<MetricTooltip />} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="loadNormalized"
                  name="Phụ tải (chuẩn hóa)"
                  stroke="#2563eb"
                  fill="#93c5fd"
                  fillOpacity={0.35}
                />
                <Area
                  type="monotone"
                  dataKey={`${factor}Normalized`}
                  name={`${selectedFactorMeta?.label} (chuẩn hóa)`}
                  stroke={chartColorMap[factor]}
                  fill={chartColorMap[factor]}
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="weather-grid two-cols">
        <section className="weather-card">
          <div className="weather-card-header">
            <h3>Tương quan giữa các yếu tố thời tiết và phụ tải</h3>
            <p>
              Hệ số càng xa 0 thì ảnh hưởng tuyến tính càng rõ. Dấu dương là đồng
              biến, dấu âm là nghịch biến.
            </p>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={360}>
              <BarChart data={correlationData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[-1, 1]} />
                <YAxis type="category" dataKey="factor" width={135} />
                <Tooltip formatter={(v) => formatNumber(v)} />
                <ReferenceLine x={0} stroke="#94a3b8" />
                <Bar dataKey="correlation" name="Tương quan">
                  {correlationData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.correlation >= 0 ? "#7c3aed" : "#ef4444"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="weather-card">
          <div className="weather-card-header weather-card-row">
            <div>
              <h3>Scatter: {selectedFactorMeta?.label} và phụ tải</h3>
              <p>
                Dùng để nhìn rõ độ phân tán dữ liệu và xu hướng tác động thực tế.
              </p>
            </div>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={360}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={scatter?.factorLabel || "Yếu tố"}
                  unit={factorUnit(factor)}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Phụ tải điện"
                  unit=" MW"
                />
                <Tooltip formatter={(v) => formatNumber(v)} />
                <Scatter data={scatter?.points ?? []} fill={chartColorMap[factor]} />
                {scatterTrendLine.length > 0 && (
                  <Scatter
                    data={scatterTrendLine}
                    line={{ stroke: "#111827", strokeWidth: 2.5 }}
                    shape={() => null}
                  />
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="weather-chart-note">
            Đường xu hướng giúp nhìn rõ chiều tác động tổng quát giữa{" "}
            {selectedFactorMeta?.label.toLowerCase()} và phụ tải điện.
          </div>
        </section>
      </div>

      <div className="weather-grid two-cols">
        <section className="weather-card">
          <div className="weather-card-header">
            <h3>Phụ tải trung bình theo giờ</h3>
            <p>
              Giúp nhận diện khung giờ tăng tải và vai trò của nhiệt độ, độ ẩm trong ngày.
            </p>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={hourData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<MetricTooltip />} />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="avgLoad"
                  name="Phụ tải TB"
                  stroke="#2563eb"
                  strokeWidth={2.8}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgTemperature"
                  name="Nhiệt độ TB"
                  stroke="#f97316"
                  strokeWidth={2.4}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgHumidity"
                  name="Độ ẩm TB"
                  stroke="#16a34a"
                  strokeWidth={2.4}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="weather-card">
          <div className="weather-card-header">
            <h3>So sánh phụ tải trung bình: ngày thường và cuối tuần</h3>
            <p>
              Cho thấy hành vi tiêu thụ điện thay đổi theo loại ngày và lịch sinh hoạt.
            </p>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={weekendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip formatter={(v) => formatNumber(v)} />
                <Bar dataKey="avgLoad" name="Phụ tải trung bình" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}