import type { MockAccount } from "../common/type/app.type";

export type LoginErrorCode = "MISSING_FIELDS" | "INVALID_EMAIL" | "INVALID_CREDENTIALS" | "ACCOUNT_LOCKED";

export type LoginResult =
  | { ok: true; account: MockAccount }
  | { ok: false; code: LoginErrorCode; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Mock login: simulates network latency and the common failure cases. */
export const loginWithMockAccount = async (
  accounts: MockAccount[],
  email: string,
  password: string
): Promise<LoginResult> => {
  await delay(400 + Math.floor(Math.random() * 400));

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return { ok: false, code: "MISSING_FIELDS", message: "Vui lòng nhập email và mật khẩu." };
  }

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return { ok: false, code: "INVALID_EMAIL", message: "Email không hợp lệ." };
  }

  const matched = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);

  if (!matched || matched.password !== password) {
    return { ok: false, code: "INVALID_CREDENTIALS", message: "Email hoặc mật khẩu chưa đúng." };
  }

  if (matched.status === "locked") {
    return {
      ok: false,
      code: "ACCOUNT_LOCKED",
      message: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
    };
  }

  return { ok: true, account: matched };
};
