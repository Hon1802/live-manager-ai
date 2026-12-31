/**
 * Real-data check: npm run check:tiktok [-- username ...]
 * Looks up every watchlist account, then listens to the live ones at the same time and counts events.
 */
import { readFileSync } from "node:fs";
import { createRoomHub } from "./hub.js";
import { getRoom, normalizeUsername } from "./room.js";

const LISTEN_MS = 30_000;
const MAX_LISTEN = 4; // each connection uses the free Euler Stream signing quota

const args = process.argv.slice(2).map(normalizeUsername).filter(Boolean);
const usernames = args.length ? args : JSON.parse(readFileSync(new URL("./watchlist.json", import.meta.url), "utf8"));

const checkVideo = async (stream) => {
  const url = stream?.flv || stream?.hls;
  if (!url) return "no url";
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const { value } = await response.body.getReader().read();
    return response.ok && value?.length ? `ok (${stream.quality})` : `http ${response.status}`;
  } catch (error) {
    return error.message;
  }
};

const rows = await Promise.all(
  usernames.map(async (username) => {
    try {
      const room = await getRoom(username).catch(async (error) => {
        if (!error.retryAfter) throw error;
        await new Promise((resolve) => setTimeout(resolve, error.retryAfter + 500));
        return getRoom(username);
      });
      return { username, state: room.state, viewers: room.viewerCount, video: room.state === "live" ? await checkVideo(room.stream) : "" };
    } catch (error) {
      return { username, state: "unknown", video: error.message };
    }
  }),
);

const targets = rows.filter((row) => row.state === "live").sort((a, b) => b.viewers - a.viewers).slice(0, MAX_LISTEN);
const hub = createRoomHub();
for (const row of targets) {
  Object.assign(row, { comments: 0, viewerUpdates: 0, likes: 0 });
  hub.subscribe(row.username, (event, payload) => {
    if (event === "tiktokStatus") row.realtime = payload.status === "error" ? payload.message : payload.status;
    if (event === "viewer") row.viewerUpdates += 1;
    if (event === "like") row.likes = payload.totalLikes;
    if (event === "chat") {
      row.comments += 1;
      row.lastComment = `${payload.username}: ${payload.comment}`.slice(0, 40);
    }
  });
}

if (targets.length) {
  console.log(`Listening to ${targets.map((row) => row.username).join(", ")} for ${LISTEN_MS / 1000}s...`);
  await new Promise((resolve) => setTimeout(resolve, LISTEN_MS));
}
console.table(rows);

const broken = targets.filter((row) => row.realtime !== "connected" || !row.video.startsWith("ok"));
if (!targets.length) console.log("No live account right now: realtime was not checked.");
process.exit(broken.length || !targets.length ? 1 : 0);
