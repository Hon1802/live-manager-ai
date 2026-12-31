export const AUTH_STORAGE_KEY = "quan_ly_livestream_auth_session";

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }
}
