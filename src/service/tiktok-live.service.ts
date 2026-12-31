export const TIKTOK_POLL_ENDPOINT = import.meta.env.VITE_TIKTOK_POLL_ENDPOINT || "/api/tiktok/live-snapshot";
const WATCHLIST_ENDPOINT = TIKTOK_POLL_ENDPOINT.replace(/live-snapshot$/, "watchlist");

export type TiktokStream = { quality: string; flv: string; hls: string };

export type TiktokLiveSnapshot = {
  status?: "connected" | "connecting" | "disconnected" | "error";
  username?: string;
  nickname?: string;
  title?: string;
  message?: string;
  viewerCount?: number;
  stream?: TiktokStream | null;
};

export type TiktokWatchItem = {
  username: string;
  state: "live" | "offline" | "not_found" | "unknown";
  nickname?: string;
  viewerCount?: number;
};

const getJson = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    const hint = import.meta.env.DEV ? " Kiểm tra npm run dev:server." : "";
    throw new Error(`Máy chủ TikTok trả lỗi ${response.status}.${hint}`);
  }
  return (await response.json()) as T;
};

export const getTiktokSnapshot = (username: string, signal?: AbortSignal) =>
  getJson<TiktokLiveSnapshot>(`${TIKTOK_POLL_ENDPOINT}?username=${encodeURIComponent(username)}`, signal);

export const getTiktokWatchlist = (signal?: AbortSignal) => getJson<TiktokWatchItem[]>(WATCHLIST_ENDPOINT, signal);
