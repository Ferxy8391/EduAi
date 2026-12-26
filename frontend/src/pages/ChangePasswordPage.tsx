import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Alert } from "../components/Alert";
import { Brand } from "../components/Brand";
import { PasswordField } from "../components/PasswordField";
import { Spinner } from "../components/Spinner";

export function ChangePasswordPage() {
  const {
    passwordChangeRequired,
    changePassword,
    cancelPasswordChange,
    user
  } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!passwordChangeRequired && user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  if (!passwordChangeRequired) {
    return <Navigate to="/login" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "Yeni şifre en az 8 karakter; küçük harf, büyük harf ve rakam içermelidir."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Yeni şifreler eşleşmiyor.");
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ currentPassword, newPassword });
      navigate(
        user?.role === "admin" ? "/admin" : "/dashboard",
        {
        replace: true,
        state: { message: "Şifreniz başarıyla değiştirildi." }
        }
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Şifre değiştirilemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <Brand />
        <div className="auth-visual__copy">
          <span className="eyebrow">Güvenli ilk giriş</span>
          <h1>Yeni şifrenizi <em>oluşturun</em>.</h1>
          <p>
            Hesabınızın güvenliği için geçici şifrenizi değiştirmeniz gerekiyor.
          </p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand"><Brand /></div>
          <span className="auth-card__eyebrow">İlk giriş güvenliği</span>
          <h2>Şifrenizi değiştirin</h2>
          <p className="auth-card__intro">
            Geçici şifrenizi girip yeni kişisel şifrenizi oluşturun.
          </p>

          {error && <Alert>{error}</Alert>}

          <form onSubmit={handleSubmit} noValidate>
            <PasswordField
              label="Geçici şifre"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              disabled={submitting}
            />

            <PasswordField
              label="Yeni şifre"
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              disabled={submitting}
            />

            <PasswordField
              label="Yeni şifre tekrar"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              disabled={submitting}
            />

            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting ? <Spinner /> : null}
              {submitting ? "Şifre değiştiriliyor..." : "Şifremi değiştir"}
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={submitting}
              onClick={async () => {
                await cancelPasswordChange();
                navigate("/login", { replace: true });
              }}
            >
              Güvenli çıkış
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
