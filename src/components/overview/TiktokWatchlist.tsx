import { useEffect, useState } from "react";
import { getTiktokWatchlist, type TiktokWatchItem } from "../../service/tiktok-live.service";

const REFRESH_MS = 5_000; // reads the server's memory; the server decides when to ask TikTok

const STATE_TEXT: Record<TiktokWatchItem["state"], string> = {
  live: "LIVE",
  offline: "Nghỉ",
  not_found: "Không tồn tại",
  unknown: "Đang kiểm tra",
};

type TiktokWatchlistProps = {
  darkMode: boolean;
  activeUsername: string;
  onSelect: (username: string) => void;
};

/** Sample shops with their current live status, to check the realtime flow in one click. */
export default function TiktokWatchlist({ darkMode, activeUsername, onSelect }: TiktokWatchlistProps) {
  const [items, setItems] = useState<TiktokWatchItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    const load = () =>
      getTiktokWatchlist(abort.signal)
        .then((next) => {
          setItems(next);
          setError("");
        })
        .catch((reason: unknown) => {
          if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : "Không tải được danh sách.");
        });
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => {
      abort.abort();
      window.clearInterval(timer);
    };
  }, []);

  const liveFirst = [...items].sort((a, b) => Number(b.state === "live") - Number(a.state === "live"));

  return (
    <div>
      <div className={`mb-2 text-xs font-semibold ${darkMode ? "text-white/80" : "text-slate-700"}`}>Tài khoản mẫu để kiểm tra</div>
      {error ? <div className="text-xs text-red-400">{error}</div> : null}
      <div className="flex flex-wrap gap-2">
        {liveFirst.map((item) => (
          <button
            key={item.username}
            type="button"
            title={item.nickname}
            aria-pressed={item.username === activeUsername}
            onClick={() => onSelect(item.username)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              item.username === activeUsername
                ? "border-cyan-500 bg-cyan-600 text-white"
                : darkMode
                  ? "border-white/10 bg-slate-900/60 text-white/80 hover:bg-white/10"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${item.state === "live" ? "bg-red-500" : "bg-slate-400"}`} />
            @{item.username}
            <span className="opacity-70">
              {STATE_TEXT[item.state]}
              {item.state === "live" ? ` · ${(item.viewerCount ?? 0).toLocaleString()}` : ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
