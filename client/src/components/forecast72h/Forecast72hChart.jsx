import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value)));
}

function buildChartData(history = [], forecast = []) {
  const historyRows = history.map((item) => ({
    timestamp: item.timestamp,
    actual: item.actual,
    forecast: null,
    lower: null,
    upper: null,
    type: "history",
  }));

  if (!history.length) {
    return historyRows;
  }

  const lastHistory = history[history.length - 1];

  const bridgeRow = {
    timestamp: lastHistory.timestamp,
    actual: lastHistory.actual,
    forecast: lastHistory.actual,
    lower: lastHistory.actual,
    upper: lastHistory.actual,
    type: "bridge",
  };

  const forecastRows = forecast.map((item) => ({
    timestamp: item.timestamp,
    actual: null,
    forecast: item.prediction,
    lower: item.lower ?? null,
    upper: item.upper ?? null,
    type: "forecast",
  }));

  return [...historyRows, bridgeRow, ...forecastRows];
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const actualPoint = payload.find((item) => item.dataKey === "actual");
  const forecastPoint = payload.find((item) => item.dataKey === "forecast");
  const lowerPoint = payload.find((item) => item.dataKey === "lower");
  const upperPoint = payload.find((item) => item.dataKey === "upper");

  return (
    <div className="forecast72h-tooltip">
      <p className="forecast72h-tooltip-time">{label}</p>

      {actualPoint?.value != null && (
        <p>
          Lịch sử: <strong>{formatNumber(actualPoint.value)}</strong>
        </p>
      )}

      {forecastPoint?.value != null && (
        <p>
          Dự báo: <strong>{formatNumber(forecastPoint.value)}</strong>
        </p>
      )}

      {lowerPoint?.value != null && upperPoint?.value != null && (
        <p>
          Dải uncertainty:{" "}
          <strong>
            {formatNumber(lowerPoint.value)} - {formatNumber(upperPoint.value)}
          </strong>
        </p>
      )}
    </div>
  );
}

export default function Forecast72hChart({ history = [], forecast = [], meta }) {
  const chartData = buildChartData(history, forecast);

  return (
    <section className="forecast72h-panel">
      <div className="forecast72h-panel-header">
        <div>
          <h2>Biểu đồ lịch sử và dự báo</h2>
          <p>
            Đường dự báo được nối liền từ điểm cuối dữ liệu lịch sử và hiển thị kèm
            vùng uncertainty để quan sát mức dao động dự kiến.
          </p>
        </div>
      </div>

      <div className="forecast72h-chart-wrap">
        <ResponsiveContainer width="100%" height={460}>
          <ComposedChart
            data={chartData}
            margin={{ top: 20, right: 24, left: 0, bottom: 10 }}
          >
            <defs>
              <linearGradient id="historyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>

              <linearGradient id="forecastBandFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.04} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" tick={{ fontSize: 12 }} minTickGap={28} />
            <YAxis tickFormatter={formatNumber} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {meta?.forecastStartTime && (
              <ReferenceLine
                x={meta.forecastStartTime}
                stroke="#f59e0b"
                strokeDasharray="6 6"
                label="Bắt đầu dự báo"
              />
            )}

            <Area
              type="monotone"
              dataKey="actual"
              name="Lịch sử"
              stroke="#2563eb"
              fill="url(#historyFill)"
              strokeWidth={3}
              dot={false}
              isAnimationActive
              animationDuration={700}
            />

            <Area
              type="monotone"
              dataKey="upper"
              name="Biên trên"
              stroke="none"
              fill="url(#forecastBandFill)"
              connectNulls
              isAnimationActive
              animationDuration={1100}
            />

            <Area
              type="monotone"
              dataKey="lower"
              name="Biên dưới"
              stroke="none"
              fill="#ffffff"
              connectNulls
              isAnimationActive
              animationDuration={1100}
            />

            <Line
              type="monotone"
              dataKey="forecast"
              name="Dự báo 72h"
              stroke="#ef4444"
              strokeWidth={3}
              strokeDasharray="8 6"
              dot={false}
              connectNulls
              isAnimationActive
              animationDuration={1200}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}