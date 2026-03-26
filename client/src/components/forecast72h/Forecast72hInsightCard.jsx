function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value)));
}

export default function Forecast72hInsightCard({ forecast = [] }) {
  if (!forecast.length) {
    return (
      <section className="forecast72h-panel">
        <div className="forecast72h-panel-header">
          <h2>Nhận xét nhanh</h2>
        </div>
        <p>Chưa có dữ liệu forecast để phân tích.</p>
      </section>
    );
  }

  const maxPoint = forecast.reduce((best, cur) =>
    Number(cur?.prediction ?? -Infinity) > Number(best?.prediction ?? -Infinity)
      ? cur
      : best
  );

  const minPoint = forecast.reduce((best, cur) =>
    Number(cur?.prediction ?? Infinity) < Number(best?.prediction ?? Infinity)
      ? cur
      : best
  );

  const first = forecast[0];
  const last = forecast[forecast.length - 1];

  const trendText =
    Number(last?.prediction ?? 0) >= Number(first?.prediction ?? 0)
      ? "xu hướng tăng"
      : "xu hướng giảm";

  return (
    <section className="forecast72h-panel">
      <div className="forecast72h-panel-header">
        <h2>Nhận xét nhanh</h2>
      </div>

      <div className="forecast72h-insight-grid">
        <div className="insight-item">
          <span className="insight-title">Đỉnh phụ tải</span>
          <p>
            Dự báo cao nhất xuất hiện vào <strong>{maxPoint?.timestamp}</strong>,
            với giá trị khoảng <strong>{formatNumber(maxPoint?.prediction)}</strong>.
          </p>
        </div>

        <div className="insight-item">
          <span className="insight-title">Đáy phụ tải</span>
          <p>
            Dự báo thấp nhất xuất hiện vào <strong>{minPoint?.timestamp}</strong>,
            với giá trị khoảng <strong>{formatNumber(minPoint?.prediction)}</strong>.
          </p>
        </div>

        <div className="insight-item">
          <span className="insight-title">Xu hướng chung</span>
          <p>
            Trong 72 giờ tiếp theo, phụ tải điện có <strong>{trendText}</strong> theo
            thời gian dự báo.
          </p>
        </div>
      </div>
    </section>
  );
}