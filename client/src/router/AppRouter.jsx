import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import AuthLayout from "../layouts/AuthLayout";
import UserLayout from "../layouts/UserLayout";
import AdminLayout from "../layouts/AdminLayout";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import DashboardPage from "../pages/user/DashboardPage";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import FeatureImportancePage from "../components/FeatureImportancePage/FeatureImportancePage";
import { useAuth } from "../context/AuthContext";
import ForecastDashboardPage from "../pages/ForecastDashboardPage/ForecastDashboardPage"; //<--- nhìn vào đây
import WeatherImpactPage from "../pages/WeatherImpactPage";
import Forecast72hPage from "../pages/Forecast72hPage/Forecast72hPage";
function RootRedirect() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-center">
        <div className="card">
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/forecast-dashboard" element={<ForecastDashboardPage />} />
          <Route path="/feature-importance" element={<FeatureImportancePage />} />
          <Route path="/weather-impact" element={<WeatherImpactPage />} />
          <Route path="/forecast-72h" element={<Forecast72hPage />} />
          
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}