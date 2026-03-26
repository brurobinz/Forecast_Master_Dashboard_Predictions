import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "./DashboardPage.css";
import FeaturedNewsSection from "../../components/news/FeaturedNewsSection";
import ContactQuickSection from "../../components/contact/ContactQuickSection";
import SiteFooter from "../../components/footer/SiteFooter";
import logo from "../../assets/logo.png";
import banner1 from "../../assets/banner1.jpg";
import banner2 from "../../assets/banner2.jpg";
import banner3 from "../../assets/banner3.jpg";
import banner4 from "../../assets/banner4.jpg";
import banner5 from "../../assets/banner5.jpg";
import banner6 from "../../assets/banner6.jpg";

export default function DashboardPage() {
  const { user } = useAuth();
  const banners = [banner1, banner2, banner3, banner4, banner5, banner6];
  const [currentIndex, setCurrentIndex] = useState(0);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
    }, 4500);

    return () => clearInterval(timer);
  }, [banners.length]);

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-header__inner">
          <div className="dashboard-brand">
            <img src={logo} alt="Logo" className="dashboard-brand__logo" />
            <div className="dashboard-brand__text">
              <h1>Energy Forecast</h1>
              <p>Xin chào, {user?.fullName}</p>
            </div>
          </div>

          <nav className="dashboard-nav">
            <a href="#gioi-thieu">Giới thiệu</a>
            <a href="#cong-bo-thong-tin">Công bố thông tin</a>
            <a href="#cham-soc-khach-hang">Chăm sóc khách hàng</a>
            <a href="#tin-tuc">Tin tức</a>
            <a href="#tuyen-dung">Tuyển dụng</a>
            <a href="#lien-he">Liên hệ</a>
          </nav>
        </div>
      </header>

      <section className="dashboard-hero">
        <img
          src={banners[currentIndex]}
          alt={`Banner ${currentIndex + 1}`}
          className="dashboard-hero__image"
        />

        <div className="dashboard-hero__overlay" />

        <div className="dashboard-hero__content">
          <span className="dashboard-hero__badge">XGBoost 24h Forecasting</span>
          <h2>Hệ thống dự báo phụ tải điện trực quan và hiện đại</h2>
          <p>
            Nền tảng minh họa kết quả dự báo điện năng với giao diện trực quan,
            hỗ trợ theo dõi mô hình, báo cáo và dữ liệu dự báo một cách chuyên nghiệp.
          </p>
        </div>

        <button
          className="dashboard-hero__arrow dashboard-hero__arrow--left"
          onClick={handlePrev}
          aria-label="Ảnh trước"
        >
          <FaChevronLeft />
        </button>

        <button
          className="dashboard-hero__arrow dashboard-hero__arrow--right"
          onClick={handleNext}
          aria-label="Ảnh tiếp theo"
        >
          <FaChevronRight />
        </button>

        <div className="dashboard-hero__dots">
          {banners.map((_, index) => (
            <button
              key={index}
              type="button"
              className={`dashboard-hero__dot ${
                index === currentIndex ? "is-active" : ""
              }`}
              onClick={() => setCurrentIndex(index)}
              aria-label={`Chuyển tới ảnh ${index + 1}`}
            />
          ))}
        </div>
      </section>
      <FeaturedNewsSection />
      <ContactQuickSection />
      <SiteFooter />
    </div>
  );
}