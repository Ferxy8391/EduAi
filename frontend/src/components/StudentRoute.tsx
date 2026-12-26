import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Spinner } from "./Spinner";

export function StudentRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="loading-screen">
        <Spinner />
        <p>Oturum kontrol ediliyor...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "user") {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
