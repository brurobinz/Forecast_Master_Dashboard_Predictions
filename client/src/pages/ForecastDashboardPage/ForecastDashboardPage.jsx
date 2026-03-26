import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getForecastData, getForecastSessions } from "../../api/forecastApi";
import "./ForecastDashboardPage.css";

function formatNumber(value) {
  if (value == null || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("vi-VN").format(Math.round(value));
}

function formatDecimal(value, digits = 2) {
  if (value == null || Number.isNaN(value)) return "-";
  return Number(value).toFixed(digits);
}

function formatHourLabel(value) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return `${String(dt.getHours()).padStart(2, "0")}:00`;
}

function formatFullDateTime(value) {
  if (!value) return "-";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dt);
}

function getLoadStatus(row, kpis) {
  if (!row || row.forecast == null) return "normal";

  if (row.forecast >= kpis.peakLoad * 0.9) return "peak";
  if (row.forecast >= kpis.avgLoad * 1.05) return "high";
  if (row.forecast <= kpis.minLoad * 1.1) return "low";
  return "normal";
}

function getLoadStatusLabel(status) {
  switch (status) {
    case "peak":
      return "Peak";
    case "high":
      return "High";
    case "low":
      return "Low";
    default:
      return "Normal";
  }
}
export default function ForecastDashboardPage() {
  const [selectedModel, setSelectedModel] = useState("xgb");
  const [selectedHorizon, setSelectedHorizon] = useState("24h");
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState("");
  const [forecastRows, setForecastRows] = useState([]);
  const [insights, setInsights] = useState([]);
  const [summary, setSummary] = useState({
    model: "XGBoost_72h",
    avg_RMSE: 0,
    avg_MAE: 0,
    avg_R2: 0,
    avg_MAPE: 0,
    avg_sMAPE: 0,
  });
  const [kpis, setKpis] = useState({
    avgLoad: 0,
    peakLoad: 0,
    minLoad: 0,
    peakTime: "-",
    mae: 0,
    avgResidual: 0,
    maxAbsResidual: 0,
  });
  const [loading, setLoading] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSessions() {
      try {
        setLoadingSessions(true);
        setError("");

        const data = await getForecastSessions({
          model: selectedModel,
          horizon: selectedHorizon,
        });

        const nextSessions = data?.sessions || [];
        setSessions(nextSessions);

        setSelectedSession((prev) => {
          if (prev && nextSessions.some((item) => item.value === prev)) {
            return prev;
          }
          return nextSessions.length ? nextSessions[0].value : "";
        });
      } catch (err) {
        setError(err?.response?.data?.message || "Không thể tải danh sách phiên dự báo");
        setSessions([]);
        setSelectedSession("");
      } finally {
        setLoadingSessions(false);
      }
    }

    loadSessions();
  }, [selectedModel, selectedHorizon]);

  useEffect(() => {
    if (!selectedSession) {
      setForecastRows([]);
      setInsights([]);
      return;
    }

    async function loadForecast() {
      try {
        setLoading(true);
        setError("");

        const data = await getForecastData({
          model: selectedModel,
          horizon: selectedHorizon,
          session: selectedSession,
        });

        const rows = (data?.rows || []).map((row) => ({
          ...row,
          residual:
            row.residual != null
              ? row.residual
              : row.actual != null && row.forecast != null
              ? row.actual - row.forecast
              : null,
        }));

        setForecastRows(rows);
        setInsights(data?.insights || []);
        setSummary(
          data?.summary || {
            model: "XGBoost_72h",
            avg_RMSE: 0,
            avg_MAE: 0,
            avg_R2: 0,
            avg_MAPE: 0,
            avg_sMAPE: 0,
          }
        );
        setKpis(
          data?.kpis || {
            avgLoad: 0,
            peakLoad: 0,
            minLoad: 0,
            peakTime: "-",
            mae: 0,
            avgResidual: 0,
            maxAbsResidual: 0,
          }
        );
      } catch (err) {
        setError(err?.response?.data?.message || "Không thể tải dữ liệu forecast");
        setForecastRows([]);
        setInsights([]);
      } finally {
        setLoading(false);
      }
    }

    loadForecast();
  }, [selectedModel, selectedHorizon, selectedSession]);

  const peakRow = useMemo(() => {
    if (!forecastRows.length) return null;
    return forecastRows.reduce((maxRow, row) =>
      row.forecast > maxRow.forecast ? row : maxRow
    );
  }, [forecastRows]);

  const chartData = useMemo(() => {
    return forecastRows.map((row) => ({
      ...row,
      displayTime: row.targetTime,
    }));
  }, [forecastRows]);

  const sessionSummary = useMemo(() => {
    if (!forecastRows.length) {
      return {
        startTime: "-",
        endTime: "-",
        totalPoints: 0,
      };
    }

    return {
      startTime: forecastRows[0]?.targetTime || "-",
      endTime: forecastRows[forecastRows.length - 1]?.targetTime || "-",
      totalPoints: forecastRows.length,
    };
  }, [forecastRows]);

  return (
    <div className="forecast-page">
      <section className="forecast-hero">
        <div>
          <p className="forecast-hero-badge">Forecast Dashboard</p>
          <h1>Bảng điều khiển dự báo phụ tải điện</h1>
          <p className="forecast-hero-desc">
            Hiển thị dữ liệu dự báo thực từ file CSV của mô hình XGBoost, cho phép
            lựa chọn horizon 24h hoặc 72h, theo dõi đỉnh tải, sai lệch dự báo và
            các chỉ số tổng hợp của mô hình.
          </p>
        </div>

        <div className="forecast-hero-side">
          <div className="forecast-mini-card">
            <span>Model mặc định</span>
            <strong>XGBoost</strong>
          </div>
          <div className="forecast-mini-card">
            <span>Horizon đang chọn</span>
            <strong>{selectedHorizon}</strong>
          </div>
          <div className="forecast-mini-card">
            <span>Số điểm hiển thị</span>
            <strong>{sessionSummary.totalPoints}</strong>
          </div>
        </div>
      </section>

      <section className="forecast-filter-card">
        <div className="filter-group">
          <label>Model</label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
          >
            <option value="xgb">XGBoost</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Horizon</label>
          <select
            value={selectedHorizon}
            onChange={(e) => setSelectedHorizon(e.target.value)}
          >
            <option value="24h">24h</option>
            <option value="72h">72h</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Ngày / Phiên dự báo</label>
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            disabled={loadingSessions || !sessions.length}
          >
            {sessions.map((session) => (
              <option key={session.value} value={session.value}>
                {session.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error ? <div className="forecast-error">{error}</div> : null}

      <section className="forecast-session-summary">
        <div className="forecast-session-card">
          <span>Bắt đầu phiên: </span>
          <strong>{formatFullDateTime(sessionSummary.startTime)}</strong>
        </div>
        <div className="forecast-session-card">
          <span>Kết thúc phiên: </span>
          <strong>{formatFullDateTime(sessionSummary.endTime)}</strong>
        </div>
        <div className="forecast-session-card">
          <span>Phiên được chọn: </span>
          <strong>{selectedSession || "-"}</strong>
        </div>
      </section>

      <section className="forecast-kpi-grid six-cols">
        <div className="forecast-kpi-card">
          <p>Phụ tải dự báo trung bình</p>
          <h3>{formatNumber(kpis.avgLoad)} MW</h3>
        </div>

        <div className="forecast-kpi-card">
          <p>Phụ tải cực đại</p>
          <h3>{formatNumber(kpis.peakLoad)} MW</h3>
        </div>

        <div className="forecast-kpi-card">
          <p>Phụ tải cực tiểu</p>
          <h3>{formatNumber(kpis.minLoad)} MW</h3>
        </div>

        <div className="forecast-kpi-card highlight">
          <p>Thời điểm đỉnh tải</p>
          <h3>{formatFullDateTime(kpis.peakTime)}</h3>
        </div>

        <div className="forecast-kpi-card">
          <p>MAE theo phiên</p>
          <h3>{formatDecimal(kpis.mae)} MW</h3>
        </div>

        <div className="forecast-kpi-card">
          <p>Residual trung bình</p>
          <h3>{formatDecimal(kpis.avgResidual)} MW</h3>
        </div>
      </section>

      <section className="forecast-summary-grid">
        <div className="forecast-panel">
          <div className="panel-header">
            <div>
              <h2>Chỉ số tổng hợp mô hình</h2>
            </div>
          </div>

          <div className="summary-metrics-grid">
            <div className="summary-metric-card">
              <span>Avg RMSE</span>
              <strong>{formatDecimal(summary.avg_RMSE)}</strong>
            </div>
            <div className="summary-metric-card">
              <span>Avg MAE</span>
              <strong>{formatDecimal(summary.avg_MAE)}</strong>
            </div>
            <div className="summary-metric-card">
              <span>Avg R²</span>
              <strong>{formatDecimal(summary.avg_R2, 4)}</strong>
            </div>
            <div className="summary-metric-card">
              <span>Avg MAPE</span>
              <strong>{formatDecimal(summary.avg_MAPE)}%</strong>
            </div>
            <div className="summary-metric-card">
              <span>Avg sMAPE</span>
              <strong>{formatDecimal(summary.avg_sMAPE)}%</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="forecast-panel insight-panel">
        <div className="panel-header">
          <div>
            <h2>Nhận định nhanh</h2>
            <p>Tóm tắt tự động từ dữ liệu dự báo hiện tại</p>
          </div>
        </div>

        <div className="insight-list">
          {insights.length ? (
            insights.map((text, index) => (
              <div key={index} className="insight-item">
                {text}
              </div>
            ))
          ) : (
            <div className="insight-item">Chưa có dữ liệu nhận định cho phiên hiện tại.</div>
          )}
        </div>
      </section>

      <section className="forecast-charts-stack">
        <div className="forecast-panel chart-panel">
          <div className="panel-header">
            <div>
              <h2>Thực tế và dự báo</h2>
              <p>So sánh trực tiếp phụ tải thực tế và phụ tải dự báo</p>
            </div>
          </div>

          <div className="chart-wrap">
            {loading ? (
              <div className="forecast-loading">Đang tải dữ liệu biểu đồ...</div>
            ) : (
              <ResponsiveContainer width="100%" height={420}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="displayTime"
                    tickFormatter={formatHourLabel}
                    minTickGap={24}
                  />
                  <YAxis />
                  <Tooltip
                    formatter={(value, name) => [
                      `${formatNumber(value)} MW`,
                      name,
                    ]}
                    labelFormatter={(label) => formatFullDateTime(label)}
                  />
                  <Legend />
                  <ReferenceLine
                    y={kpis.avgLoad}
                    stroke="#64748b"
                    strokeDasharray="4 4"
                    ifOverflow="extendDomain"
                    />

                    <Line
                    type="monotone"
                    dataKey="actual"
                    name="Actual"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={false}
                    />

                    <Line
                    type="monotone"
                    dataKey="forecast"
                    name="Forecast"
                    stroke="#f97316"
                    strokeWidth={3}
                    dot={false}
                    />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="forecast-panel chart-panel">
          <div className="panel-header">
            <div>
              <h2>Difference / Residual</h2>
              <p>Biểu đồ thể hiện rõ độ lệch giữa actual và forecast theo thời gian</p>
            </div>
          </div>

          <div className="chart-wrap">
            {loading ? (
              <div className="forecast-loading">Đang tải dữ liệu biểu đồ...</div>
            ) : (
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="displayTime"
                    tickFormatter={formatHourLabel}
                    minTickGap={24}
                  />
                  <YAxis />
                  <Tooltip
                    formatter={(value, name) => [
                      `${formatDecimal(value)} MW`,
                      name,
                    ]}
                    labelFormatter={(label) => formatFullDateTime(label)}
                  />
                  <Legend />
                  <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />

                    <Line
                    type="monotone"
                    dataKey="residual"
                    name="Residual = Actual - Forecast"
                    stroke="#ef4444"
                    strokeWidth={3}
                    dot={false}
                    />

                    <Line
                    type="monotone"
                    dataKey="absResidual"
                    name="Absolute Error"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                    />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      <section className="forecast-panel table-panel">
        <div className="panel-header">
          <div>
            <h2>Bảng forecast theo từng giờ</h2>
            <p>Danh sách chi tiết phụ tải dự báo, phụ tải thực tế và trạng thái tải</p>
          </div>
        </div>

        <div className="forecast-table-wrap">
          <table className="forecast-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Actual (MW)</th>
                <th>Forecast (MW)</th>
                <th>Residual</th>
                <th>Abs Error</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {forecastRows.map((row, index) => {
                const isPeak = peakRow?.targetTime === row.targetTime;
                const status = getLoadStatus(row, kpis);

                return (
                  <tr key={`${row.targetTime}-${index}`}>
                    <td>{formatFullDateTime(row.targetTime)}</td>
                    <td>{formatNumber(row.actual)}</td>
                    <td>{formatNumber(row.forecast)}</td>
                    <td
                      className={
                        row.residual > 0
                          ? "positive-residual"
                          : row.residual < 0
                          ? "negative-residual"
                          : ""
                      }
                    >
                      {formatDecimal(row.residual)}
                    </td>
                    <td>{formatDecimal(row.absResidual)}</td>
                    <td>
                      <span className={`status-badge ${status}`}>
                        {getLoadStatusLabel(status)}
                      </span>
                    </td>
                    <td>
                      {isPeak ? <span className="peak-badge">Peak Hour</span> : "-"}
                    </td>
                  </tr>
                );
              })}

              {!forecastRows.length && !loading && (
                <tr>
                  <td colSpan="7" className="empty-cell">
                    Không có dữ liệu để hiển thị
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}