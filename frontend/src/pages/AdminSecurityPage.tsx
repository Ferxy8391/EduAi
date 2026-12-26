import { useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";

export function AdminSecurityPage() {
  const { updatePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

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

    if (newPassword !== repeatPassword) {
      setError("Yeni şifreler eşleşmiyor.");
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setRepeatPassword("");
      setMessage("Şifreniz başarıyla değiştirildi.");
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
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Güvenlik</span>
          <h1>Şifre ve Güvenlik</h1>
          <p>Mevcut şifrenizi doğrulayarak yeni şifre oluşturun.</p>
        </div>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      <form className="panel-card" onSubmit={handleSubmit}>
        <div className="settings-grid">
          <label className="field">
            <span>Mevcut şifre</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Yeni şifre</span>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Yeni şifre tekrar</span>
            <input
              type="password"
              value={repeatPassword}
              onChange={(event) => setRepeatPassword(event.target.value)}
            />
          </label>
        </div>

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {submitting ? "Şifre değiştiriliyor..." : "Şifreyi değiştir"}
        </button>
      </form>
    </>
  );
}
