import { useAuth } from "../../context/AuthContext";

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="page-section">
      <h1>Admin Dashboard</h1>
      <p className="muted">
        Xin chào {user?.fullName}. Đây là khu vực quản trị.
      </p>

      <div className="grid-3">
        <div className="card stat-card">
          <h3>Quyền truy cập</h3>
          <p>Administrator</p>
        </div>

        <div className="card stat-card">
          <h3>Email</h3>
          <p>{user?.email}</p>
        </div>

        <div className="card stat-card">
          <h3>Role</h3>
          <p>{user?.role}</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: "20px" }}>
        <h3>Kế hoạch phase sau</h3>
        <p>
          Ta sẽ bổ sung trang quản lý user, model, báo cáo và prediction logs.
        </p>
      </div>
    </div>
  );
}