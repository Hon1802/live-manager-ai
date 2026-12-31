import { useEffect, useRef, useState } from "react";
import { getTiktokSnapshot, type TiktokStream } from "../../service/tiktok-live.service";

const ERROR_RETRY_MS = 6_000;
const OFFLINE_RETRY_MS = 30_000;
const STALL_MS = 15_000;

type Playback = { destroy: () => void };

/** Play the platform's own pull URL. FLV needs Media Source; iPhone Safari falls back to native HLS. */
const play = async (video: HTMLVideoElement, stream: TiktokStream, onError: (message: string) => void): Promise<Playback> => {
  const { default: mpegts } = await import("mpegts.js");

  if (stream.flv && mpegts.isSupported()) {
    mpegts.LoggingControl.enableAll = false;
    const player = mpegts.createPlayer(
      { type: "flv", isLive: true, url: stream.flv },
      { liveBufferLatencyChasing: true, liveBufferLatencyMaxLatency: 4, liveBufferLatencyMinRemain: 1, autoCleanupSourceBuffer: true },
    );
    player.on(mpegts.Events.ERROR, (type: string, detail: string) => onError(`${type}: ${detail}`));
    player.on(mpegts.Events.LOADING_COMPLETE, () => onError("Luồng video đã dừng"));
    player.attachMediaElement(video);
    player.load();
    return { destroy: () => player.destroy() };
  }

  if (stream.hls && video.canPlayType("application/vnd.apple.mpegurl")) {
    const handleError = () => onError("Không phát được HLS");
    video.addEventListener("error", handleError);
    video.src = stream.hls;
    return {
      destroy: () => {
        video.removeEventListener("error", handleError);
        video.removeAttribute("src");
        video.load();
      },
    };
  }

  throw new Error("Trình duyệt này không phát được luồng TikTok.");
};

/** Mount with `key={username}`: each account gets its own player. */
export default function TiktokLivePlayer({ username }: { username: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("Đang tải video...");
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let disposed = false;
    let playback: Playback | null = null;
    let retryTimer = 0;
    let lastProgressAt = 0;
    const abort = new AbortController();

    const stop = () => {
      playback?.destroy();
      playback = null;
    };

    const retry = (text: string, delay: number) => {
      if (disposed) return;
      stop();
      setIsPlaying(false);
      setMessage(text);
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(() => void start(), delay);
    };

    const start = async () => {
      try {
        const snapshot = await getTiktokSnapshot(username, abort.signal);
        if (disposed) return;
        if (snapshot.status !== "connected") {
          const isOffline = snapshot.status === "disconnected";
          retry(snapshot.message || "Chưa có video.", isOffline ? OFFLINE_RETRY_MS : ERROR_RETRY_MS);
          return;
        }
        if (!snapshot.stream) {
          retry("TikTok không trả link video cho phòng này.", OFFLINE_RETRY_MS);
          return;
        }

        lastProgressAt = Date.now();
        const next = await play(video, snapshot.stream, (text) => retry(`${text}. Đang nối lại...`, ERROR_RETRY_MS));
        if (disposed) {
          next.destroy();
          return;
        }
        playback = next;
        // Browsers only autoplay muted video; the viewer turns sound on with the controls.
        video.muted = true;
        await video.play().catch(() => {});
      } catch (error) {
        retry(error instanceof Error ? error.message : "Không tải được video.", ERROR_RETRY_MS);
      }
    };

    const onProgress = () => {
      lastProgressAt = Date.now();
      setIsPlaying(true);
    };
    video.addEventListener("timeupdate", onProgress);

    const stallTimer = window.setInterval(() => {
      if (!playback || document.hidden) {
        lastProgressAt = Date.now();
        return;
      }
      if (video.paused && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        lastProgressAt = Date.now(); // paused by the viewer
        return;
      }
      if (Date.now() - lastProgressAt > STALL_MS) retry("Video bị đứng. Đang nối lại...", 0);
    }, 3_000);

    void start();

    return () => {
      disposed = true;
      abort.abort();
      window.clearTimeout(retryTimer);
      window.clearInterval(stallTimer);
      video.removeEventListener("timeupdate", onProgress);
      stop();
    };
  }, [username]);

  return (
    <>
      <video ref={videoRef} controls muted playsInline aria-label={`Livestream TikTok của @${username}`} className="h-full w-full object-contain" />
      {isPlaying ? null : (
        <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-white/85">
          {message}
        </div>
      )}
    </>
  );
}
