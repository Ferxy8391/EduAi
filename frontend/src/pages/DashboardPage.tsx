import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Alert } from "../components/Alert";
import { Brand } from "../components/Brand";
import { Spinner } from "../components/Spinner";

const levelNames = {
  A1: "Başlangıç",
  A2: "Temel",
  B1: "Orta",
  B2: "Orta Üstü",
  C1: "İleri",
  C2: "Yetkin"
} as const;

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const message = (location.state as { message?: string } | null)?.message;

  if (!user) {
    return null;
  }

  async function handleLogout() {
    setError("");
    setSubmitting(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Çıkış yapılamadı. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="dashboard-content">
        {message && <Alert type="success">{message}</Alert>}
        {error && <Alert>{error}</Alert>}

        <div className="welcome-card">
          <div>
            <span className="eyebrow">Öğrenci kontrol paneli</span>
            <h1>Hoş geldin, {user.fullName}</h1>
            <p>
              AI EDU hesabın hazır. Öğrenme yolculuğuna kişisel seviyenle
              devam edebilirsin.
            </p>
          </div>
          <div className="level-badge">
            <small>İngilizce seviyen</small>
            <strong>{user.englishLevel}</strong>
            <span>{levelNames[user.englishLevel]}</span>
          </div>
        </div>

        <div className="dashboard-grid">
          <article className="dashboard-card">
            <span className="dashboard-card__icon" aria-hidden="true">◎</span>
            <h2>Profil bilgileri</h2>
            <dl>
              <div>
                <dt>Ad soyad</dt>
                <dd>{user.fullName}</dd>
              </div>
              <div>
                <dt>E-posta</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Hesap oluşturma</dt>
                <dd>{new Date(user.createdAt).toLocaleDateString("tr-TR")}</dd>
              </div>
            </dl>
          </article>

          <article className="dashboard-card dashboard-card--accent">
            <span className="dashboard-card__icon" aria-hidden="true">✦</span>
            <h2>AI EDU'nun sonraki adımı</h2>
            <p>
              Eğitim asistanı, İngilizce öğrenme, kelime çalışma ve test
              modülleri geliştirme aşamalarında aktif hale getirilecek.
            </p>
            <div className="dashboard-links">
              <Link to="/tests">Testleri çöz</Link>
              <Link to="/ai-chat">Yerel AI sohbet</Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
