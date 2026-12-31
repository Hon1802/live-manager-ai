import { TikTokLiveConnection } from "tiktok-live-connector";
import { toChat, toGift, toTotalLikes, toViewers } from "./events.js";
import { getRoom } from "./room.js";

const DEFAULTS = {
  offlineRetryMs: 30_000,
  minRetryMs: 5_000,
  maxRetryMs: 60_000,
  // A page reload re-subscribes within this time and keeps the same TikTok connection.
  idleCloseMs: 5_000,
  historySize: 100,
  seenSize: 1_000,
};

const createConnection = (username) =>
  new TikTokLiveConnection(username, {
    processInitialData: true,
    fetchRoomInfoOnConnect: false,
    enableExtendedGiftInfo: false,
  });

/**
 * One TikTok connection per username, shared by every browser tab watching it.
 * A listener is `(event, payload) => void` with events tiktokStatus, chat, like, viewer, gift.
 * It reconnects by itself: with back-off after errors, every 30 s while the shop is offline.
 */
export const createRoomHub = ({ lookup = getRoom, connect = createConnection, ...overrides } = {}) => {
  const options = { ...DEFAULTS, ...overrides };
  const rooms = new Map();

  const open = (username) => {
    const listeners = new Set();
    const history = [];
    const seen = new Set();
    const last = {}; // latest status / like / viewer, replayed to a listener that joins later
    let connection = null;
    let timer = null;
    let idleTimer = null;
    let failures = 0;
    let needsFreshRoom = false;
    let closed = false;

    const emit = (event, payload) => {
      const message = { ...payload, timestamp: payload.timestamp ?? Date.now() };
      if (event === "chat") {
        history.push(message);
        if (history.length > options.historySize) history.shift();
      } else if (event !== "gift") {
        last[event] = message;
      }
      for (const listener of listeners) listener(event, message);
    };

    const setStatus = (status, message) => emit("tiktokStatus", { status, username, message });

    /** TikTok replays recent messages after a reconnect. */
    const isNew = (id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      if (seen.size > options.seenSize) seen.delete(seen.values().next().value);
      return true;
    };

    const dropConnection = () => {
      const current = connection;
      connection = null;
      if (current) Promise.resolve(current.disconnect()).catch(() => {});
    };

    const retryIn = (ms) => {
      clearTimeout(timer);
      if (!closed) timer = setTimeout(start, ms);
    };

    const fail = (error) => {
      dropConnection();
      if (closed) return;
      failures += 1;
      needsFreshRoom = true;
      const backoff = Math.min(options.maxRetryMs, options.minRetryMs * 2 ** (failures - 1));
      const wait = Math.max(backoff, Number(error?.retryAfter) || 0);
      const reason = String(error?.message || error || "Unknown error").split("\n")[0];
      setStatus("error", `${reason} Thử lại sau ${Math.ceil(wait / 1000)} giây.`);
      retryIn(wait);
    };

    const bind = (current) => {
      const on = (event, handler) =>
        current.on(event, (data) => {
          if (connection === current) handler(data);
        });

      on("chat", (data) => {
        const chat = toChat(data);
        if (chat && isNew(chat.id)) emit("chat", chat);
      });
      on("gift", (data) => {
        const gift = toGift(data);
        if (gift && isNew(gift.id)) emit("gift", gift);
      });
      on("like", (data) => {
        const totalLikes = toTotalLikes(data);
        if (totalLikes !== undefined) emit("like", { username, totalLikes });
      });
      on("roomUser", (data) => {
        const viewers = toViewers(data);
        if (viewers !== undefined) emit("viewer", { username, viewers });
      });
      on("streamEnd", () => {
        dropConnection();
        needsFreshRoom = true;
        setStatus("disconnected", `Phiên live của @${username} vừa kết thúc hoặc tạm dừng.`);
        retryIn(options.minRetryMs);
      });
      on("disconnected", () => fail(new Error("Mất kết nối TikTok.")));
      on("error", (error) => {
        console.warn(`[tiktok] @${username}: ${error?.info || error?.message || error}`);
      });
    };

    async function start() {
      if (closed) return;
      if (last.tiktokStatus?.status !== "disconnected") setStatus("connecting", `Đang kết nối @${username}...`);
      try {
        const room = await lookup(username, { fresh: needsFreshRoom });
        needsFreshRoom = false;
        if (closed) return;
        if (room.state !== "live") {
          failures = 0;
          setStatus(
            "disconnected",
            room.state === "not_found"
              ? `Không tìm thấy tài khoản TikTok @${username}.`
              : `@${username} hiện không live. Tự kiểm tra lại sau ${options.offlineRetryMs / 1000} giây.`,
          );
          if (room.state === "offline") retryIn(options.offlineRetryMs);
          return;
        }

        const current = connect(username);
        connection = current;
        bind(current);
        await current.connect(room.roomId || undefined);
        if (closed || connection !== current) return;
        failures = 0;
        setStatus("connected", `Đã kết nối @${username} (room ${room.roomId}).`);
      } catch (error) {
        fail(error);
      }
    }

    const close = () => {
      closed = true;
      clearTimeout(timer);
      clearTimeout(idleTimer);
      dropConnection();
      rooms.delete(username);
    };

    const subscribe = (listener) => {
      clearTimeout(idleTimer);
      for (const [event, payload] of Object.entries(last)) listener(event, payload);
      for (const chat of history) listener("chat", chat);
      listeners.add(listener);
      return () => {
        if (!listeners.delete(listener) || listeners.size) return;
        idleTimer = setTimeout(close, options.idleCloseMs);
      };
    };

    return { start, subscribe, close };
  };

  return {
    subscribe(username, listener) {
      const existing = rooms.get(username);
      if (existing) return existing.subscribe(listener);
      const room = open(username);
      rooms.set(username, room);
      const unsubscribe = room.subscribe(listener);
      void room.start();
      return unsubscribe;
    },
    closeAll() {
      for (const room of [...rooms.values()]) room.close();
    },
    get size() {
      return rooms.size;
    },
  };
};
