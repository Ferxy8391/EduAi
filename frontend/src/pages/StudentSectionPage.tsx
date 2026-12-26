import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { learningApi, testApi, ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type {
  LessonRecord,
  TestHistoryItem,
  VocabularyRecord
} from "../types/auth";

interface StudentSectionPageProps {
  kind:
    | "lessons"
    | "vocabulary"
    | "grammar"
    | "reading"
    | "listening"
    | "progress"
    | "profile";
}

const copy: Record<
  StudentSectionPageProps["kind"],
  { title: string; description: string }
> = {
  lessons: {
    title: "Derslerim",
    description: "Seviyenize uygun ders kayıtlarını görüntüleyin."
  },
  vocabulary: {
    title: "Kelime Öğren",
    description: "Kelime çalışma ve tekrar kayıtlarını görüntüleyin."
  },
  grammar: {
    title: "Gramer",
    description: "Gramer konularını ve çalışma durumunu görüntüleyin."
  },
  reading: {
    title: "Okuma",
    description: "Okuma çalışmalarına ve seviyenize uygun testlere geçin."
  },
  listening: {
    title: "Dinleme",
    description: "Dinleme çalışmaları için test ve sohbet bağlantılarını kullanın."
  },
  progress: {
    title: "İlerlemem",
    description: "Gerçek test sonuçlarınız ve hesap bilgileriniz."
  },
  profile: {
    title: "Profil ve Ayarlar",
    description: "Hesap bilgileriniz ve İngilizce seviyeniz."
  }
};

export function StudentSectionPage({ kind }: StudentSectionPageProps) {
  const { user } = useAuth();
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyRecord[]>([]);
  const [history, setHistory] = useState<TestHistoryItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (kind === "progress") {
        const response = await testApi.results();
        setHistory(response.results);
      } else if (kind === "vocabulary") {
        const response = await learningApi.vocabulary(user?.englishLevel);
        setVocabulary(response.vocabulary);
      } else if (kind === "reading") {
        const response = await learningApi.lessons(
          user?.englishLevel,
          "Reading"
        );
        setLessons(response.lessons);
      } else if (kind === "grammar") {
        const response = await learningApi.lessons(
          user?.englishLevel,
          "Grammar"
        );
        setLessons(response.lessons);
      } else if (kind === "lessons") {
        const response = await learningApi.lessons(user?.englishLevel);
        setLessons(response.lessons);
      }
    };

    load()
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Veriler yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, [kind, user?.englishLevel]);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Öğrenci paneli</span>
          <h1>{copy[kind].title}</h1>
          <p>{copy[kind].description}</p>
        </div>
      </div>

      {error && <Notification type="error" message={error} />}

      <div className="student-grid">
        <section className="student-card">
          <h2>Hesap bilgileri</h2>
          <dl className="profile-details">
            <div><dt>Ad soyad</dt><dd>{user?.fullName}</dd></div>
            <div><dt>E-posta</dt><dd>{user?.email}</dd></div>
            <div><dt>İngilizce seviyesi</dt><dd>{user?.englishLevel}</dd></div>
            <div><dt>Hesap durumu</dt><dd>{user?.isActive ? "Aktif" : "Pasif"}</dd></div>
          </dl>
        </section>

        <section className="student-card">
          <h2>Devam etmek için</h2>
          <div className="dashboard-links">
            <Link to="/tests">Testleri çöz</Link>
            <Link to="/ai-chat">AI Öğretmen</Link>
          </div>
        </section>
      </div>

      <section className="student-card" style={{ marginTop: 20 }}>
        <h2>
          {kind === "progress"
            ? "Test geçmişi"
            : kind === "vocabulary"
              ? "Kelime kayıtları"
              : kind === "listening"
                ? "Dinleme durumu"
                : "Seviyene uygun içerikler"}
        </h2>
        {loading ? (
          <div className="admin-empty">
            <Spinner />
            <strong>Testler yükleniyor...</strong>
          </div>
        ) : kind === "progress" ? (
          history.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Puan</th>
                    <th>Başarı</th>
                    <th>Tarih</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td>{item.testKey}</td>
                      <td>{item.score}/{item.maxScore}</td>
                      <td>%{item.percentage}</td>
                      <td>{new Date(item.completedAt).toLocaleString("tr-TR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <strong>Test geçmişi henüz yok.</strong>
              <span>İlk testinizi tamamladığınızda sonuçlar burada görünür.</span>
            </div>
          )
        ) : kind === "vocabulary" ? (
          vocabulary.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Kelime</th>
                    <th>Türkçe anlam</th>
                    <th>Örnek cümle</th>
                  </tr>
                </thead>
                <tbody>
                  {vocabulary.map((item) => (
                    <tr key={item.id}>
                      <td>{item.word}</td>
                      <td>{item.turkishMeaning}</td>
                      <td>{item.exampleSentence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <strong>Kelime kaydı bulunamadı.</strong>
              <span>Seviyenize uygun kelime verisi henüz eklenmemiş.</span>
            </div>
          )
        ) : kind === "listening" ? (
          <div className="admin-empty">
            <strong>Dinleme içeriği henüz eklenmedi.</strong>
            <span>Bu bölüm şu anda veritabanında dinleme kaydı bulundurmuyor.</span>
          </div>
        ) : lessons.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Seviye</th>
                  <th>Kategori</th>
                  <th>Soru</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((lesson) => (
                    <tr key={lesson.id}>
                      <td>{lesson.title}</td>
                      <td>{lesson.level}</td>
                      <td>{lesson.category}</td>
                      <td>{lesson.estimatedMinutes} dk</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">
            <strong>İçerik bulunamadı.</strong>
            <span>Seviyenize uygun kayıtlı içerik yok.</span>
          </div>
        )}
      </section>
    </>
  );
}
