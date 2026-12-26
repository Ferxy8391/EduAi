import { useEffect, useState } from "react";
import { adminApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { AdminUser } from "../types/auth";

export function AdminProgressPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .listUsers("", 1, 100, "all", "user")
      .then(({ users: loadedUsers }) => setUsers(loadedUsers))
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Öğrenci gelişimleri yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Öğrenci gelişimi</span>
          <h1>Öğrenci Gelişimleri</h1>
          <p>SQLite test sonuçları ve ders ilerleme verileri.</p>
        </div>
      </div>

      {error && <Notification type="error" message={error} />}

      {loading ? (
        <div className="admin-empty">
          <Spinner />
          <strong>Gelişim verileri yükleniyor...</strong>
        </div>
      ) : (
        <section className="panel-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Öğrenci</th>
                  <th>Seviye</th>
                  <th>Son giriş</th>
                  <th>Tamamlanan ders</th>
                  <th>Test sayısı</th>
                  <th>Test ortalaması</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.fullName}</strong>
                      <span>{user.email}</span>
                    </td>
                    <td>{user.englishLevel}</td>
                    <td>
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString("tr-TR")
                        : "Henüz giriş yok"}
                    </td>
                    <td>{user.completedLessons}</td>
                    <td>{user.testCount}</td>
                    <td>
                      {user.testCount > 0 ? `%${user.testAverage}` : "Test yok"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
