import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getFeatureImportance } from "../../api/forecastApi";
import "./FeatureImportancePage.css";

function formatDecimal(value, digits = 4) {
  if (value == null || Number.isNaN(value)) return "-";
  return Number(value).toFixed(digits);
}

function translateFeatureName(feature) {
  if (!feature) return "-";
  const exactMap = {
  // ================= TIME =================
  hour: "Giờ trong ngày",
  day_of_week: "Ngày trong tuần",
  dayofweek: "Ngày trong tuần",
  day: "Ngày trong tháng",
  month: "Tháng",
  quarter: "Quý",
  week: "Tuần",
  weekofyear: "Tuần trong năm",
  dayofyear: "Ngày trong năm",

  is_weekend: "Cuối tuần",
  weekend: "Cuối tuần",
  is_holiday: "Ngày nghỉ / lễ",
  holiday: "Ngày nghỉ / lễ",

  is_monday: "Thứ 2",
  is_friday: "Thứ 6",
  is_saturday: "Thứ 7",
  is_sunday: "Chủ nhật",

  sin_hour: "Chu kỳ giờ (sin)",
  cos_hour: "Chu kỳ giờ (cos)",
  sin_dayofweek: "Chu kỳ tuần (sin)",
  cos_dayofweek: "Chu kỳ tuần (cos)",
  sin_month: "Chu kỳ tháng (sin)",
  cos_month: "Chu kỳ tháng (cos)",
  sin_dayofyear: "Chu kỳ năm (sin)",
  cos_dayofyear: "Chu kỳ năm (cos)",

  // ================= TARGET =================
  total_consumption_mw: "Công suất tiêu thụ (MW)",

  // ================= WEATHER =================
  temperature: "Nhiệt độ",
  temp: "Nhiệt độ",
  Temperature: "Nhiệt độ",
  humidity: "Độ ẩm",
  Humidity: "Độ ẩm",
  total_consumption_mw_roll_max_168:"Công suất cực đại trong 168 giờ",
  total_consumption_mw_roll_min_168:"Công suất cực tiểu trong 168 giờ",
  total_consumption_mw_roll_mean_168:"Công suất trung bình trong 168 giờ",
  precipitation: "Lượng mưa",
  wind: "Tốc độ gió",
  Wind: "Tốc độ gió",
  wind_speed: "Tốc độ gió",
  "wind gust": "Gió giật",
  wind_gust: "Gió giật",
  "wind degree": "Hướng gió (độ)",
  wind_degree: "Hướng gió (độ)",
  "wind direction": "Hướng gió",
  wind_direction: "Hướng gió",
  "cloud cover": "Độ che phủ mây",
  cloud_cover: "Độ che phủ mây",
  visibility: "Tầm nhìn",
  "chance of snow": "Khả năng có tuyết",
  rain_indicator: "Có mưa",

  // ================= ENCODED =================
  Weather_freq: "Tần suất thời tiết",
  "Wind Direction_freq": "Tần suất hướng gió",
  season_freq: "Tần suất mùa",
  
  // ================= LAG =================
  y_lag_1: "Phụ tải trễ 1 giờ",
  y_lag_24: "Phụ tải trễ 24 giờ",
  y_lag_168: "Phụ tải trễ 168 giờ",
  Precipitation: "Lượng mưa",
  Temperature_lag_1: "Nhiệt độ trễ 1 giờ",
  Temperature_lag_24: "Nhiệt độ trễ 24 giờ",
  Humidity_lag_1: "Độ ẩm trễ 1 giờ",
  Humidity_lag_24: "Độ ẩm trễ 24 giờ",
  Precipitation_lag_1: "Lượng mưa trễ 1 giờ",
  Precipitation_lag_24: "Lượng mưa trễ 24 giờ",
  Wind_lag_1: "Gió trễ 1 giờ",
  Wind_lag_24: "Gió trễ 24 giờ",
  "Cloud Cover_lag_1": "Mây trễ 1 giờ",
  "Cloud Cover_lag_24": "Mây trễ 24 giờ",
  "Cloud Cover": "Độ che phủ mây",
  Visibility_lag_1: "Tầm nhìn trễ 1 giờ",
  Visibility_lag_24: "Tầm nhìn trễ 24 giờ",

  // ================= ROLLING =================
  Temperature_roll_mean_24: "Nhiệt độ trung bình 24h",
  Temperature_roll_std_24: "Độ biến động nhiệt độ 24h",
  Humidity_roll_mean_24: "Độ ẩm trung bình 24h",
  Humidity_roll_std_24: "Độ biến động độ ẩm 24h",
  Precipitation_roll_mean_24: "Lượng mưa trung bình 24h",
  Precipitation_roll_std_24: "Độ biến động lượng mưa 24h",
  Wind_roll_mean_24: "Gió trung bình 24h",
  Wind_roll_std_24: "Độ biến động gió 24h",

  // ================= FEATURE ENGINEERING =================
  temp_sq: "Nhiệt độ bình phương",
  temp_humidity_interaction: "Tương tác nhiệt độ - độ ẩm",
  temp_is_weekend_interaction: "Nhiệt độ × cuối tuần",
  temp_is_holiday_interaction: "Nhiệt độ × ngày lễ",
  "Total Consumption Mw Diff 24": "Chênh lệch công suất tiêu thụ sau 24 giờ",
  "Wind Degree Lag 1": "Hướng gió (độ) trễ 1 giờ",
  "Total Consumption Mw Roll Max 6": "Công suất tiêu thụ cực đại trong 6 giờ",
  "Total Consumption Mw Pct Change 24": "Phần trăm thay đổi công suất tiêu thụ sau 24 giờ",
  "Total Consumption Mw Diff 168": "Chênh lệch công suất tiêu thụ sau 168 giờ",
  "Total Consumption Mw Roll Max 3": "Công suất tiêu thụ cực đại trong 3 giờ",
  "Wind Gust": "Gió giật",
  "Total Consumption Mw Pct Change 1": "Phần trăm thay đổi công suất tiêu thụ sau 1 giờ",
  "Total Consumption Mw Diff 1": "Chênh lệch công suất tiêu thụ sau 1 giờ",
  "Total Consumption Mw Roll Max 24": "Công suất tiêu thụ cực đại trong 24 giờ",
  "Chance Of Snow Lag 24": "Khả năng có tuyết trễ 24 giờ",
  "Chance Of Snow Lag 1": "Khả năng có tuyết trễ 1 giờ",
  total_consumption_mw_roll_min_72:"Công suất tiêu thụ cực tiểu trong 72 giờ",
  "Wind Gust_lag_1": "Gió giật trễ 1 giờ",
};

  if (exactMap[feature]) return exactMap[feature];

  const lagMatch = feature.match(/^total_consumption_mw_lag_(\d+)$/);
  if (lagMatch) {
    return `Phụ tải trễ ${lagMatch[1]} giờ`;
  }

  const rollingMeanMatch = feature.match(/^total_consumption_mw_roll(?:ing)?_mean_(\d+)$/);
  if (rollingMeanMatch) {
    return `Trung bình trượt ${rollingMeanMatch[1]} giờ`;
  }

  const rollingStdMatch = feature.match(/^total_consumption_mw_roll(?:ing)?_std_(\d+)$/);
  if (rollingStdMatch) {
    return `Độ lệch chuẩn trượt ${rollingStdMatch[1]} giờ`;
  }

  const ewmaMatch = feature.match(/^total_consumption_mw_ewm_(\d+)$/);
  if (ewmaMatch) {
    return `Trung bình lũy thừa ${ewmaMatch[1]} giờ`;
  }

  return feature
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FeatureImportancePage() {
  const [selectedHorizon, setSelectedHorizon] = useState("72h");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const data = await getFeatureImportance({ horizon: selectedHorizon });
        const nextRows = (data?.rows || []).map((item, index) => ({
          ...item,
          rank: index + 1,
          featureLabel: translateFeatureName(item.feature),
        }));

        setRows(nextRows);
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            "Không thể tải dữ liệu feature importance"
        );
        setRows([]);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [selectedHorizon]);

  const top10 = useMemo(() => rows.slice(0, 10), [rows]);

  const totalImportanceTop10 = useMemo(() => {
    return top10.reduce((sum, item) => sum + (Number(item.importance) || 0), 0);
  }, [top10]);

  const topFeature = useMemo(() => {
    return rows.length ? rows[0] : null;
  }, [rows]);

  const chartData = useMemo(() => {
    return [...top10].reverse();
  }, [top10]);

  return (
    <div className="feature-page">
      <section className="feature-hero">
        <div>
          <p className="feature-badge">Feature Importance</p>
          <h1>Tầm quan trọng của các biến</h1>
          <p className="feature-desc">
            Hiển thị các biến ảnh hưởng mạnh nhất đến mô hình XGBoost theo từng
            horizon dự báo. Dữ liệu được lấy từ file feature importance đã xuất
            sau quá trình huấn luyện.
          </p>
        </div>

        <div className="feature-filter-card">
          <label>Horizon</label>
          <select
            value={selectedHorizon}
            onChange={(e) => setSelectedHorizon(e.target.value)}
          >
            <option value="1h">1h</option>
            <option value="24h">24h</option>
            <option value="72h">72h</option>
          </select>
        </div>
      </section>

      {error ? <div className="feature-error">{error}</div> : null}

      <section className="feature-kpi-grid">
        <div className="feature-kpi-card">
          <p>Số lượng biến</p>
          <h3>{rows.length}</h3>
        </div>

        <div className="feature-kpi-card highlight">
          <p>Biến quan trọng nhất</p>
          <h3>{topFeature?.featureLabel || "-"}</h3>
        </div>

        <div className="feature-kpi-card">
          <p>Tổng importance Top 10</p>
          <h3>{formatDecimal(totalImportanceTop10, 4)}</h3>
        </div>
      </section>

      <section className="feature-panel">
        <div className="panel-header">
          <div>
            <h2>Top 10 Predictors</h2>
            <p>Các biến ảnh hưởng lớn nhất đến kết quả dự báo</p>
          </div>
        </div>

        <div className="feature-chart-wrap">
          {loading ? (
            <div className="feature-loading">Đang tải biểu đồ...</div>
          ) : (
            <ResponsiveContainer width="100%" height={460}>
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 80, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis
                  type="category"
                  dataKey="featureLabel"
                  width={220}
                  tick={{ fontSize: 13 }}
                />
                <Tooltip
                  formatter={(value) => [formatDecimal(value, 4), "Importance"]}
                />
                <Bar dataKey="importance" radius={[0, 10, 10, 0]}>
                  {chartData.map((_, index) => (
                    <Cell
                      key={index}
                      fill={
                        index === chartData.length - 1
                          ? "#dc2626"
                          : index >= chartData.length - 3
                          ? "#f97316"
                          : "#2563eb"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="feature-panel">
        <div className="panel-header">
          <div>
            <h2>Bảng chi tiết feature importance</h2>
            <p>Danh sách đầy đủ các biến và mức độ ảnh hưởng tương ứng</p>
          </div>
        </div>

        <div className="feature-table-wrap">
          <table className="feature-table">
            <thead>
              <tr>
                <th>Top</th>
                <th>Tên biến</th>
                <th>Tên tiếng Việt</th>
                <th>Importance</th>
                <th>Horizon</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.feature}-${row.rank}`}>
                  <td>{row.rank}</td>
                  <td>{row.feature}</td>
                  <td>{row.featureLabel}</td>
                  <td>{formatDecimal(row.importance, 6)}</td>
                  <td>{row.horizon}h</td>
                </tr>
              ))}

              {!rows.length && !loading && (
                <tr>
                  <td colSpan="5" className="empty-cell">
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