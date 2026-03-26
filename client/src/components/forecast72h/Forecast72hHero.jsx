export default function Forecast72hHero({ meta }) {
  return (
    <section className="forecast72h-hero">
      <div className="forecast72h-hero-content">
        <span className="forecast72h-badge">XGBoost · 72h Forecast</span>
        <h1>Dự báo phụ tải điện 72 giờ tiếp theo</h1>
        <p>
          Hệ thống sử dụng dòng dữ liệu cuối cùng trong tập dữ liệu đã xử lý để tạo
          dự báo phụ tải điện cho 72 giờ tiếp theo. Phần lịch sử hiển thị 48 giờ gần nhất.
        </p>
      </div>

      <div className="forecast72h-meta-card">
        <div className="meta-item">
          <span className="meta-label">Mô hình</span>
          <strong className="meta-value">{meta?.model || "XGBoost"}</strong>
        </div>

        <div className="meta-item">
          <span className="meta-label">Mốc cuối dữ liệu</span>
          <strong className="meta-value">
            {meta?.seedTimestamp || meta?.lastHistoricalTime || "-"}
          </strong>
        </div>

        <div className="meta-item">
          <span className="meta-label">Bắt đầu dự báo</span>
          <strong className="meta-value">{meta?.forecastStartTime || "-"}</strong>
        </div>

        <div className="meta-item">
          <span className="meta-label">Kết thúc dự báo</span>
          <strong className="meta-value">{meta?.forecastEndTime || "-"}</strong>
        </div>

        <div className="meta-item">
          <span className="meta-label">Chế độ dữ liệu</span>
          <strong className="meta-value">
            {meta?.dataMode === "end_of_dataset_seed_forecast"
              ? "Dự báo từ mốc cuối dataset"
              : meta?.dataMode || "-"}
          </strong>
        </div>
      </div>
    </section>
  );
}