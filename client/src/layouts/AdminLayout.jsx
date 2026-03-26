import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar admin-sidebar">
        <h2>Admin Panel</h2>
        <nav className="nav-menu">
          <Link to="/admin">Dashboard</Link>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h3>Admin: {user?.fullName}</h3>
            <p>Email: {user?.email}</p>
          </div>
          <button className="btn btn-danger" onClick={handleLogout}>
            Đăng xuất
          </button>
        </header>

        <Outlet />
      </main>
    </div>
  );
}