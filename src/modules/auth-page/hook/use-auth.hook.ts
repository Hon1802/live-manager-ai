import { useState } from "react";
import { AUTH_STORAGE_KEY, clearAuthSession } from "../../../common/util/auth-session";
import type { MockAccount, LoginForm } from "../../../common/type/app.type";
import { loginWithMockAccount } from "../../../service/auth.service";

type UseAuthHookArgs = {
  mockAccounts: MockAccount[];
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  setAppError: (message: string) => void;
  onLoginSuccess?: (account: MockAccount) => void;
};

/** Persisted login expires after 12 hours. */
const AUTH_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

type PersistedAuthSession = {
  email: string;
  loggedInAt: number;
};

const EMPTY_FORM: LoginForm = { email: "", password: "" };

const readPersistedAuth = (): PersistedAuthSession | null => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedAuthSession>;
    if (!parsed.email || typeof parsed.loggedInAt !== "number") return null;
    if (Date.now() - parsed.loggedInAt > AUTH_SESSION_TTL_MS) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return { email: parsed.email, loggedInAt: parsed.loggedInAt };
  } catch {
    return null;
  }
};

const resolvePersistedAccount = (mockAccounts: MockAccount[]): MockAccount | null => {
  const persisted = readPersistedAuth();
  if (!persisted) return null;
  const account = mockAccounts.find((acc) => acc.email === persisted.email);
  // An account locked after login must not be restored.
  if (!account || account.status !== "active") return null;
  return account;
};

export const useAuthHook = ({ mockAccounts, showToast, setAppError, onLoginSuccess }: UseAuthHookArgs) => {
  const [persistedAccount] = useState<MockAccount | null>(() => resolvePersistedAccount(mockAccounts));

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(Boolean(persistedAccount));
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginForm, setLoginForm] = useState<LoginForm>(EMPTY_FORM);
  const [loginError, setLoginError] = useState<string>("");
  const [currentUser, setCurrentUser] = useState<MockAccount>(persistedAccount || mockAccounts[0]);

  const handleLogin = async () => {
    if (isLoggingIn) return;

    setAppError("");
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const result = await loginWithMockAccount(mockAccounts, loginForm.email, loginForm.password);

      if (!result.ok) {
        setLoginError(result.message);
        return;
      }

      const { account } = result;
      setCurrentUser(account);
      setIsAuthenticated(true);
      setLoginForm(EMPTY_FORM);
      try {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ email: account.email, loggedInAt: Date.now() } satisfies PersistedAuthSession)
        );
      } catch {
        // storage unavailable (private mode) — login still works for this tab
      }
      onLoginSuccess?.(account);
      showToast(`Xin chào, ${account.name}.`, "success");
    } catch {
      setAppError("Đăng nhập thất bại. Vui lòng thử lại.");
      showToast("Đăng nhập thất bại.", "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setLoginForm(EMPTY_FORM);
    setLoginError("");
    clearAuthSession();
    showToast("Đã đăng xuất.", "info");
  };

  return {
    isAuthenticated,
    isLoggingIn,
    loginForm,
    setLoginForm,
    loginError,
    currentUser,
    handleLogin,
    handleLogout,
  };
};
