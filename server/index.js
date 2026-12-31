import http from "node:http";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { createRoomHub } from "./tiktok/hub.js";
import { normalizeUsername } from "./tiktok/room.js";
import { liveSnapshot } from "./tiktok/snapshot.js";
import { readWatchlist } from "./tiktok/watchlist.js";

const app = express();
const server = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "*";
const CLIENT_ORIGINS = CLIENT_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3001);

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

/**
 * Sample accounts with their live status, for checking the realtime flow at any time.
 * Answers at once with what is known; the refresh fills in behind it, one account at a time.
 */
app.get("/api/tiktok/watchlist", async (_, res) => {
  res.json(await readWatchlist());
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
