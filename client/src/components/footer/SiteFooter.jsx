import {
  FaFacebookF,
  FaYoutube,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { SiZalo } from "react-icons/si";
import { MdArrowOutward } from "react-icons/md";
import "./SiteFooter.css";
import logo from "../../assets/logo.png";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__top">
        <div className="site-footer__brand">
          <div className="site-footer__brand-head">
            <img src={logo} alt="Energy Forecast Logo" className="site-footer__logo" />
            <div>
              <h3>Energy Forecast Demo</h3>
              <p>Hệ thống minh họa dự báo phụ tải điện bằng XGBoost</p>
            </div>
          </div>

          <p className="site-footer__brand-desc">
            Nền tảng trực quan hóa kết quả dự báo điện năng, hỗ trợ trình bày mô
            hình, dữ liệu dự báo và trải nghiệm người dùng theo phong cách website
            doanh nghiệp hiện đại.
          </p>
        </div>

        <div className="site-footer__links">
          <h4>Liên kết nhanh</h4>
          <ul>
            <li>
              <a href="#gioi-thieu">
                Giới thiệu <MdArrowOutward />
              </a>
            </li>
            <li>
              <a href="#tin-tuc">
                Tin tức <MdArrowOutward />
              </a>
            </li>
            <li>
              <a href="#tuyen-dung">
                Tuyển dụng <MdArrowOutward />
              </a>
            </li>
            <li>
              <a href="#lien-he">
                Liên hệ <MdArrowOutward />
              </a>
            </li>
          </ul>
        </div>

        <div className="site-footer__contact">
          <h4>Thông tin liên hệ</h4>
          <ul>
            <li>
              <span className="site-footer__icon"><FaMapMarkerAlt /></span>
              <span>Hà Nội, Việt Nam</span>
            </li>
            <li>
              <span className="site-footer__icon"><FaPhoneAlt /></span>
              <a href="tel:0969726655">0969 726 655</a>
            </li>
            <li>
              <span className="site-footer__icon"><FaEnvelope /></span>
              <a href="mailto:cuongmp40@gmail.com">cuongmp40@gmail.com</a>
            </li>
          </ul>
        </div>

        <div className="site-footer__social">
          <h4>Kết nối</h4>
          <p>Theo dõi các kênh thông tin và hỗ trợ trực tuyến.</p>

          <div className="site-footer__social-list">
            <a href="#facebook" aria-label="Facebook" className="site-footer__social-btn">
              <FaFacebookF />
            </a>
            <a href="#zalo" aria-label="Zalo" className="site-footer__social-btn">
              <SiZalo />
            </a>
            <a href="#youtube" aria-label="YouTube" className="site-footer__social-btn">
              <FaYoutube />
            </a>
          </div>

          <div className="site-footer__mini-card">
            <span>Ứng dụng khách hàng</span>
            <strong>EVNHANOI App</strong>
            <p>Tra cứu điện năng, hóa đơn và dịch vụ tiện ích.</p>
          </div>
        </div>
      </div>

      <div className="site-footer__divider" />

      <div className="site-footer__bottom">
        <p>© 2026 Energy Forecast Demo. All rights reserved.</p>
        <div className="site-footer__bottom-links">
          <a href="#privacy">Chính sách bảo mật</a>
          <a href="#terms">Điều khoản sử dụng</a>
          <a href="#support">Hỗ trợ khách hàng</a>
        </div>
      </div>
    </footer>
  );
}