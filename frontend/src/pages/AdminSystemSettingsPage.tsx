import { useEffect, useState, type FormEvent } from "react";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { SystemSettings } from "../types/auth";

const defaults: SystemSettings = {
  language: "tr",
  dailyGoalMinutes: 30,
  notificationsEnabled: true,
  maintenanceMode: false
};

export function AdminSystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings>(defaults);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    adminApi
      .getSystemSettings()
      .then(({ settings: loadedSettings }) => setSettings(loadedSettings))
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Sistem ayarları yüklenemedi."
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
      const response = await adminApi.updateSystemSettings(settings);
      setSettings(response.settings);
      setMessage("Sistem ayarları kaydedildi.");
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Sistem ayarları kaydedilemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-empty">
        <Spinner />
        <strong>Sistem ayarları yükleniyor...</strong>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Sistem ayarları</span>
          <h1>Platform ayarları</h1>
          <p>SQLite üzerinde saklanan gerçek sistem ayarlarını yönetin.</p>
        </div>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      <form className="panel-card" onSubmit={handleSubmit}>
        <div className="settings-grid">
          <section className="setting-card">
            <h3>Platform dili</h3>
            <p>Arayüzün varsayılan dil seçeneği.</p>
            <select
              value={settings.language}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  language: event.target.value as "tr" | "en"
                })
              }
            >
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </section>

          <section className="setting-card">
            <h3>Günlük öğrenme hedefi</h3>
            <p>Öğrenciler için önerilen günlük çalışma süresi.</p>
            <input
              type="number"
              min={5}
              max={240}
              value={settings.dailyGoalMinutes}
              onChange={(event) =>
                setSettings({
                  ...settings,
                  dailyGoalMinutes: Number(event.target.value)
                })
              }
            />
          </section>

          {(
            [
              ["notificationsEnabled", "Bildirimleri etkinleştir"],
              ["maintenanceMode", "Bakım modu"]
            ] as Array<[keyof SystemSettings, string]>
          ).map(([key, label]) => (
            <section className="setting-card" key={key}>
              <div className="toggle-row">
                <div>
                  <h3>{label}</h3>
                  <p>Bu ayarı etkinleştirin veya devre dışı bırakın.</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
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
          {submitting ? "Kaydediliyor..." : "Ayarları kaydet"}
        </button>
      </form>
    </>
  );
}
