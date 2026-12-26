import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createApp } from "../app";
import { createDatabase, initializeDatabase } from "../db/database";

const jwtSecret = "test-api-secret-at-least-32-characters";

async function request(
  baseUrl: string,
  endpoint: string,
  options: {
    method?: string;
    cookie?: string;
    body?: unknown;
  } = {}
) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.cookie ? { cookie: options.cookie } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await response.text();

  return {
    status: response.status,
    body: text ? (JSON.parse(text) as Record<string, unknown>) : {},
    setCookie: response.headers.get("set-cookie") ?? undefined
  };
}

test("student can load and submit seeded tests", async (context) => {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ai-edu-test-api-")
  );
  const database = createDatabase(path.join(temporaryDirectory, "test.sqlite"));
  initializeDatabase(database);

  const app = createApp({
    database,
    jwtSecret,
    jwtExpiresIn: "1h"
  });
  const server = app.listen(0);

  context.after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const register = await request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Test Öğrenci",
      email: "test-student@example.com",
      password: "StrongPass1",
      englishLevel: "A1"
    }
  });
  assert.equal(register.status, 201);
  const cookie = register.setCookie?.split(";")[0];
  assert.ok(cookie);

  const testsResponse = await request(baseUrl, "/api/tests", {
    cookie
  });
  assert.equal(testsResponse.status, 200);
  const testsData = testsResponse.body.tests as Array<{ testKey: string }>;
  assert.ok(testsData.some(({ testKey }) => testKey === "a1-basics"));

  const questionsResponse = await request(baseUrl, "/api/tests/a1-basics", {
    cookie
  });
  assert.equal(questionsResponse.status, 200);
  const questionsData = questionsResponse.body.questions as Array<{
    id: number;
    options: string[];
  }>;
  assert.equal(questionsData.length, 5);
  assert.equal(
    Object.hasOwn(questionsData[0], "correctAnswer"),
    false
  );

  const submitResponse = await request(
    baseUrl,
    "/api/tests/a1-basics/submit",
    {
      method: "POST",
      cookie,
      body: {
        answers: questionsData.map(({ id, options }, index) => ({
          questionId: id,
          answer: index === 0 ? options[0] : "wrong"
        }))
      }
    }
  );
  assert.equal(submitResponse.status, 200);
  const result = submitResponse.body.result as {
    correctCount: number;
    wrongCount: number;
    percentage: number;
  };
  assert.equal(result.correctCount, 1);
  assert.equal(result.wrongCount, 4);
  assert.equal(result.percentage, 20);

  const savedResult = database
    .prepare("SELECT COUNT(*) AS count FROM test_results")
    .get() as { count: number };
  assert.equal(savedResult.count, 1);

  const historyResponse = await request(baseUrl, "/api/tests/results", {
    cookie
  });
  assert.equal(historyResponse.status, 200);
  const history = historyResponse.body.results as Array<{
    testKey: string;
    percentage: number;
  }>;
  assert.equal(history.length, 1);
  assert.equal(history[0].testKey, "a1-basics");
  assert.equal(history[0].percentage, 20);
});
