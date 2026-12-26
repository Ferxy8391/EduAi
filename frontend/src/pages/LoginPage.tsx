import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { Spinner } from "../components/Spinner";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(
    () => localStorage.getItem("edu-ai-remember-email") ?? ""
  );
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(
    () => Boolean(localStorage.getItem("edu-ai-remember-email"))
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (remember && email.trim()) {
      localStorage.setItem("edu-ai-remember-email", email.trim());
    } else if (!remember) {
      localStorage.removeItem("edu-ai-remember-email");
    }
  }, [email, remember]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("E-posta ve şifre alanlarını doldurun.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login({ email: email.trim(), password });
      if (result.passwordChangeRequired) {
        navigate("/student/change-password", {
          replace: true,
          state: { message: "İlk giriş için şifrenizi değiştirin." }
        });
        return;
      }

      const from = (
        location.state as { from?: { pathname?: string } } | null
      )?.from?.pathname;
      const isStudentPath =
        from &&
        from !== "/login" &&
        !from.startsWith("/admin");
      navigate(
        result.user.role === "admin"
          ? "/admin"
          : isStudentPath
            ? from
            : "/dashboard",
        {
        replace: true,
        state: { message: "Giriş başarılı. Hoş geldiniz!" }
        }
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Giriş yapılamadı. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      kicker="Tekrar hoş geldiniz"
      title="Hesabınıza giriş yapın"
      description="Öğrenme yolculuğunuza kaldığınız yerden devam edin."
    >
      {error && (
        <div className="auth-error" role="alert">
          <span aria-hidden="true">!</span>
          <p>{error}</p>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">E-posta adresi</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ornek@ogrenci.com"
            disabled={submitting}
          />
        </label>

        <PasswordField
          label="Şifre"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Şifrenizi girin"
          disabled={submitting}
        />

        <div className="auth-options">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span>Beni hatırla</span>
          </label>
          <Link className="auth-link" to="/forgot-password">
            Şifremi unuttum
          </Link>
        </div>

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {submitting ? "Giriş yapılıyor..." : "Giriş yap"}
        </button>
      </form>

      <p className="auth-switch">
        Henüz hesabınız yok mu?{" "}
        <Link className="auth-link" to="/register">
          Ücretsiz kayıt olun
        </Link>
      </p>
    </AuthLayout>
  );
}
