import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "./AppShell";

const studentSections = [
  {
    title: "Öğrenme",
    items: [
      { label: "Ana Sayfa", to: "/dashboard", icon: "⌂" },
      { label: "Derslerim", to: "/lessons", icon: "▤" },
      { label: "Kelime Öğren", to: "/vocabulary", icon: "A" },
      { label: "Gramer", to: "/grammar", icon: "ƒ" },
      { label: "Okuma", to: "/reading", icon: "◫" },
      { label: "Dinleme", to: "/listening", icon: "♪" }
    ]
  },
  {
    title: "Gelişim",
    items: [
      { label: "AI Öğretmen", to: "/ai-chat", icon: "✦" },
      { label: "Testlerim", to: "/tests", icon: "✓" },
      { label: "İlerlemem", to: "/progress", icon: "↗" },
      { label: "Profil ve Ayarlar", to: "/profile", icon: "◉" }
    ]
  }
];

export function StudentLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <AppShell
      title="Öğrenci Paneli"
      sections={studentSections}
      onLogout={() => void handleLogout()}
    >
      <Outlet />
    </AppShell>
  );
}
