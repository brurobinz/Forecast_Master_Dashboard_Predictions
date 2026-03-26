function formatMetric(value, digits = 3, suffix = "") {
  if (value == null || Number.isNaN(Number(value))) return "-";
  return `${Number(value).toFixed(digits)}${suffix}`;
}

const KPI_ITEMS = [
  { key: "rmse", label: "RMSE", suffix: "" },
  { key: "mae", label: "MAE", suffix: "" },
  { key: "r2", label: "R²", suffix: "" },
  { key: "mape", label: "MAPE", suffix: "%" },
  { key: "smape", label: "sMAPE", suffix: "%" },
];

export default function Forecast72hKpiCards({ kpis }) {
  return (
    <section className="forecast72h-kpi-grid">
      {KPI_ITEMS.map((item) => (
        <article className="forecast72h-kpi-card" key={item.key}>
          <span className="forecast72h-kpi-label">{item.label}</span>
          <strong className="forecast72h-kpi-value">
            {formatMetric(kpis?.[item.key], 3, item.suffix)}
          </strong>
        </article>
      ))}
    </section>
  );
}