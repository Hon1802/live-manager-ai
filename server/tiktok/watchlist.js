import { getRoom } from "./room.js";

/** Sample accounts shown in the TikTok panel and used by `npm run check:tiktok`. */
export const WATCHLIST = [
  "unidry_official",
  "bongbachtuyet.official",
  "suahatveyo",
  "frisovietnam",
  "vinamilk.official",
  "samsungvietnam",
  "lorealparis_vn",
  "larocheposayvn",
  "focallure.vn",
  "hannaholala",
];

/**
 * Live status of the sample accounts. TikTok is asked one account at a time, so a full refresh takes a while:
 * reading returns what is known, after waiting at most `waitMs` for a running refresh.
 * A long-running server needs no wait. A Vercel function does, because it may be frozen once it has answered.
 */
export const createWatchlist = ({ usernames = WATCHLIST, lookup = getRoom, refreshMs = 180_000 } = {}) => {
  const items = new Map(usernames.map((username) => [username, { username, state: "unknown" }]));
  let refreshedAt = 0;
  let running = null;

  const refresh = () => {
    if (running || Date.now() - refreshedAt < refreshMs) return;
    refreshedAt = Date.now();
    running = Promise.all(
      usernames.map((username) =>
        lookup(username, { background: true }).then(
          ({ state, nickname, viewerCount }) => items.set(username, { username, state, nickname, viewerCount }),
          (error) => {
            // Keep the last known state and try again once TikTok accepts calls.
            refreshedAt = Date.now() - refreshMs + (error.retryAfter || 30_000);
          },
        ),
      ),
    ).finally(() => {
      running = null;
    });
  };

  return async (waitMs = 0) => {
    refresh();
    if (running && waitMs) {
      let timer;
      await Promise.race([running, new Promise((resolve) => (timer = setTimeout(resolve, waitMs)))]);
      clearTimeout(timer);
    }
    return [...items.values()];
  };
};

export const readWatchlist = createWatchlist();
