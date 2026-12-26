import { z } from "zod";
import { englishLevels } from "../auth/auth.types";

export const lessonSchema = z.object({
  level: z.enum(englishLevels),
  category: z.string().trim().min(2).max(50),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(300),
  content: z.string().trim().min(2).max(5000),
  sortOrder: z.number().int().min(0).default(0),
  estimatedMinutes: z.number().int().min(1).max(180).default(10)
});

export const vocabularySchema = z.object({
  word: z.string().trim().min(1).max(100),
  turkishMeaning: z.string().trim().min(1).max(200),
  exampleSentence: z.string().trim().min(2).max(500),
  exampleTranslation: z.string().trim().min(2).max(500),
  pronunciation: z.string().trim().max(100).default(""),
  category: z.string().trim().min(1).max(50),
  level: z.enum(englishLevels)
});

export const questionSchema = z.object({
  testKey: z.string().trim().min(2).max(100),
  level: z.enum(englishLevels),
  category: z.string().trim().min(2).max(50),
  questionType: z.enum([
    "multiple_choice",
    "true_false",
    "fill_blank",
    "matching"
  ]),
  questionText: z.string().trim().min(2).max(1000),
  options: z.array(z.string().trim().min(1).max(300)).min(2).max(10),
  correctAnswer: z.string().trim().min(1).max(300),
  explanation: z.string().trim().min(2).max(1000),
  points: z.number().int().min(1).max(10).default(1),
  sortOrder: z.number().int().min(0).default(0)
});
