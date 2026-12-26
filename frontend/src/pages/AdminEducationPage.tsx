import { useEffect, useState, type FormEvent } from "react";
import { adminContentApi, ApiError } from "../api/client";
import { Notification } from "../components/Notification";
import { Spinner } from "../components/Spinner";
import type {
  EnglishLevel,
  LessonRecord,
  QuestionRecord,
  VocabularyRecord
} from "../types/auth";

type EducationKind = "lessons" | "grammar" | "vocabulary" | "tests" | "questions";

interface AdminEducationPageProps {
  kind: EducationKind;
}

const titles: Record<EducationKind, string> = {
  lessons: "Ders Yönetimi",
  grammar: "Gramer Konuları",
  vocabulary: "Kelime Yönetimi",
  tests: "Test Yönetimi",
  questions: "Soru Bankası"
};

export function AdminEducationPage({ kind }: AdminEducationPageProps) {
  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [level, setLevel] = useState<EnglishLevel>("A1");
  const [textOne, setTextOne] = useState("");
  const [textTwo, setTextTwo] = useState("");
  const [textThree, setTextThree] = useState("");
  const [textFour, setTextFour] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      if (kind === "vocabulary") {
        const response = await adminContentApi.listVocabulary();
        setVocabulary(response.vocabulary);
      } else if (kind === "tests" || kind === "questions") {
        const response = await adminContentApi.listQuestions();
        setQuestions(response.questions);
      } else {
        const response = await adminContentApi.listLessons();
        setLessons(
          kind === "grammar"
            ? response.lessons.filter((lesson) => lesson.category === "Grammar")
            : response.lessons
        );
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "İçerik yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [kind]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      if (kind === "vocabulary") {
        await adminContentApi.createVocabulary({
          word: textOne,
          turkishMeaning: textTwo,
          exampleSentence: textThree,
          exampleTranslation: textFour,
          pronunciation: "",
          category: "General",
          level
        });
      } else if (kind === "tests" || kind === "questions") {
        await adminContentApi.createQuestion({
          testKey: "custom-test",
          level,
          category: "Grammar",
          questionType: "multiple_choice",
          questionText: textOne,
          options: [textTwo, textThree, textFour],
          correctAnswer: textTwo,
          explanation: "Admin tarafından eklenen soru.",
          points: 1,
          sortOrder: 0
        });
      } else {
        await adminContentApi.createLesson({
          level,
          category: kind === "grammar" ? "Grammar" : "General",
          title: textOne,
          description: textTwo,
          content: textThree,
          sortOrder: 0,
          estimatedMinutes: 10
        });
      }

      setCreateOpen(false);
      setTextOne("");
      setTextTwo("");
      setTextThree("");
      setTextFour("");
      setMessage("Yeni içerik oluşturuldu.");
      await load();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "İçerik oluşturulamadı."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(
    id: number,
    target: "lesson" | "vocabulary" | "question"
  ) {
    if (!window.confirm("Bu kaydı kalıcı olarak silmek istiyor musunuz?")) {
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      if (target === "lesson") {
        await adminContentApi.deleteLesson(id);
      } else if (target === "vocabulary") {
        await adminContentApi.deleteVocabulary(id);
      } else {
        await adminContentApi.deleteQuestion(id);
      }
      setMessage("Kayıt silindi.");
      await load();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Kayıt silinemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="auth-kicker">Eğitim yönetimi</span>
          <h1>{titles[kind]}</h1>
          <p>SQLite veritabanındaki gerçek eğitim içeriklerini yönetin.</p>
        </div>
        <button
          className="auth-submit"
          type="button"
          onClick={() => setCreateOpen(true)}
        >
          Yeni içerik ekle
        </button>
      </div>

      {message && <Notification message={message} />}
      {error && <Notification type="error" message={error} />}

      {loading ? (
        <div className="admin-empty"><Spinner /><strong>Yükleniyor...</strong></div>
      ) : (
        <section className="panel-card">
          {kind === "vocabulary" ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Kelimeler</th><th>Anlam</th><th>Seviye</th><th>İşlem</th></tr></thead>
                <tbody>
                  {vocabulary.map((item) => (
                    <tr key={item.id}>
                      <td>{item.word}</td><td>{item.turkishMeaning}</td><td>{item.level}</td>
                      <td><button className="table-action danger" type="button" onClick={() => void handleDelete(item.id, "vocabulary")}>Sil</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : kind === "tests" || kind === "questions" ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Test</th><th>Seviye</th><th>Soru</th><th>Doğru cevap</th><th>İşlem</th></tr></thead>
                <tbody>
                  {questions.map((item) => (
                    <tr key={item.id}>
                      <td>{item.testKey}</td><td>{item.level}</td><td>{item.questionText}</td><td>{item.correctAnswer}</td>
                      <td><button className="table-action danger" type="button" onClick={() => void handleDelete(item.id, "question")}>Sil</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Başlık</th><th>Seviye</th><th>Kategori</th><th>Süre</th><th>İşlem</th></tr></thead>
                <tbody>
                  {lessons.map((item) => (
                    <tr key={item.id}>
                      <td>{item.title}</td><td>{item.level}</td><td>{item.category}</td><td>{item.estimatedMinutes} dk</td>
                      <td><button className="table-action danger" type="button" onClick={() => void handleDelete(item.id, "lesson")}>Sil</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {createOpen && (
        <div className="modal-backdrop">
          <section className="edit-modal">
            <div className="edit-modal__header">
              <h2>Yeni {titles[kind]}</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <label className="field"><span>Seviye</span><select value={level} onChange={(event) => setLevel(event.target.value as EnglishLevel)}>{["A1","A2","B1","B2","C1","C2"].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="field"><span>{kind === "vocabulary" ? "Kelime" : kind === "tests" || kind === "questions" ? "Soru" : "Başlık"}</span><input value={textOne} onChange={(event) => setTextOne(event.target.value)} /></label>
              <label className="field"><span>{kind === "vocabulary" ? "Türkçe anlam" : kind === "tests" || kind === "questions" ? "Doğru cevap" : "Açıklama"}</span><input value={textTwo} onChange={(event) => setTextTwo(event.target.value)} /></label>
              <label className="field"><span>{kind === "vocabulary" ? "Örnek cümle" : kind === "tests" || kind === "questions" ? "Yanlış seçenek" : "İçerik"}</span><input value={textThree} onChange={(event) => setTextThree(event.target.value)} /></label>
              <label className="field"><span>{kind === "vocabulary" ? "Cümlenin Türkçe karşılığı" : kind === "tests" || kind === "questions" ? "Başka seçenek" : "Ek bilgi"}</span><input value={textFour} onChange={(event) => setTextFour(event.target.value)} /></label>
              <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? <Spinner /> : null}{submitting ? "Kaydediliyor..." : "Kaydet"}</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
