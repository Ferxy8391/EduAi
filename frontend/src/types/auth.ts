export const englishLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type EnglishLevel = (typeof englishLevels)[number];
export type UserRole = "user" | "admin";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  profileImageUrl: string | null;
  createdAt: string;
}

export interface AuthResult {
  token?: string;
  user: AuthUser;
  passwordChangeRequired?: boolean;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  englishLevel: EnglishLevel;
  termsAccepted: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  passwordUpdatedAt: string;
  accountCreatedBy: number | null;
  accountCreatedByName: string | null;
  profileImageUrl: string | null;
  lastLoginAt: string | null;
  completedLessons: number;
  testCount: number;
  testAverage: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserUpdate {
  fullName?: string;
  email?: string;
  englishLevel?: EnglishLevel;
  role?: UserRole;
  isActive?: boolean;
}

export interface AdminUserListResponse {
  users: AdminUser[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminSummary {
  total: number;
  students: number;
  active: number;
  inactive: number;
}

export interface PasswordPolicy {
  minimumLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
  forceChangeOnFirstLogin: boolean;
  temporaryPasswordEnabled: boolean;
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

export interface TestSummary {
  testKey: string;
  level: string;
  category: string;
  questionCount: number;
  maxScore: number;
}

export interface TestResultDetail {
  questionId: number;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  points: number;
}

export interface TestResult {
  testKey: string;
  score: number;
  maxScore: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  details: TestResultDetail[];
}

export interface TestHistoryItem {
  id: number;
  testKey: string;
  score: number;
  maxScore: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  completedAt: string;
}

export interface SystemSettings {
  language: "tr" | "en";
  dailyGoalMinutes: number;
  notificationsEnabled: boolean;
  maintenanceMode: boolean;
}

export interface AdminNotification {
  id: number;
  userId: number | null;
  type: string;
  title: string;
  message: string;
  isRead: number;
  createdAt: string;
}

export interface CreateStudentInput {
  fullName: string;
  email: string;
  englishLevel: EnglishLevel;
  temporaryPassword?: string;
  isActive?: boolean;
  forceChangePassword?: boolean;
}

export interface UserDevelopment {
  user: AdminUser;
  testResults: Array<{
    id: number;
    testKey: string;
    score: number;
    maxScore: number;
    correctCount: number;
    wrongCount: number;
    completedAt: string;
  }>;
  learningSessions: Array<{
    id: number;
    activityType: string;
    durationSeconds: number;
    activityDate: string;
    metadataJson: string;
  }>;
  learnedVocabulary: number;
  completedLessons: number;
  testAverage: number | null;
}

export interface LessonRecord {
  id: number;
  level: EnglishLevel;
  category: string;
  title: string;
  description: string;
  content: string;
  sortOrder: number;
  estimatedMinutes: number;
  isPublished: number;
  createdAt: string;
}

export interface VocabularyRecord {
  id: number;
  word: string;
  turkishMeaning: string;
  exampleSentence: string;
  exampleTranslation: string;
  pronunciation: string;
  category: string;
  level: EnglishLevel;
  createdAt: string;
}

export interface QuestionRecord {
  id: number;
  testKey: string;
  level: EnglishLevel;
  category: string;
  questionType: string;
  questionText: string;
  optionsJson: string;
  correctAnswer: string;
  explanation: string;
  points: number;
  sortOrder: number;
}
