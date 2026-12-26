import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { AdminRoute } from "./components/AdminRoute";
import { StudentRoute } from "./components/StudentRoute";
import { DashboardPage } from "./pages/DashboardPage";
import { ChangePasswordPage } from "./pages/ChangePasswordPage";
import { AdminPanelPage } from "./pages/AdminPanelPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { AdminLayout } from "./components/AdminLayout";
import { StudentLayout } from "./components/StudentLayout";
import { AdminPasswordPolicyPage } from "./pages/AdminPasswordPolicyPage";
import { AdminSectionPage } from "./pages/AdminSectionPage";
import { AdminProfilePage } from "./pages/AdminProfilePage";
import { StudentSectionPage } from "./pages/StudentSectionPage";
import { AdminEducationPage } from "./pages/AdminEducationPage";
import { AdminSystemSettingsPage } from "./pages/AdminSystemSettingsPage";
import { AdminProgressPage } from "./pages/AdminProgressPage";
import { AdminCreateStudentPage } from "./pages/AdminCreateStudentPage";
import { AdminUserDetailPage } from "./pages/AdminUserDetailPage";
import { AdminSecurityPage } from "./pages/AdminSecurityPage";
import { AdminNotificationsPage } from "./pages/AdminNotificationsPage";
import { TestPage } from "./pages/TestPage";
import { AiChatPage } from "./pages/AiChatPage";

function App() {
  const { user, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          loading
            ? null
            : (
                <Navigate
                  to={
                    user
                      ? user.role === "admin"
                        ? "/admin"
                        : "/dashboard"
                      : "/login"
                  }
                  replace
                />
              )
        }
      />
      <Route
        path="/login"
        element={
          user ? (
            <Navigate
              to={user.role === "admin" ? "/admin" : "/dashboard"}
              replace
            />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route
        path="/register"
        element={
          user ? (
            <Navigate
              to={user.role === "admin" ? "/admin" : "/dashboard"}
              replace
            />
          ) : (
            <RegisterPage />
          )
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route
        path="/student/change-password"
        element={<ChangePasswordPage />}
      />
      <Route element={<StudentRoute />}>
        <Route element={<StudentLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/tests" element={<TestPage />} />
          <Route path="/ai-chat" element={<AiChatPage />} />
          <Route path="/lessons" element={<StudentSectionPage kind="lessons" />} />
          <Route path="/vocabulary" element={<StudentSectionPage kind="vocabulary" />} />
          <Route path="/grammar" element={<StudentSectionPage kind="grammar" />} />
          <Route path="/reading" element={<StudentSectionPage kind="reading" />} />
          <Route path="/listening" element={<StudentSectionPage kind="listening" />} />
          <Route path="/progress" element={<StudentSectionPage kind="progress" />} />
          <Route path="/profile" element={<StudentSectionPage kind="profile" />} />
        </Route>
      </Route>
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminPanelPage />} />
          <Route path="/admin/users" element={<AdminPanelPage />} />
          <Route path="/admin/users/create" element={<AdminCreateStudentPage />} />
          <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          <Route
            path="/admin/students"
            element={<Navigate to="/admin/users" replace />}
          />
          <Route
            path="/admin/students/new"
            element={<Navigate to="/admin/users/create" replace />}
          />
          <Route path="/admin/statistics" element={<AdminSectionPage kind="statistics" />} />
          <Route path="/admin/students/active" element={<AdminPanelPage initialStatus="active" />} />
          <Route path="/admin/students/inactive" element={<AdminPanelPage initialStatus="inactive" />} />
          <Route path="/admin/students/progress" element={<AdminProgressPage />} />
          <Route path="/admin/lessons" element={<AdminEducationPage kind="lessons" />} />
          <Route path="/admin/vocabulary" element={<AdminEducationPage kind="vocabulary" />} />
          <Route path="/admin/grammar" element={<AdminEducationPage kind="grammar" />} />
          <Route path="/admin/tests" element={<AdminEducationPage kind="tests" />} />
          <Route path="/admin/questions" element={<AdminEducationPage kind="questions" />} />
          <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
          <Route path="/admin/password-policy" element={<AdminPasswordPolicyPage />} />
          <Route path="/admin/settings" element={<AdminSystemSettingsPage />} />
          <Route path="/admin/profile" element={<AdminProfilePage />} />
          <Route path="/admin/security" element={<AdminSecurityPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
