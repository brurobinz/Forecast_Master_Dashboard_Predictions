import { Outlet, Link } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <div className="brand-badge">Logo</div>
        <h1>Energy Forecast Demo</h1>
        <p>
          Hệ thống minh họa dự báo phụ tải điện ngắn hạn.
        </p>
        <Link className="ghost-link" to="/login">
          Đi tới đăng nhập
        </Link>
      </div>

      <div className="auth-panel">
        <Outlet />
      </div>
    </div>
  );
}