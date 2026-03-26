function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value)));
}

export default function Forecast72hTable({ forecast = [] }) {
  return (
    <section className="forecast72h-panel">
      <div className="forecast72h-panel-header">
        <div>
          <h2>Bảng dự báo 72 giờ tiếp theo</h2>
          <p>Danh sách chi tiết các mốc dự báo kể từ thời điểm cuối dữ liệu.</p>
        </div>
      </div>

      <div className="forecast72h-table-wrap">
        <table className="forecast72h-table">
          <thead>
            <tr>
              <th>Horizon</th>
              <th>Thời gian</th>
              <th>Ngày</th>
              <th>Giờ</th>
              <th>Phụ tải dự báo</th>
              <th>Raw</th>
              <th>Trạng thái</th>
            </tr>
          </thead>

          <tbody>
            {forecast.map((row) => (
              <tr key={row.hourIndex}>
                <td>+{row.hourIndex}h</td>
                <td>{row.timestamp}</td>
                <td>{row.date}</td>
                <td>{row.hourLabel}</td>
                <td>{formatNumber(row.prediction)}</td>
                <td>{formatNumber(row.rawPrediction)}</td>
                <td>
                  <span
                    className={`forecast72h-status-badge ${
                      row.isPeakHour ? "peak" : "normal"
                    }`}
                  >
                    {row.isPeakHour ? "Cao điểm" : "Bình thường"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}