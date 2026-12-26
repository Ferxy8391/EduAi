import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { Spinner } from "../components/Spinner";
import { englishLevels, type EnglishLevel } from "../types/auth";

const levelLabels: Record<EnglishLevel, string> = {
  A1: "A1 - Başlangıç",
  A2: "A2 - Temel",
  B1: "B1 - Orta",
  B2: "B2 - Orta Üstü",
  C1: "C1 - İleri",
  C2: "C2 - Yetkin"
};

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>("A1");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Ad soyad en az 2 karakter olmalıdır.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Geçerli bir e-posta adresi girin.");
      return;
    }

    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Şifre en az 8 karakter; küçük harf, büyük harf ve rakam içermelidir."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Şifreler eşleşmiyor.");
      return;
    }

    if (!termsAccepted) {
      setError("Hesap oluşturmak için kullanım şartlarını kabul edin.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        englishLevel,
        termsAccepted
      });
      navigate("/dashboard", {
        replace: true,
        state: { message: "Kaydınız oluşturuldu. Hoş geldiniz!" }
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Kayıt oluşturulamadı. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      kicker="AI EDU'ya katılın"
      title="Yeni hesap oluşturun"
      description="Bilgilerinizi girin ve öğrenme yolculuğunuza başlayın."
      wide
    >
      {error && (
        <div className="auth-error" role="alert">
          <span aria-hidden="true">!</span>
          <p>{error}</p>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-grid">
          <label className="field">
            <span className="field__label">Ad soyad</span>
            <input
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Ad Soyad"
              disabled={submitting}
            />
          </label>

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
            autoComplete="new-password"
            placeholder="En az 8 karakter"
            disabled={submitting}
          />

          <PasswordField
            label="Şifre tekrar"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Şifrenizi tekrar girin"
            disabled={submitting}
          />
        </div>

        <label className="field">
          <span className="field__label">İngilizce seviyeniz</span>
          <select
            value={englishLevel}
            onChange={(event) =>
              setEnglishLevel(event.target.value as EnglishLevel)
            }
            disabled={submitting}
          >
            {englishLevels.map((level) => (
              <option value={level} key={level}>
                {levelLabels[level]}
              </option>
            ))}
          </select>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(event) => setTermsAccepted(event.target.checked)}
          />
          <span>
            Kullanım şartlarını ve gizlilik politikasını kabul ediyorum.
          </span>
        </label>

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {submitting ? "Hesap oluşturuluyor..." : "Hesap oluştur"}
        </button>
      </form>

      <p className="auth-switch">
        Zaten hesabınız var mı?{" "}
        <Link className="auth-link" to="/login">
          Giriş yapın
        </Link>
      </p>
    </AuthLayout>
  );
}
