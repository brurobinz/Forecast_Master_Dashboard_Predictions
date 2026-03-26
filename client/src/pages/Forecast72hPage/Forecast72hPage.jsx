import { useEffect, useState } from "react";
import { getForecast72h } from "../../api/forecastApi";
import Forecast72hHero from "../../components/forecast72h/Forecast72hHero";
import Forecast72hKpiCards from "../../components/forecast72h/Forecast72hKpiCards";
import Forecast72hInsightCard from "../../components/forecast72h/Forecast72hInsightCard";
import Forecast72hChart from "../../components/forecast72h/Forecast72hChart";
import Forecast72hTable from "../../components/forecast72h/Forecast72hTable";
import "./Forecast72hPage.css";

export default function Forecast72hPage() {
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function fetchForecast72h() {
      try {
        setLoading(true);
        setErrorMessage("");

        const body = await getForecast72h();

        if (!body?.success) {
          throw new Error(body?.message || "Không lấy được dữ liệu dự báo 72h.");
        }

        if (mounted) {
          setPayload(body.data);
        }
      } catch (error) {
        console.error("Forecast72hPage error:", error);

        if (mounted) {
          setErrorMessage(
            error?.response?.data?.message ||
              error?.message ||
              "Có lỗi xảy ra khi tải dữ liệu dự báo 72h."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchForecast72h();

    return () => {
      mounted = false;
    };
  }, []);

  const meta = payload?.meta || {};
  const kpis = payload?.kpis || {};
  const history = payload?.history || [];
  const forecast = payload?.forecast || [];

  return (
    <div className="forecast72h-page">
      <Forecast72hHero meta={meta} />

      {loading && (
        <div className="forecast72h-state-card">
          <div className="forecast72h-loader" />
          <p>Đang tải dữ liệu dự báo 72h...</p>
        </div>
      )}

      {!loading && errorMessage && (
        <div className="forecast72h-state-card error">
          <h3>Không thể tải dữ liệu</h3>
          <p>{errorMessage}</p>
        </div>
      )}

      {!loading && !errorMessage && (
        <>
          <div className="forecast72h-note-card">
            <strong>Lưu ý demo:</strong> Dự báo đã được ổn định hóa để tránh
            giá trị âm/đứt gãy quá mạnh ở giai đoạn đầu, đồng thời hiển thị vùng
            uncertainty nhằm hỗ trợ trực quan khi trình bày.
          </div>

          <Forecast72hKpiCards kpis={kpis} />
          <Forecast72hInsightCard forecast={forecast} />
          <Forecast72hChart history={history} forecast={forecast} meta={meta} />
          <Forecast72hTable forecast={forecast} />
        </>
      )}
    </div>
  );
}