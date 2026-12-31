import { readFileSync } from "node:fs";
import http from "node:http";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { createRoomHub } from "./tiktok/hub.js";
import { getRoom, normalizeUsername } from "./tiktok/room.js";
import { liveSnapshot } from "./tiktok/snapshot.js";

const app = express();
const server = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "*";
const CLIENT_ORIGINS = CLIENT_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3001);
const WATCHLIST = JSON.parse(readFileSync(new URL("./tiktok/watchlist.json", import.meta.url), "utf8"));
const WATCHLIST_REFRESH_MS = 180_000;

const corsOriginMatcher = (origin, callback) => {
  if (!origin || CLIENT_ORIGINS.includes("*") || CLIENT_ORIGINS.includes(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error(`CORS blocked for origin: ${origin}`));
};

app.use(cors({ origin: corsOriginMatcher }));
app.use(express.json());

app.get("/health", (_, res) => {
  res.json({ ok: true, service: "tiktok-live-realtime", rooms: hub.size, time: new Date().toISOString() });
});

app.get("/api/tiktok/live-snapshot", liveSnapshot);

const watchlist = new Map(WATCHLIST.map((username) => [username, { username, state: "unknown" }]));
let watchlistRefreshedAt = 0;

const refreshWatchlist = () => {
  if (Date.now() - watchlistRefreshedAt < WATCHLIST_REFRESH_MS) return;
  watchlistRefreshedAt = Date.now();
  for (const username of WATCHLIST) {
    getRoom(username, { background: true }).then(
      ({ state, nickname, viewerCount }) => watchlist.set(username, { username, state, nickname, viewerCount }),
      (error) => {
        // Keep the last known state and try again once TikTok accepts calls.
        watchlistRefreshedAt = Date.now() - WATCHLIST_REFRESH_MS + (error.retryAfter || 30_000);
      },
    );
  }
};

/**
 * Sample accounts with their live status, for checking the realtime flow at any time.
 * Answers at once with what is known; the refresh fills in behind it, one account at a time.
 */
app.get("/api/tiktok/watchlist", (_, res) => {
  refreshWatchlist();
  res.json([...watchlist.values()]);
});

// The built UI. Without a build, say so instead of answering "Cannot GET /".
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
app.get("/", (_, res) => {
  res.status(503).type("text/plain").send("Chưa có bản build giao diện. Chạy: npm run build");
});

const hub = createRoomHub();
const io = new Server(server, {
  cors: {
    origin: corsOriginMatcher,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  let unsubscribe = null;

  const leave = () => {
    unsubscribe?.();
    unsubscribe = null;
  };

  socket.on("setUsername", (payload) => {
    leave();
    const username = normalizeUsername(payload?.username);
    if (!username) {
      socket.emit("tiktokStatus", {
        status: "error",
        username: "",
        message: "Username TikTok không hợp lệ.",
        timestamp: Date.now(),
      });
      return;
    }
    unsubscribe = hub.subscribe(username, (event, message) => socket.emit(event, message));
  });

  socket.on("clearUsername", leave);
  socket.on("disconnect", leave);
});

server.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
