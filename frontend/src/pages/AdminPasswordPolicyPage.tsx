import { useEffect, useState, type FormEvent } from "react";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { PasswordPolicy } from "../types/auth";

const defaultPolicy: PasswordPolicy = {
  minimumLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false,
  forceChangeOnFirstLogin: true,
  temporaryPasswordEnabled: true
};

export function AdminPasswordPolicyPage() {
  const [policy, setPolicy] = useState<PasswordPolicy>(defaultPolicy);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .getPasswordPolicy()
      .then(({ policy: loadedPolicy }) => setPolicy(loadedPolicy))
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Şifre politikası yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await adminApi.updatePasswordPolicy(policy);
      setPolicy(response.policy);
      setMessage("Şifre politikası kaydedildi.");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Şifre politikası kaydedilemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-empty">
        <Spinner />
        <strong>Şifre politikası yükleniyor...</strong>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Sistem güvenliği</span>
          <h1>Şifre politikaları</h1>
          <p>
            Yeni kayıtlar, şifre değişiklikleri ve geçici şifrelerin uygulanacağı
            kuralları belirleyin.
          </p>
        </div>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      <form className="panel-card" onSubmit={handleSubmit}>
        <div className="panel-card__head">
          <h2>Güvenlik kuralları</h2>
        </div>

        <div className="settings-grid">
          <section className="setting-card">
            <h3>Minimum şifre uzunluğu</h3>
            <p>Yeni şifreler için kullanılacak en düşük karakter sayısı.</p>
            <input
              type="number"
              min={8}
              max={32}
              value={policy.minimumLength}
              onChange={(event) =>
                setPolicy({
                  ...policy,
                  minimumLength: Number(event.target.value)
                })
              }
            />
          </section>

          {(
            [
              ["requireUppercase", "Büyük harf zorunlu"],
              ["requireLowercase", "Küçük harf zorunlu"],
              ["requireNumber", "Rakam zorunlu"],
              ["requireSpecial", "Özel karakter zorunlu"],
              ["forceChangeOnFirstLogin", "İlk girişte şifre değiştirme"],
              ["temporaryPasswordEnabled", "Geçici şifre kullanımı"]
            ] as Array<[keyof PasswordPolicy, string]>
          ).map(([key, label]) => (
            <section className="setting-card" key={key}>
              <div className="toggle-row">
                <div>
                  <h3>{label}</h3>
                  <p>Bu güvenlik kuralını etkinleştirin veya devre dışı bırakın.</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(policy[key])}
                  onChange={(event) =>
                    setPolicy({
                      ...policy,
                      [key]: event.target.checked
                    })
                  }
                />
              </div>
            </section>
          ))}
        </div>

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {submitting ? "Kaydediliyor..." : "Politikayı kaydet"}
        </button>
      </form>
    </>
  );
}
