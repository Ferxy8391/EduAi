import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { UserDevelopment } from "../types/auth";

type DetailTab = "overview" | "progress" | "tests" | "account";

export function AdminUserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [development, setDevelopment] = useState<UserDevelopment | null>(null);
  const [tab, setTab] = useState<DetailTab>("overview");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [customPassword, setCustomPassword] = useState("");
  const [resetResult, setResetResult] = useState<{
    temporaryPassword: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      setError("Geçersiz öğrenci kimliği.");
      setLoading(false);
      return;
    }

    adminApi
      .getUserDevelopment(userId)
      .then(({ development: loadedDevelopment }) =>
        setDevelopment(loadedDevelopment)
      )
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Öğrenci bilgileri yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="admin-empty">
        <Spinner />
        <strong>Öğrenci bilgileri yükleniyor...</strong>
      </div>
    );
  }

  async function handleReset() {
    if (!development) {
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await adminApi.resetPassword(
        development.user.id,
        customPassword || undefined
      );
      setResetResult({
        temporaryPassword: response.temporaryPassword
      });
      setResetOpen(false);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Şifre sıfırlanamadı."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (error || !development) {
    return (
      <>
        <Notification type="error" message={error || "Öğrenci bulunamadı."} />
        <button
          className="secondary-button"
          type="button"
          onClick={() => navigate("/admin/users")}
        >
          Öğrenci listesine dön
        </button>
      </>
    );
  }

  const { user } = development;

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Öğrenci detayı</span>
          <h1>{user.fullName}</h1>
          <p>{user.email} · {user.englishLevel}</p>
        </div>
        <div className="page-heading__actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => navigate("/admin/users")}
          >
            Öğrenci listesine dön
          </button>
          <button
            className="auth-submit"
            type="button"
            onClick={() => setResetOpen(true)}
          >
            Şifre Sıfırla
          </button>
        </div>
      </div>

      <div className="detail-tabs">
        {(
          [
            ["overview", "Genel Bakış"],
            ["progress", "Öğrenme İlerlemesi"],
            ["tests", "Test Sonuçları"],
            ["account", "Hesap Ayarları"]
          ] as Array<[DetailTab, string]>
        ).map(([key, label]) => (
          <button
            className={tab === key ? "active" : ""}
            type="button"
            key={key}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <section className="panel-card">
          <div className="profile-details">
            <div><dt>Ad soyad</dt><dd>{user.fullName}</dd></div>
            <div><dt>E-posta</dt><dd>{user.email}</dd></div>
            <div><dt>İngilizce seviyesi</dt><dd>{user.englishLevel}</dd></div>
            <div><dt>Hesap durumu</dt><dd>{user.isActive ? "Aktif" : "Pasif"}</dd></div>
            <div><dt>Kayıt tarihi</dt><dd>{new Date(user.createdAt).toLocaleString("tr-TR")}</dd></div>
            <div><dt>Son giriş</dt><dd>{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("tr-TR") : "Henüz giriş yok"}</dd></div>
          </div>
        </section>
      )}

      {tab === "progress" && (
        <section className="panel-card">
          <div className="stats-grid">
            <article className="stat-card">
              <span className="stat-card__label">Tamamlanan ders</span>
              <strong className="stat-card__value">{development.completedLessons}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-card__label">Öğrenilen kelime</span>
              <strong className="stat-card__value">{development.learnedVocabulary}</strong>
            </article>
          </div>

          {development.learningSessions.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Aktivite</th>
                    <th>Süre</th>
                    <th>Tarih</th>
                  </tr>
                </thead>
                <tbody>
                  {development.learningSessions.map((session) => (
                    <tr key={session.id}>
                      <td>{session.activityType}</td>
                      <td>{session.durationSeconds} sn</td>
                      <td>{new Date(session.activityDate).toLocaleString("tr-TR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <strong>Öğrenme geçmişi henüz yok.</strong>
            </div>
          )}
        </section>
      )}

      {tab === "tests" && (
        <section className="panel-card">
          {development.testResults.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Puan</th>
                    <th>Doğru</th>
                    <th>Yanlış</th>
                    <th>Tarih</th>
                  </tr>
                </thead>
                <tbody>
                  {development.testResults.map((result) => (
                    <tr key={result.id}>
                      <td>{result.testKey}</td>
                      <td>{result.score}/{result.maxScore}</td>
                      <td>{result.correctCount}</td>
                      <td>{result.wrongCount}</td>
                      <td>{new Date(result.completedAt).toLocaleString("tr-TR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <strong>Test sonucu henüz yok.</strong>
            </div>
          )}
        </section>
      )}

      {tab === "account" && (
        <section className="panel-card">
          <div className="profile-details">
            <div><dt>Rol</dt><dd>{user.role === "admin" ? "Yönetici" : "Öğrenci"}</dd></div>
            <div><dt>Şifre değiştirme zorunlu</dt><dd>{user.mustChangePassword ? "Evet" : "Hayır"}</dd></div>
            <div><dt>Son şifre güncelleme</dt><dd>{new Date(user.passwordUpdatedAt).toLocaleString("tr-TR")}</dd></div>
          </div>
        </section>
      )}

      {resetOpen && (
        <div className="modal-backdrop">
          <section className="edit-modal">
            <div className="edit-modal__header">
              <h2>Şifre Sıfırla</h2>
              <button type="button" onClick={() => setResetOpen(false)}>×</button>
            </div>
            <label className="field">
              <span>Geçici şifre (boş bırakılırsa otomatik oluşturulur)</span>
              <input
                type="password"
                value={customPassword}
                onChange={(event) => setCustomPassword(event.target.value)}
              />
            </label>
            <button
              className="auth-submit"
              type="button"
              disabled={submitting}
              onClick={() => void handleReset()}
            >
              {submitting ? <Spinner /> : null}
              {submitting ? "Sıfırlanıyor..." : "Şifreyi sıfırla"}
            </button>
          </section>
        </div>
      )}

      {resetResult && (
        <div className="modal-backdrop">
          <section className="edit-modal">
            <h2>Yeni geçici şifre</h2>
            <p>Bu şifre yalnızca şimdi gösterilir.</p>
            <strong>{resetResult.temporaryPassword}</strong>
            <button
              className="auth-submit"
              type="button"
              onClick={() => setResetResult(null)}
            >
              Şifreyi gördüm
            </button>
          </section>
        </div>
      )}
    </>
  );
}
