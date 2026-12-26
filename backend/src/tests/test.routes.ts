import type { Response } from "express";
import { Router } from "express";
import type { SqliteDatabase } from "../db/database";
import { createAuthenticateMiddleware } from "../auth/auth.middleware";
import { TestService } from "./test.service";

interface TestRouterOptions {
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

export function createTestRouter(options: TestRouterOptions): Router {
  const router = Router();
  const service = new TestService(options.database);
  const authenticate = createAuthenticateMiddleware(options);

  router.use(authenticate);

  router.get("/", (_request, response) => {
    response.json({ tests: service.listTests() });
  });

  router.get("/results", (request, response) => {
    response.json({
      results: service.getResults(request.auth!.userId)
    });
  });

  router.get("/:testKey", (request, response) => {
    const questions = service.getQuestions(request.params.testKey);
    if (questions.length === 0) {
      sendError(response, 404, "TEST_NOT_FOUND", "Test bulunamadı.");
      return;
    }

    response.json({ testKey: request.params.testKey, questions });
  });

  router.post("/:testKey/submit", (request, response) => {
    const answers = request.body?.answers;
    if (
      !Array.isArray(answers) ||
      answers.some(
        (answer) =>
          typeof answer?.questionId !== "number" ||
          typeof answer?.answer !== "string"
      )
    ) {
      sendError(
        response,
        400,
        "VALIDATION_ERROR",
        "Cevaplar geçerli formatta değil."
      );
      return;
    }

    try {
      const result = service.submit(
        request.auth!.userId,
        request.params.testKey,
        answers
      );
      response.json({ result });
    } catch (error) {
      if (error instanceof Error && error.message === "TEST_NOT_FOUND") {
        sendError(response, 404, "TEST_NOT_FOUND", "Test bulunamadı.");
        return;
      }
      throw error;
    }
  });

  return router;
}
