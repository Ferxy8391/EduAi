import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "./AppShell";

const adminSections = [
  {
    title: "Genel",
    items: [
      { label: "Genel Bakış", to: "/admin", icon: "⌂" },
      { label: "İstatistikler", to: "/admin/statistics", icon: "▥" }
    ]
  },
  {
    title: "Öğrenci Yönetimi",
    items: [
      { label: "Öğrenci Listesi", to: "/admin/users", icon: "◎" },
      { label: "Yeni Öğrenci Oluştur", to: "/admin/users/create", icon: "+" },
      { label: "Öğrenci Gelişimleri", to: "/admin/students/progress", icon: "↗" }
    ]
  },
  {
    title: "Eğitim Yönetimi",
    items: [
      { label: "Ders Yönetimi", to: "/admin/lessons", icon: "▤" },
      { label: "Kelime Yönetimi", to: "/admin/vocabulary", icon: "A" },
      { label: "Gramer Yönetimi", to: "/admin/grammar", icon: "ƒ" },
      { label: "Test Yönetimi", to: "/admin/tests", icon: "✓" },
      { label: "Soru Bankası", to: "/admin/questions", icon: "?" }
    ]
  },
  {
    title: "Sistem Yönetimi",
    items: [
      { label: "Bildirimler", to: "/admin/notifications", icon: "!" },
      { label: "Şifre Politikaları", to: "/admin/password-policy", icon: "⚿" },
      { label: "Sistem Ayarları", to: "/admin/settings", icon: "⚙" },
    ]
  },
  {
    title: "Hesap",
    items: [
      { label: "Admin Profilim", to: "/admin/profile", icon: "◉" },
      { label: "Güvenlik ve Şifre", to: "/admin/security", icon: "⚿" }
    ]
  }
];

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <AppShell
      title="Yönetici Paneli"
      sections={adminSections}
      onLogout={() => void handleLogout()}
    >
      <Outlet />
    </AppShell>
  );
}
