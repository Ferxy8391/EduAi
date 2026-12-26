import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { ApiError, authApi } from "../api/client";
import type {
  AuthUser,
  AuthResult,
  LoginInput,
  RegisterInput
} from "../types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login(input: LoginInput): Promise<AuthResult>;
  register(input: RegisterInput): Promise<AuthUser>;
  changePassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthUser>;
  updateProfile(input: {
    fullName?: string;
    email?: string;
    profileImageUrl?: string | null;
    currentPassword?: string;
  }): Promise<AuthUser>;
  updatePassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<AuthUser>;
  passwordChangeRequired: boolean;
  cancelPasswordChange(): Promise<void>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);

  useEffect(() => {
    let active = true;

    authApi
      .me()
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch((error: unknown) => {
        if (active && error instanceof ApiError && error.status === 401) {
          authApi
            .passwordChangeStatus()
            .then(() => {
              if (active) {
                setPasswordChangeRequired(true);
              }
            })
            .catch(() => undefined);
        } else if (active) {
          console.error("Oturum kontrolü başarısız");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const result = await authApi.login(input);
    setPasswordChangeRequired(result.passwordChangeRequired === true);
    if (!result.passwordChangeRequired) {
      setUser(result.user);
    }
    return result;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const result = await authApi.register(input);
    setUser(result.user);
    return result.user;
  }, []);

  const changePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }) => {
      const result = await authApi.changePassword(input);
      setUser(result.user);
      setPasswordChangeRequired(false);
      return result.user;
    },
    []
  );

  const updateProfile = useCallback(
    async (input: {
      fullName?: string;
      email?: string;
      profileImageUrl?: string | null;
      currentPassword?: string;
    }) => {
      const result = await authApi.updateProfile(input);
      setUser(result.user);
      return result.user;
    },
    []
  );

  const updatePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }) => {
      const result = await authApi.updatePassword(input);
      setUser(result.user);
      return result.user;
    },
    []
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const cancelPasswordChange = useCallback(async () => {
    await authApi.cancelPasswordChange();
    setPasswordChangeRequired(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      passwordChangeRequired,
      login,
      register,
      changePassword,
      updateProfile,
      updatePassword,
      cancelPasswordChange,
      logout
    }),
    [
      user,
      loading,
      passwordChangeRequired,
      login,
      register,
      changePassword,
      updateProfile,
      updatePassword,
      cancelPasswordChange,
      logout
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth AuthProvider içinde kullanılmalıdır.");
  }

  return context;
}
