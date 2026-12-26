import { useEffect, useState } from "react";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { AdminNotification } from "../types/auth";

export function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await adminApi.getNotifications();
      setNotifications(response.notifications);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Bildirimler yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead(id: number) {
    setError("");
    setMessage("");
    try {
      await adminApi.markNotificationRead(id);
      setMessage("Bildirim okundu olarak işaretlendi.");
      await load();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Bildirim güncellenemedi."
      );
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Sistem bildirimleri</span>
          <h1>Bildirimler</h1>
          <p>SQLite bildirim kayıtlarını görüntüleyin ve okundu olarak işaretleyin.</p>
        </div>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      {loading ? (
        <div className="admin-empty">
          <Spinner />
          <strong>Bildirimler yükleniyor...</strong>
        </div>
      ) : notifications.length > 0 ? (
        <section className="panel-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Başlık</th>
                  <th>Mesaj</th>
                  <th>Tür</th>
                  <th>Tarih</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notification) => (
                  <tr key={notification.id}>
                    <td>{notification.title}</td>
                    <td>{notification.message}</td>
                    <td>{notification.type}</td>
                    <td>{new Date(notification.createdAt).toLocaleString("tr-TR")}</td>
                    <td>
                      {notification.isRead ? (
                        <span className="status-pill active">Okundu</span>
                      ) : (
                        <button
                          className="table-action"
                          type="button"
                          onClick={() => void markRead(notification.id)}
                        >
                          Okundu işaretle
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="admin-empty">
          <strong>Bildirim bulunamadı.</strong>
          <span>Veritabanında kayıtlı bildirim yok.</span>
        </div>
      )}
    </>
  );
}
