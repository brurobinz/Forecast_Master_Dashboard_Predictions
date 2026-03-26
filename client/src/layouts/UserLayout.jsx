import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./UserLayout.css";

export default function UserLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>Danh mục</h2>
          <p>Hệ thống dự báo phụ tải</p>
        </div>

        <nav className="nav-menu">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Trang chủ
          </NavLink>

          <NavLink
            to="/forecast-dashboard"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Chỉ số dự báo quá khứ
          </NavLink>

          <NavLink
            to="/feature-importance"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Các yếu tố ảnh hưởng
          </NavLink>
          <NavLink
            to="/weather-impact"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Phân tích thời tiết
          </NavLink>
          <NavLink
            to="/forecast-72h"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            Dự báo ngắn hạn
          </NavLink>
        </nav>
        
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-user">
            <h3>Xin chào, {user?.fullName}</h3>
            <p>Vai trò: {user?.role}</p>
          </div>

          <button className="btn btn-danger" onClick={handleLogout}>
            Đăng xuất
          </button>
        </header>

        <div className="page-body">
          <Outlet />
        </div>
      </main>
    </div>
  );
}