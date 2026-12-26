import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";

export function AdminProfilePage() {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
      setProfileImageUrl(user.profileImageUrl ?? "");
    }
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      await updateProfile({
        fullName,
        email,
        profileImageUrl: profileImageUrl || null,
        currentPassword:
          email !== user?.email ? currentPassword : undefined
      });
      setCurrentPassword("");
      setMessage("Profil bilgileri güncellendi.");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Profil güncellenemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Admin profili</span>
          <h1>Hesap bilgileri</h1>
          <p>Ad soyad, e-posta ve profil fotoğrafı adresini güncelleyin.</p>
        </div>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      <form className="panel-card" onSubmit={handleSubmit}>
        <div className="settings-grid">
          <label className="field">
            <span>Ad soyad</span>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </label>

          <label className="field">
            <span>E-posta adresi</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="field">
            <span>Profil fotoğrafı URL</span>
            <input
              type="url"
              value={profileImageUrl}
              onChange={(event) => setProfileImageUrl(event.target.value)}
              placeholder="https://..."
            />
          </label>

          {email !== user?.email && (
            <label className="field">
              <span>E-posta değiştirmek için mevcut şifre</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
          )}
        </div>

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {submitting ? "Kaydediliyor..." : "Profil bilgilerini kaydet"}
        </button>
      </form>
    </>
  );
}
