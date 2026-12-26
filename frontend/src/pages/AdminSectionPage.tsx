import { useEffect, useState } from "react";
import { adminApi, ApiError, testApi } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type { AdminSummary, TestSummary } from "../types/auth";

interface AdminSectionPageProps {
  kind:
    | "statistics"
    | "progress"
    | "lessons"
    | "vocabulary"
    | "grammar"
    | "tests"
    | "questions"
    | "notifications"
    | "settings";
}

const sectionCopy: Record<
  AdminSectionPageProps["kind"],
  { title: string; description: string }
> = {
  statistics: {
    title: "İstatistikler",
    description: "SQLite verilerinden hesaplanan gerçek öğrenci istatistikleri."
  },
  progress: {
    title: "Öğrenci Gelişimleri",
    description: "Öğrencilerin test başarıları ve öğrenme kayıtları."
  },
  lessons: {
    title: "Ders Yönetimi",
    description: "Veritabanındaki ders içeriklerini inceleyin."
  },
  vocabulary: {
    title: "Kelime Yönetimi",
    description: "Kelime kayıtlarını ve öğrenci öğrenme durumlarını inceleyin."
  },
  grammar: {
    title: "Gramer Konuları",
    description: "Gramer içeriklerinin durumunu görüntüleyin."
  },
  tests: {
    title: "Test Yönetimi",
    description: "Veritabanındaki testleri ve soru sayıları görüntüleyin."
  },
  questions: {
    title: "Soru Bankası",
    description: "Test sorularını seviye ve kategoriye göre görüntüleyin."
  },
  notifications: {
    title: "Bildirimler",
    description: "Sistem bildirimlerinin gerçek durumunu görüntüleyin."
  },
  settings: {
    title: "Sistem Ayarları",
    description: "Edu AI sistem ayarlarının mevcut durumunu görüntüleyin."
  }
};

export function AdminSectionPage({ kind }: AdminSectionPageProps) {
  const copy = sectionCopy[kind];
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [tests, setTests] = useState<TestSummary[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getSummary(), testApi.list()])
      .then(([summaryResponse, testResponse]) => {
        setSummary(summaryResponse.summary);
        setTests(testResponse.tests);
      })
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Veriler yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">{copy.title}</span>
          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>
      </div>

      {error && <Notification type="error" message={error} />}

      {loading ? (
        <div className="admin-empty">
          <Spinner />
          <strong>Veriler yükleniyor...</strong>
        </div>
      ) : (
        <>
          {summary && (
            <div className="stats-grid">
              <article className="stat-card">
                <span className="stat-card__label">Toplam öğrenci</span>
                <strong className="stat-card__value">{summary.students}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-card__label">Aktif öğrenci</span>
                <strong className="stat-card__value">{summary.active}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-card__label">Pasif öğrenci</span>
                <strong className="stat-card__value">{summary.inactive}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-card__label">Kayıtlı test</span>
                <strong className="stat-card__value">{tests.length}</strong>
              </article>
            </div>
          )}

          <section className="panel-card">
            <div className="panel-card__head">
              <h2>
                {kind === "tests" || kind === "questions"
                  ? "Kayıtlı testler"
                  : "Veri durumu"}
              </h2>
            </div>

            {kind === "tests" || kind === "questions" ? (
              tests.length > 0 ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Test</th>
                        <th>Seviye</th>
                        <th>Kategori</th>
                        <th>Soru</th>
                        <th>Puan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tests.map((test) => (
                        <tr key={`${test.testKey}-${test.level}`}>
                          <td>{test.testKey}</td>
                          <td>{test.level}</td>
                          <td>{test.category}</td>
                          <td>{test.questionCount}</td>
                          <td>{test.maxScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="admin-empty">
                  <strong>Kayıtlı test bulunamadı.</strong>
                  <span>Veritabanında test sorusu henüz yok.</span>
                </div>
              )
            ) : (
              <div className="admin-empty">
                <strong>Veri tabanı bağlantısı aktif.</strong>
                <span>Bu bölümün kayıtları SQLite üzerinden görüntüleniyor.</span>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
