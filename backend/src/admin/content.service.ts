import type { SqliteDatabase } from "../db/database";
import type { EnglishLevel } from "../auth/auth.types";

export interface LessonInput {
  level: EnglishLevel;
  category: string;
  title: string;
  description: string;
  content: string;
  sortOrder: number;
  estimatedMinutes: number;
}

export interface VocabularyInput {
  word: string;
  turkishMeaning: string;
  exampleSentence: string;
  exampleTranslation: string;
  pronunciation: string;
  category: string;
  level: EnglishLevel;
}

export interface QuestionInput {
  testKey: string;
  level: EnglishLevel;
  category: string;
  questionType: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
  sortOrder: number;
}

export class AdminContentService {
  constructor(private readonly database: SqliteDatabase) {}

  listLessons() {
    return this.database
      .prepare(
        `SELECT id, level, category, title, description, content,
                sort_order AS sortOrder, estimated_minutes AS estimatedMinutes,
                is_published AS isPublished, created_at AS createdAt
         FROM lessons ORDER BY level, sort_order, id`
      )
      .all();
  }

  createLesson(input: LessonInput) {
    const result = this.database
      .prepare(
        `INSERT INTO lessons (
           level, category, title, description, content, sort_order,
           estimated_minutes
         ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.level,
        input.category,
        input.title,
        input.description,
        input.content,
        input.sortOrder,
        input.estimatedMinutes
      );
    return this.getLesson(Number(result.lastInsertRowid));
  }

  getLesson(id: number) {
    return this.database
      .prepare(
        `SELECT id, level, category, title, description, content,
                sort_order AS sortOrder, estimated_minutes AS estimatedMinutes,
                is_published AS isPublished
         FROM lessons WHERE id = ?`
      )
      .get(id);
  }

  updateLesson(id: number, input: LessonInput) {
    this.database
      .prepare(
        `UPDATE lessons SET level = ?, category = ?, title = ?, description = ?,
           content = ?, sort_order = ?, estimated_minutes = ?,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .run(
        input.level,
        input.category,
        input.title,
        input.description,
        input.content,
        input.sortOrder,
        input.estimatedMinutes,
        id
      );
    return this.getLesson(id);
  }

  deleteLesson(id: number) {
    this.database.prepare("DELETE FROM lessons WHERE id = ?").run(id);
  }

  listVocabulary() {
    return this.database
      .prepare(
        `SELECT id, word, turkish_meaning AS turkishMeaning,
                example_sentence AS exampleSentence,
                example_translation AS exampleTranslation,
                pronunciation, category, level,
                created_at AS createdAt
         FROM vocabulary ORDER BY level, word`
      )
      .all();
  }

  createVocabulary(input: VocabularyInput) {
    const result = this.database
      .prepare(
        `INSERT INTO vocabulary (
           word, turkish_meaning, example_sentence, example_translation,
           pronunciation, category, level
         ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.word,
        input.turkishMeaning,
        input.exampleSentence,
        input.exampleTranslation,
        input.pronunciation,
        input.category,
        input.level
      );
    return this.getVocabulary(Number(result.lastInsertRowid));
  }

  getVocabulary(id: number) {
    return this.database
      .prepare(
        `SELECT id, word, turkish_meaning AS turkishMeaning,
                example_sentence AS exampleSentence,
                example_translation AS exampleTranslation,
                pronunciation, category, level
         FROM vocabulary WHERE id = ?`
      )
      .get(id);
  }

  updateVocabulary(id: number, input: VocabularyInput) {
    this.database
      .prepare(
        `UPDATE vocabulary SET word = ?, turkish_meaning = ?,
           example_sentence = ?, example_translation = ?, pronunciation = ?,
           category = ?, level = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .run(
        input.word,
        input.turkishMeaning,
        input.exampleSentence,
        input.exampleTranslation,
        input.pronunciation,
        input.category,
        input.level,
        id
      );
    return this.getVocabulary(id);
  }

  deleteVocabulary(id: number) {
    this.database.prepare("DELETE FROM vocabulary WHERE id = ?").run(id);
  }

  listQuestions() {
    return this.database
      .prepare(
        `SELECT id, test_key AS testKey, level, category,
                question_type AS questionType, question_text AS questionText,
                options_json AS optionsJson, correct_answer AS correctAnswer,
                explanation, points, sort_order AS sortOrder
         FROM test_questions ORDER BY level, test_key, sort_order, id`
      )
      .all();
  }

  createQuestion(input: QuestionInput) {
    const result = this.database
      .prepare(
        `INSERT INTO test_questions (
           test_key, level, category, question_type, question_text,
           options_json, correct_answer, explanation, points, sort_order
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.testKey,
        input.level,
        input.category,
        input.questionType,
        input.questionText,
        JSON.stringify(input.options),
        input.correctAnswer,
        input.explanation,
        input.points,
        input.sortOrder
      );
    return this.getQuestion(Number(result.lastInsertRowid));
  }

  getQuestion(id: number) {
    return this.database
      .prepare(
        `SELECT id, test_key AS testKey, level, category,
                question_type AS questionType, question_text AS questionText,
                options_json AS optionsJson, correct_answer AS correctAnswer,
                explanation, points, sort_order AS sortOrder
         FROM test_questions WHERE id = ?`
      )
      .get(id);
  }

  updateQuestion(id: number, input: QuestionInput) {
    this.database
      .prepare(
        `UPDATE test_questions SET test_key = ?, level = ?, category = ?,
           question_type = ?, question_text = ?, options_json = ?,
           correct_answer = ?, explanation = ?, points = ?, sort_order = ?
         WHERE id = ?`
      )
      .run(
        input.testKey,
        input.level,
        input.category,
        input.questionType,
        input.questionText,
        JSON.stringify(input.options),
        input.correctAnswer,
        input.explanation,
        input.points,
        input.sortOrder,
        id
      );
    return this.getQuestion(id);
  }

  deleteQuestion(id: number) {
    this.database.prepare("DELETE FROM test_questions WHERE id = ?").run(id);
  }
}
