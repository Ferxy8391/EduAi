import type { Response } from "express";
import { Router } from "express";
import type { SqliteDatabase } from "../db/database";
import { createAuthenticateMiddleware } from "../auth/auth.middleware";

interface LearningRouterOptions {
  database: SqliteDatabase;
  jwtSecret: string;
}

function sendError(
  response: Response,
  status: number,
  code: string,
  message: string
): void {
  response.status(status).json({
    error: { code, message }
  });
}

export function createLearningRouter(options: LearningRouterOptions): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(options);

  router.use(authenticate);

  router.get("/lessons", (request, response) => {
    const level = request.query.level;
    const category = request.query.category;

    if (
      (level !== undefined && typeof level !== "string") ||
      (category !== undefined && typeof category !== "string")
    ) {
      sendError(
        response,
        400,
        "VALIDATION_ERROR",
        "Seviye veya kategori geçersiz."
      );
      return;
    }

    const conditions: string[] = ["is_published = 1"];
    const parameters: string[] = [];

    if (level) {
      conditions.push("level = ?");
      parameters.push(level);
    }
    if (category) {
      conditions.push("category = ?");
      parameters.push(category);
    }

    const lessons = options.database
      .prepare(
        `SELECT id, level, category, title, description, content,
                sort_order AS sortOrder,
                estimated_minutes AS estimatedMinutes,
                is_published AS isPublished,
                created_at AS createdAt
         FROM lessons
         WHERE ${conditions.join(" AND ")}
         ORDER BY level, sort_order, id`
      )
      .all(...parameters);

    response.json({ lessons });
  });

  router.get("/vocabulary", (request, response) => {
    const level = request.query.level;
    if (level !== undefined && typeof level !== "string") {
      sendError(
        response,
        400,
        "VALIDATION_ERROR",
        "Seviye geçersiz."
      );
      return;
    }

    const vocabulary = options.database
      .prepare(
        `SELECT id, word, turkish_meaning AS turkishMeaning,
                example_sentence AS exampleSentence,
                example_translation AS exampleTranslation,
                pronunciation, category, level,
                created_at AS createdAt
         FROM vocabulary
         WHERE (? IS NULL OR level = ?)
         ORDER BY level, word`
      )
      .all(level ?? null, level ?? null);

    response.json({ vocabulary });
  });

  return router;
}
