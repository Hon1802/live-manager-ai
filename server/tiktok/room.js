/**
 * TikTok room lookup through the web API behind the /live page (same source as monitor-livestream).
 * One plain GET returns live status, room id, viewers and the pull URLs, so it does not use up
 * the signing quota that a TikTokLiveConnection costs.
 */
const ROOM_API = "https://www.tiktok.com/api-live/user/room/?aid=1988&sourceType=54&uniqueId=";
const HEADERS = {
  accept: "application/json, text/plain, */*",
  referer: "https://www.tiktok.com/",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
};
const LIVE_STATUS = 2; // 2 live, 4 ended
const USER_NOT_FOUND = 19881007;
const QUALITIES = ["origin", "uhd", "hd", "sd", "ld"]; // best first; "ao" is audio only
const REQUEST_TIMEOUT_MS = 8000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** "@name", "name" or a tiktok.com/@name/live link -> "name"; "" when it is not a valid username. */
export const normalizeUsername = (value) => {
  const text = String(value ?? "").trim();
  const name = text.match(/tiktok\.com\/@([^/?#]+)/i)?.[1] ?? text.replace(/^@/, "");
  return /^[A-Za-z0-9._]{2,24}$/.test(name) ? name : "";
};

export const pickStream = (liveRoom) => {
  let qualities;
  try {
    qualities = JSON.parse(liveRoom.streamData.pull_data.stream_data).data ?? {};
  } catch {
    return null;
  }
  for (const quality of QUALITIES) {
    const main = qualities[quality]?.main;
    if (main?.flv || main?.hls) return { quality, flv: main.flv || "", hls: main.hls || "" };
  }
  return null;
};

export const parseRoom = (username, body) => {
  if (body?.statusCode === USER_NOT_FOUND) return { username, state: "not_found" };
  const user = body?.data?.user;
  const liveRoom = body?.data?.liveRoom;
  if (body?.statusCode !== 0 || !user) throw new Error(`TikTok room API statusCode ${body?.statusCode}`);

  const info = { username, nickname: user.nickname || username, title: liveRoom?.title || "" };
  if (liveRoom?.status !== LIVE_STATUS) return { ...info, state: "offline" };
  return {
    ...info,
    state: "live",
    roomId: String(user.roomId || ""),
    viewerCount: Number(liveRoom.liveRoomStats?.userCount) || 0,
    startedAt: Number(liveRoom.startTime) * 1000 || undefined,
    stream: pickStream(liveRoom),
  };
};

export class TiktokThrottledError extends Error {
  constructor(retryAfter) {
    super("TikTok đang tạm giới hạn lượt gọi từ máy chủ này.");
    this.retryAfter = retryAfter;
  }
}

/**
 * Cached, rate-limited lookups. TikTok answers a burst (about 10 calls at once) with an empty 403
 * and keeps refusing for 25-50 s, so calls run one at a time (1.5 s apart held in testing, 0.5 s did not) and stop while refused.
 */
export const createRoomLookup = ({
  fetchImpl = fetch,
  gapMs = 1_500,
  cacheMs = 15_000,
  staleMs = 600_000,
  cooldownMs = 30_000,
} = {}) => {
  const cache = new Map(); // username -> { room, at }
  const pending = new Map(); // username -> promise
  const queue = [];
  let running = false;
  let blockedUntil = 0;

  const request = async (username) => {
    const wait = blockedUntil - Date.now();
    if (wait > 0) throw new TiktokThrottledError(wait);

    const response = await fetchImpl(ROOM_API + encodeURIComponent(username), {
      headers: HEADERS,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    if (!text || response.status === 403 || response.status === 429) {
      blockedUntil = Date.now() + cooldownMs;
      throw new TiktokThrottledError(cooldownMs);
    }
    return parseRoom(username, JSON.parse(text));
  };

  const drain = async () => {
    if (running) return;
    running = true;
    while (queue.length) {
      const job = queue.shift();
      const calledTiktok = blockedUntil <= Date.now();
      await request(job.username).then(job.resolve, job.reject);
      if (calledTiktok && queue.length) await sleep(gapMs);
    }
    running = false;
  };

  const load = (username, background) => {
    const promise = new Promise((resolve, reject) => {
      const job = { username, resolve, reject };
      if (background) queue.push(job);
      else queue.unshift(job);
    })
      .then((room) => {
        cache.set(username, { room, at: Date.now() });
        return room;
      })
      .finally(() => pending.delete(username));
    pending.set(username, promise);
    void drain();
    return promise;
  };

  /** A shop someone opens may already be waiting in the background queue: move it to the front. */
  const promote = (username) => {
    const index = queue.findIndex((job) => job.username === username);
    if (index > 0) queue.unshift(...queue.splice(index, 1));
  };

  /**
   * `fresh` skips the cache (after a stream ended); `background` lets other lookups go first.
   * When TikTok refuses, the last known room is returned with `stale: true`, except for `fresh`.
   */
  return async (username, { fresh = false, background = false } = {}) => {
    for (const [key, entry] of cache) if (Date.now() - entry.at > staleMs) cache.delete(key);
    const known = cache.get(username);
    if (known && !fresh && Date.now() - known.at < cacheMs) return known.room;
    if (!background) promote(username);
    try {
      return await (pending.get(username) ?? load(username, background));
    } catch (error) {
      if (known && !fresh) return { ...known.room, stale: true };
      throw error;
    }
  };
};

export const getRoom = createRoomLookup();
