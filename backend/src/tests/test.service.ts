import type { SqliteDatabase } from "../db/database";

interface QuestionRow {
  id: number;
  test_key: string;
  level: string;
  category: string;
  question_type: string;
  question_text: string;
  options_json: string;
  correct_answer: string;
  explanation: string;
  points: number;
  sort_order: number;
}

export interface TestQuestion {
  id: number;
  testKey: string;
  level: string;
  category: string;
  questionType: string;
  questionText: string;
  options: string[];
  points: number;
  sortOrder: number;
}

export interface TestSubmitAnswer {
  questionId: number;
  answer: string;
}

export class TestService {
  constructor(private readonly database: SqliteDatabase) {}

  listTests() {
    const rows = this.database
      .prepare(
        `SELECT test_key, level,
                GROUP_CONCAT(DISTINCT category) AS category,
                COUNT(*) AS question_count,
                SUM(points) AS max_score
         FROM test_questions
         GROUP BY test_key, level
         ORDER BY level, test_key`
      )
      .all() as Array<{
      test_key: string;
      level: string;
      category: string;
      question_count: number;
      max_score: number;
    }>;

    return rows.map((row) => ({
      testKey: row.test_key,
      level: row.level,
      category: row.category,
      questionCount: row.question_count,
      maxScore: row.max_score
    }));
  }

  getQuestions(testKey: string): TestQuestion[] {
    const rows = this.database
      .prepare(
        `SELECT id, test_key, level, category, question_type, question_text,
                options_json, points, sort_order
         FROM test_questions
         WHERE test_key = ?
         ORDER BY sort_order, id`
      )
      .all(testKey) as Array<Omit<QuestionRow, "correct_answer" | "explanation">>;

    return rows.map((row) => ({
      id: row.id,
      testKey: row.test_key,
      level: row.level,
      category: row.category,
      questionType: row.question_type,
      questionText: row.question_text,
      options: JSON.parse(row.options_json) as string[],
      points: row.points,
      sortOrder: row.sort_order
    }));
  }

  submit(
    userId: number,
    testKey: string,
    answers: TestSubmitAnswer[]
  ) {
    const rows = this.database
      .prepare(
        `SELECT id, test_key, correct_answer, explanation, points
         FROM test_questions
         WHERE test_key = ?
         ORDER BY sort_order, id`
      )
      .all(testKey) as Array<
      Pick<QuestionRow, "id" | "test_key" | "correct_answer" | "explanation" | "points">
    >;

    if (rows.length === 0) {
      throw new Error("TEST_NOT_FOUND");
    }

    const answerMap = new Map(
      answers.map(({ questionId, answer }) => [questionId, answer])
    );

    let score = 0;
    let correctCount = 0;
    let wrongCount = 0;
    const details = rows.map((row) => {
      const selectedAnswer = answerMap.get(row.id) ?? "";
      const isCorrect = selectedAnswer === row.correct_answer;
      if (isCorrect) {
        score += row.points;
        correctCount += 1;
      } else {
        wrongCount += 1;
      }

      return {
        questionId: row.id,
        selectedAnswer,
        correctAnswer: row.correct_answer,
        isCorrect,
        explanation: row.explanation,
        points: row.points
      };
    });

    const maxScore = rows.reduce((sum, row) => sum + row.points, 0);
    const percentage = Math.round((score / maxScore) * 100);

    this.database
      .prepare(
        `INSERT INTO test_results (
           user_id, test_key, score, max_score, correct_count, wrong_count,
           answers_json
         ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        testKey,
        score,
        maxScore,
        correctCount,
        wrongCount,
        JSON.stringify(details)
      );

    this.database
      .prepare(
        `INSERT INTO learning_sessions (
           user_id, activity_type, test_key, duration_seconds, metadata_json
         ) VALUES (?, 'test', ?, 0, ?)`
      )
      .run(
        userId,
        testKey,
        JSON.stringify({ score, maxScore, percentage })
      );

    return {
      testKey,
      score,
      maxScore,
      percentage,
      correctCount,
      wrongCount,
      details
    };
  }

  getResults(userId: number) {
    const rows = this.database
      .prepare(
        `SELECT id, test_key, score, max_score, correct_count, wrong_count,
                answers_json, completed_at
         FROM test_results
         WHERE user_id = ?
         ORDER BY completed_at DESC, id DESC`
      )
      .all(userId) as Array<{
      id: number;
      test_key: string;
      score: number;
      max_score: number;
      correct_count: number;
      wrong_count: number;
      answers_json: string;
      completed_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      testKey: row.test_key,
      score: row.score,
      maxScore: row.max_score,
      percentage: Math.round((row.score / row.max_score) * 100),
      correctCount: row.correct_count,
      wrongCount: row.wrong_count,
      completedAt: row.completed_at
    }));
  }
}
