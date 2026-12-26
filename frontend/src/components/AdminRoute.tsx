import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Spinner } from "./Spinner";

export function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="loading-screen">
        <Spinner />
        <p>Yetki kontrol ediliyor...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
