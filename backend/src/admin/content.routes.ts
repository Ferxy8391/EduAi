import type { Response } from "express";
import { Router } from "express";
import type { SqliteDatabase } from "../db/database";
import { createAuthenticateMiddleware } from "../auth/auth.middleware";
import { createRequireAdminMiddleware } from "../auth/admin.middleware";
import {
  lessonSchema,
  vocabularySchema,
  questionSchema
} from "./content.schemas";
import { AdminContentService } from "./content.service";

interface ContentRouterOptions {
  database: SqliteDatabase;
  jwtSecret: string;
}

function sendValidationError(
  response: Response,
  issues: Array<{ path: PropertyKey[]; message: string }>
): void {
  response.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "Gönderilen bilgiler geçersiz.",
      details: issues.map(({ path, message }) => ({
        field: path.map(String).join("."),
        message
      }))
    }
  });
}

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function createAdminContentRouter(
  options: ContentRouterOptions
): Router {
  const router = Router();
  const service = new AdminContentService(options.database);
  const authenticate = createAuthenticateMiddleware(options);
  const requireAdmin = createRequireAdminMiddleware();

  router.use(authenticate, requireAdmin);

  router.get("/lessons", (_request, response) => {
    response.json({ lessons: service.listLessons() });
  });

  router.post("/lessons", (request, response) => {
    const parsed = lessonSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.status(201).json({ lesson: service.createLesson(parsed.data) });
  });

  router.patch("/lessons/:id", (request, response) => {
    const id = parseId(request.params.id);
    const parsed = lessonSchema.safeParse(request.body);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz ders kimliği." }
      });
      return;
    }
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.json({ lesson: service.updateLesson(id, parsed.data) });
  });

  router.delete("/lessons/:id", (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz ders kimliği." }
      });
      return;
    }
    service.deleteLesson(id);
    response.status(204).send();
  });

  router.get("/vocabulary", (_request, response) => {
    response.json({ vocabulary: service.listVocabulary() });
  });

  router.post("/vocabulary", (request, response) => {
    const parsed = vocabularySchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.status(201).json({
      vocabulary: service.createVocabulary(parsed.data)
    });
  });

  router.patch("/vocabulary/:id", (request, response) => {
    const id = parseId(request.params.id);
    const parsed = vocabularySchema.safeParse(request.body);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz kelime kimliği." }
      });
      return;
    }
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.json({
      vocabulary: service.updateVocabulary(id, parsed.data)
    });
  });

  router.delete("/vocabulary/:id", (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz kelime kimliği." }
      });
      return;
    }
    service.deleteVocabulary(id);
    response.status(204).send();
  });

  router.get("/questions", (_request, response) => {
    response.json({ questions: service.listQuestions() });
  });

  router.post("/questions", (request, response) => {
    const parsed = questionSchema.safeParse(request.body);
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.status(201).json({ question: service.createQuestion(parsed.data) });
  });

  router.patch("/questions/:id", (request, response) => {
    const id = parseId(request.params.id);
    const parsed = questionSchema.safeParse(request.body);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz soru kimliği." }
      });
      return;
    }
    if (!parsed.success) {
      sendValidationError(response, parsed.error.issues);
      return;
    }
    response.json({ question: service.updateQuestion(id, parsed.data) });
  });

  router.delete("/questions/:id", (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({
        error: { code: "INVALID_ID", message: "Geçersiz soru kimliği." }
      });
      return;
    }
    service.deleteQuestion(id);
    response.status(204).send();
  });

  return router;
}
