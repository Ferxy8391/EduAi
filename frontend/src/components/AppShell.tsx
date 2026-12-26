import { useState, type PropsWithChildren } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarItem {
  label: string;
  to: string;
  icon: string;
}

interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

interface AppShellProps {
  title: string;
  sections: SidebarSection[];
  onLogout(): void;
}

export function AppShell({
  title,
  sections,
  onLogout,
  children
}: PropsWithChildren<AppShellProps>) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <main className="app-shell">
      {open && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Menüyü kapat"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`app-sidebar${open ? " open" : ""}`}>
        <div className="app-sidebar__brand">
          <Logo />
          <button
            className="topbar-button"
            type="button"
            aria-label="Menüyü kapat"
            onClick={() => setOpen(false)}
          >
            ×
          </button>
        </div>

        <nav className="app-sidebar__nav">
          {sections.map((section) => (
            <section className="sidebar-section" key={section.title}>
              <span className="sidebar-section__title">{section.title}</span>
              {section.items.map((item) => (
                <NavLink
                  className={({ isActive }) =>
                    `sidebar-link${isActive ? " active" : ""}`
                  }
                  to={item.to}
                  key={item.to}
                  onClick={() => setOpen(false)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>

        <div className="app-sidebar__footer">
          <button
            className="sidebar-link"
            type="button"
            onClick={onLogout}
          >
            <span aria-hidden="true">↪</span>
            Çıkış yap
          </button>
        </div>
      </aside>

      <section className="app-main">
        <header className="app-topbar">
          <button
            className="topbar-button mobile-menu-button"
            type="button"
            aria-label="Menüyü aç"
            onClick={() => setOpen(true)}
          >
            ☰
          </button>

          <div className="app-topbar__title">
            <span>Edu AI</span>
            <strong>{title}</strong>
          </div>

          <div className="app-topbar__actions">
            <ThemeToggle />
            <div className="profile-chip">
              <span className="profile-chip__avatar">
                {user?.fullName.charAt(0).toUpperCase()}
              </span>
              <span className="profile-chip__text">
                <strong>{user?.fullName}</strong>
                <span>{user?.role === "admin" ? "Yönetici" : "Öğrenci"}</span>
              </span>
            </div>
          </div>
        </header>

        <div className="app-content">{children}</div>
      </section>
    </main>
  );
}
