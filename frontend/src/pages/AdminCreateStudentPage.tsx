import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import { englishLevels, type EnglishLevel } from "../types/auth";

export function AdminCreateStudentPage() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>("A1");
  const [isActive, setIsActive] = useState(true);
  const [forceChangePassword, setForceChangePassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!firstName.trim() || !lastName.trim()) {
      setError("Ad ve soyad alanlarını doldurun.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Geçerli bir e-posta adresi girin.");
      return;
    }

    if (
      temporaryPassword.length < 8 ||
      !/[a-z]/.test(temporaryPassword) ||
      !/[A-Z]/.test(temporaryPassword) ||
      !/\d/.test(temporaryPassword)
    ) {
      setError(
        "Geçici şifre en az 8 karakter; küçük harf, büyük harf ve rakam içermelidir."
      );
      return;
    }

    if (temporaryPassword !== passwordRepeat) {
      setError("Geçici şifreler eşleşmiyor.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await adminApi.createStudent({
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim(),
        englishLevel,
        temporaryPassword,
        isActive,
        forceChangePassword
      });
      setCreated({
        email: response.user.email,
        temporaryPassword: response.temporaryPassword
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Öğrenci oluşturulamadı."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function clearForm() {
    setFirstName("");
    setLastName("");
    setEmail("");
    setTemporaryPassword("");
    setPasswordRepeat("");
    setEnglishLevel("A1");
    setIsActive(true);
    setForceChangePassword(true);
    setError("");
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Öğrenci yönetimi</span>
          <h1>Yeni Öğrenci Oluştur</h1>
          <p>
            Öğrenci hesabını oluşturun; geçici şifre yalnızca bu ekranda
            gösterilir.
          </p>
        </div>
      </div>

      {error && <Notification type="error" message={error} />}

      {created ? (
        <section className="panel-card">
          <Notification message="Öğrenci hesabı başarıyla oluşturuldu." />
          <h2>Giriş bilgileri</h2>
          <p>E-posta: <strong>{created.email}</strong></p>
          <p>
            Geçici şifre: <strong>{created.temporaryPassword}</strong>
          </p>
          <p>
            Bu şifre yalnızca şimdi gösterilir. Öğrenci ilk girişte şifresini
            değiştirmelidir.
          </p>
          <button
            className="auth-submit"
            type="button"
            onClick={() => navigate("/admin/users", { replace: true })}
          >
            Öğrenci listesine dön
          </button>
        </section>
      ) : (
        <form className="panel-card" onSubmit={handleSubmit}>
          <div className="settings-grid">
            <label className="field">
              <span>Ad</span>
              <input
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Soyad</span>
              <input
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
              />
            </label>
            <label className="field">
              <span>E-posta</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="field">
              <span>İngilizce seviyesi</span>
              <select
                value={englishLevel}
                onChange={(event) =>
                  setEnglishLevel(event.target.value as EnglishLevel)
                }
              >
                {englishLevels.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Geçici şifre</span>
              <input
                type="password"
                value={temporaryPassword}
                onChange={(event) =>
                  setTemporaryPassword(event.target.value)
                }
              />
            </label>
            <label className="field">
              <span>Geçici şifre tekrar</span>
              <input
                type="password"
                value={passwordRepeat}
                onChange={(event) => setPasswordRepeat(event.target.value)}
              />
            </label>
          </div>

          <div className="settings-grid">
            <label className="toggle-row">
              <span>Hesap aktif</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
              />
            </label>
            <label className="toggle-row">
              <span>İlk girişte şifre değiştirme zorunlu</span>
              <input
                type="checkbox"
                checked={forceChangePassword}
                onChange={(event) =>
                  setForceChangePassword(event.target.checked)
                }
              />
            </label>
          </div>

          <div className="page-heading__actions">
            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? <Spinner /> : null}
              {submitting ? "Oluşturuluyor..." : "Öğrenci oluştur"}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={clearForm}
            >
              Formu temizle
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => navigate("/admin/users")}
            >
              İptal
            </button>
          </div>
        </form>
      )}
    </>
  );
}
