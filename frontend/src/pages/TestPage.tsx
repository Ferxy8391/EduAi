import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, testApi } from "../api/client";
import { Alert } from "../components/Alert";
import { Brand } from "../components/Brand";
import { Spinner } from "../components/Spinner";
import type { TestQuestion, TestResult, TestSummary } from "../types/auth";

export function TestPage() {
  const [tests, setTests] = useState<TestSummary[]>([]);
  const [selectedTest, setSelectedTest] = useState<TestSummary | null>(null);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    testApi
      .list()
      .then(({ tests: loadedTests }) => setTests(loadedTests))
      .catch((caughtError: unknown) =>
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "Testler yüklenemedi."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  async function openTest(test: TestSummary) {
    setLoading(true);
    setError("");
    setResult(null);
    setAnswers({});

    try {
      const response = await testApi.get(test.testKey);
      setSelectedTest(test);
      setQuestions(response.questions);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Test soruları yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitTest() {
    if (!selectedTest) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await testApi.submit(
        selectedTest.testKey,
        questions.map(({ id }) => ({
          questionId: id,
          answer: answers[id] ?? ""
        }))
      );
      setResult(response.result);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "Test gönderilemedi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="learning-page">
      <header className="learning-header">
        <Brand compact />
        <Link to="/dashboard">Dashboard</Link>
      </header>

      <section className="learning-content">
        <span className="eyebrow">İngilizce testleri</span>
        <h1>Test çöz ve gelişimini ölç</h1>
        <p>Seçtiğin testin sorularını cevapla; sonuç ve açıklamalar kaydedilsin.</p>

        {error && <Alert>{error}</Alert>}

        {loading ? (
          <div className="admin-loading"><Spinner /><span>Yükleniyor...</span></div>
        ) : !selectedTest ? (
          <div className="test-grid">
            {tests.map((test) => (
              <article className="test-card" key={`${test.testKey}-${test.level}`}>
                <span>{test.level} · {test.category}</span>
                <h2>{test.testKey === "a1-basics" ? "A1 Temel İngilizce" : "B1 Orta İngilizce"}</h2>
                <p>{test.questionCount} soru · {test.maxScore} puan</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => void openTest(test)}
                >
                  Testi başlat
                </button>
              </article>
            ))}
          </div>
        ) : result ? (
          <section className="test-result">
            <div className="result-score">
              <span>Başarı</span>
              <strong>{result.percentage}%</strong>
              <p>{result.correctCount} doğru · {result.wrongCount} yanlış</p>
            </div>

            <div className="answer-review">
              {result.details.map((detail, index) => (
                <article
                  className={detail.isCorrect ? "answer-correct" : "answer-wrong"}
                  key={detail.questionId}
                >
                  <span>{index + 1}. soru</span>
                  <h3>{detail.isCorrect ? "Doğru" : "Yanlış"}</h3>
                  <p>Senin cevabın: {detail.selectedAnswer || "Boş"}</p>
                  {!detail.isCorrect && (
                    <p>Doğru cevap: {detail.correctAnswer}</p>
                  )}
                  <p>{detail.explanation}</p>
                </article>
              ))}
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setSelectedTest(null);
                setResult(null);
              }}
            >
              Testlere dön
            </button>
          </section>
        ) : (
          <section className="test-form">
            <div className="test-form__head">
              <div>
                <span>{selectedTest.level} · {selectedTest.category}</span>
                <h2>{selectedTest.testKey === "a1-basics" ? "A1 Temel İngilizce" : "B1 Orta İngilizce"}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTest(null)}
              >
                Vazgeç
              </button>
            </div>

            {questions.map((question, index) => (
              <article className="question-card" key={question.id}>
                <span>Soru {index + 1}</span>
                <h3>{question.questionText}</h3>
                <div className="question-options">
                  {question.options.map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={answers[question.id] === option}
                        onChange={() =>
                          setAnswers((current) => ({
                            ...current,
                            [question.id]: option
                          }))
                        }
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </article>
            ))}

            <button
              className="primary-button"
              type="button"
              disabled={submitting}
              onClick={() => void submitTest()}
            >
              {submitting ? <Spinner /> : null}
              {submitting ? "Gönderiliyor..." : "Testi bitir"}
            </button>
          </section>
        )}
      </section>
    </main>
  );
}
