import type {
  AdminUser,
  AdminUserListResponse,
  AdminUserUpdate,
  AuthResult,
  AdminSummary,
  CreateStudentInput,
  LessonRecord,
  VocabularyRecord,
  QuestionRecord,
  TestQuestion,
  TestResult,
  TestSummary,
  TestHistoryItem,
  SystemSettings,
  UserDevelopment,
  AdminNotification,
  LoginInput,
  PasswordPolicy,
  RegisterInput
} from "../types/auth";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "/api";

interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
}
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: Array<{ field: string; message: string }> = []
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "content-type": "application/json" } : {}),
        ...options.headers
      }
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin."
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: T | ApiErrorPayload;
  try {
    payload = (await response.json()) as T | ApiErrorPayload;
  } catch {
    throw new ApiError(
      response.status,
      "INVALID_RESPONSE",
      "Sunucudan beklenmeyen bir yanıt alındı."
    );
  }

  if (!response.ok) {
    const errorPayload = payload as ApiErrorPayload;
    throw new ApiError(
      response.status,
      errorPayload.error?.code ?? "REQUEST_FAILED",
      errorPayload.error?.message ?? "İşlem tamamlanamadı.",
      errorPayload.error?.details ?? []
    );
  }

  return payload as T;
}

export const authApi = {
  register(input: RegisterInput): Promise<AuthResult> {
    return request<AuthResult>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "x-auth-mode": "cookie" }
    });
  },

  changePassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthResult> {
    return request<AuthResult>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "x-auth-mode": "cookie" }
    });
  },

  login(input: LoginInput): Promise<AuthResult> {
    return request<AuthResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "x-auth-mode": "cookie" }
    });
  },

  me(): Promise<{ user: AuthResult["user"] }> {
    return request<{ user: AuthResult["user"] }>("/auth/me");
  },

  passwordChangeStatus(): Promise<{ user: AuthResult["user"] }> {
    return request<{ user: AuthResult["user"] }>(
      "/auth/password-change-status"
    );
  },

  cancelPasswordChange(): Promise<{ message: string }> {
    return request("/auth/cancel-password-change", {
      method: "POST"
    });
  },

  logout(): Promise<{ message: string }> {
    return request<{ message: string }>("/auth/logout", {
      method: "POST"
    });
  },

  updateProfile(input: {
    fullName?: string;
    email?: string;
    profileImageUrl?: string | null;
    currentPassword?: string;
  }): Promise<AuthResult> {
    return request("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(input)
    });
  },

  updatePassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthResult> {
    return request("/auth/update-password", {
      method: "POST",
      body: JSON.stringify(input)
    });
  }
};

export const adminApi = {
  listUsers(
    search: string,
    page: number,
    pageSize = 20,
    status: "all" | "active" | "inactive" = "all",
    role: "all" | "user" | "admin" = "all"
  ): Promise<AdminUserListResponse> {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize)
    });
    if (search.trim()) {
      params.set("search", search.trim());
    }
    params.set("status", status);
    params.set("role", role);

    return request<AdminUserListResponse>(`/admin/users?${params.toString()}`);
  },

  updateUser(id: number, update: AdminUserUpdate): Promise<{ user: AdminUser }> {
    return request<{ user: AdminUser }>(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(update)
    });
  },

  deleteUser(id: number): Promise<void> {
    return request<void>(`/admin/users/${id}`, {
      method: "DELETE"
    });
  },

  createStudent(input: CreateStudentInput): Promise<{
    user: AdminUser;
    temporaryPassword: string;
  }> {
    return request("/admin/users", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  resetPassword(
    id: number,
    temporaryPassword?: string
  ): Promise<{
    temporaryPassword: string;
    expiresAt: string;
  }> {
    return request(`/admin/users/${id}/reset-password`, {
      method: "POST",
      body: JSON.stringify({
        temporaryPassword
      })
    });
  },

  getSummary(): Promise<{ summary: AdminSummary }> {
    return request("/admin/users/summary");
  },

  getUser(id: number): Promise<{ user: AdminUser }> {
    return request(`/admin/users/${id}`);
  },

  getUserDevelopment(
    id: number
  ): Promise<{ development: UserDevelopment }> {
    return request(`/admin/users/${id}/development`);
  },

  getPasswordPolicy(): Promise<{ policy: PasswordPolicy }> {
    return request("/admin/settings/password-policy");
  },

  updatePasswordPolicy(
    policy: PasswordPolicy
  ): Promise<{ policy: PasswordPolicy }> {
    return request("/admin/settings/password-policy", {
      method: "PATCH",
      body: JSON.stringify(policy)
    });
  },

  getSystemSettings(): Promise<{ settings: SystemSettings }> {
    return request("/admin/settings/system");
  },

  updateSystemSettings(
    settings: SystemSettings
  ): Promise<{ settings: SystemSettings }> {
    return request("/admin/settings/system", {
      method: "PATCH",
      body: JSON.stringify(settings)
    });
  },

  getNotifications(): Promise<{ notifications: AdminNotification[] }> {
    return request("/admin/notifications");
  },

  markNotificationRead(id: number): Promise<{ message: string }> {
    return request(`/admin/notifications/${id}/read`, {
      method: "PATCH"
    });
  },

  async exportCsv(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/users/export.csv`, {
      credentials: "include"
    });

    if (!response.ok) {
      throw new ApiError(
        response.status,
        "CSV_EXPORT_FAILED",
        "CSV dışa aktarma başarısız."
      );
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ai-edu-users.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }
};

export const testApi = {
  list(): Promise<{ tests: TestSummary[] }> {
    return request("/tests");
  },

  get(testKey: string): Promise<{ testKey: string; questions: TestQuestion[] }> {
    return request(`/tests/${testKey}`);
  },

  submit(
    testKey: string,
    answers: Array<{ questionId: number; answer: string }>
  ): Promise<{ result: TestResult }> {
    return request(`/tests/${testKey}/submit`, {
      method: "POST",
      body: JSON.stringify({ answers })
    });
  },

  results(): Promise<{ results: TestHistoryItem[] }> {
    return request("/tests/results");
  }
};

export const learningApi = {
  lessons(
    level?: string,
    category?: string
  ): Promise<{ lessons: LessonRecord[] }> {
    const params = new URLSearchParams();
    if (level) {
      params.set("level", level);
    }
    if (category) {
      params.set("category", category);
    }
    const query = params.toString();
    return request(`/learning/lessons${query ? `?${query}` : ""}`);
  },

  vocabulary(level?: string): Promise<{ vocabulary: VocabularyRecord[] }> {
    const query = level ? `?level=${encodeURIComponent(level)}` : "";
    return request(`/learning/vocabulary${query}`);
  }
};

export const adminContentApi = {
  listLessons(): Promise<{ lessons: LessonRecord[] }> {
    return request("/admin/content/lessons");
  },
  createLesson(input: Record<string, unknown>): Promise<{ lesson: LessonRecord }> {
    return request("/admin/content/lessons", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteLesson(id: number): Promise<void> {
    return request(`/admin/content/lessons/${id}`, { method: "DELETE" });
  },
  listVocabulary(): Promise<{ vocabulary: VocabularyRecord[] }> {
    return request("/admin/content/vocabulary");
  },
  createVocabulary(
    input: Record<string, unknown>
  ): Promise<{ vocabulary: VocabularyRecord }> {
    return request("/admin/content/vocabulary", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteVocabulary(id: number): Promise<void> {
    return request(`/admin/content/vocabulary/${id}`, { method: "DELETE" });
  },
  listQuestions(): Promise<{ questions: QuestionRecord[] }> {
    return request("/admin/content/questions");
  },
  createQuestion(
    input: Record<string, unknown>
  ): Promise<{ question: QuestionRecord }> {
    return request("/admin/content/questions", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteQuestion(id: number): Promise<void> {
    return request(`/admin/content/questions/${id}`, { method: "DELETE" });
  }
};
