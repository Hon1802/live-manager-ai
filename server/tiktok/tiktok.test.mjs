import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { toChat, toGift, toTotalLikes, toViewers } from "./events.js";
import { createRoomHub } from "./hub.js";
import { createRoomLookup, normalizeUsername, parseRoom } from "./room.js";
import { createWatchlist } from "./watchlist.js";

const chat = (msgId, content = "xin giá") => ({
  common: { msgId, createTime: "1798711486391" },
  user: { nickname: "Dương", displayId: "duong01" },
  content,
  emotes: [],
});

test("reads connector 2.7 events and the older field names", () => {
  assert.deepEqual(toChat(chat("1")), {
    id: "1", username: "Dương", handle: "duong01", comment: "xin giá", timestamp: 1798711486391,
  });
  const old = toChat({ msgId: "9", nickname: "A", uniqueId: "a1", comment: "hi" });
  assert.deepEqual([old.id, old.username, old.handle, old.comment], ["9", "A", "a1", "hi"]);
  assert.equal(toChat(chat("2", " ")), null);
  assert.equal(toChat({ ...chat("3", ""), emotes: [{}] }).comment, "[sticker]");
  assert.equal(toViewers({ total: "86" }), 86);
  assert.equal(toViewers({ viewerCount: 5 }), 5);
  assert.equal(toViewers({}), undefined);
  assert.equal(toTotalLikes({ total: "1200", count: 3 }), 1200);
});

test("counts a gift combo once, when it ends", () => {
  const gift = { common: { msgId: "7" }, gift: { name: "Rose", type: 1 }, repeatCount: 5 };
  assert.equal(toGift({ ...gift, repeatEnd: 0 }), null);
  assert.equal(toGift({ ...gift, repeatEnd: 1 }).repeatCount, 5);
});

test("parses room status and picks the best video stream", () => {
  const stream_data = JSON.stringify({ data: { ao: { main: { flv: "audio" } }, hd: { main: { flv: "hd.flv", hls: "hd.m3u8" } } } });
  const body = (status) => ({
    statusCode: 0,
    data: {
      user: { nickname: "Shop", roomId: "77" },
      liveRoom: { status, startTime: 1, liveRoomStats: { userCount: 9 }, streamData: { pull_data: { stream_data } } },
    },
  });
  const live = parseRoom("shop", body(2));
  assert.deepEqual([live.state, live.roomId, live.viewerCount], ["live", "77", 9]);
  assert.deepEqual(live.stream, { quality: "hd", flv: "hd.flv", hls: "hd.m3u8" });
  assert.equal(parseRoom("shop", body(4)).state, "offline");
  assert.equal(parseRoom("shop", { statusCode: 19881007 }).state, "not_found");
  assert.throws(() => parseRoom("shop", { statusCode: 10201 }));
});

test("accepts names, @names and live links only", () => {
  assert.equal(normalizeUsername(" @focallure.vn "), "focallure.vn");
  assert.equal(normalizeUsername("https://www.tiktok.com/@hannaholala/live?x=1"), "hannaholala");
  for (const bad of ["", "a b", "../etc", "x&y=1", undefined]) assert.equal(normalizeUsername(bad), "");
});

const setup = (overrides = {}) => {
  const connections = [];
  const hub = createRoomHub({
    lookup: async () => ({ state: "live", roomId: "77" }),
    connect: () => {
      const connection = new EventEmitter();
      connection.connect = async () => {};
      connection.disconnect = async () => { connection.closed = true; };
      connections.push(connection);
      return connection;
    },
    minRetryMs: 10,
    offlineRetryMs: 10,
    idleCloseMs: 10,
    ...overrides,
  });
  const watch = (name = "shop") => {
    const events = [];
    const stop = hub.subscribe(name, (event, payload) => events.push([event, payload]));
    return { stop, of: (event) => events.filter(([e]) => e === event).map(([, p]) => p) };
  };
  return { hub, connections, watch };
};

test("tabs share one connection; late tabs get history; duplicates are dropped", async (t) => {
  const { hub, connections, watch } = setup();
  t.after(() => hub.closeAll());
  const first = watch();
  await sleep(5);
  connections[0].emit("chat", chat("1"));
  connections[0].emit("chat", chat("1"));
  const second = watch();
  connections[0].emit("chat", chat("2"));
  assert.equal(connections.length, 1);
  assert.deepEqual(first.of("chat").map((c) => c.id), ["1", "2"]);
  assert.deepEqual(second.of("chat").map((c) => c.id), ["1", "2"]);
  assert.equal(second.of("tiktokStatus").at(-1).status, "connected");

  first.stop();
  await sleep(20);
  assert.equal(hub.size, 1);
  second.stop();
  await sleep(20);
  assert.equal(hub.size, 0);
  assert.equal(connections[0].closed, true);
});

test("reconnects after a dropped connection", async (t) => {
  const { hub, connections, watch } = setup();
  t.after(() => hub.closeAll());
  const tab = watch();
  await sleep(5);
  connections[0].emit("disconnected");
  assert.equal(tab.of("tiktokStatus").at(-1).status, "error");
  await sleep(30);
  assert.equal(connections.length, 2);
  assert.equal(tab.of("tiktokStatus").at(-1).status, "connected");
});

test("waits while offline and connects once the shop goes live", async (t) => {
  let live = false;
  const { hub, connections, watch } = setup({
    lookup: async () => (live ? { state: "live", roomId: "77" } : { state: "offline" }),
  });
  t.after(() => hub.closeAll());
  const tab = watch();
  await sleep(5);
  assert.equal(tab.of("tiktokStatus").at(-1).status, "disconnected");
  assert.equal(connections.length, 0);
  live = true;
  await sleep(30);
  assert.equal(tab.of("tiktokStatus").at(-1).status, "connected");
});

const reply = (status, body) => ({ status, text: async () => (body ? JSON.stringify(body) : "") });
const offline = { statusCode: 0, data: { user: { nickname: "Shop" }, liveRoom: { status: 4 } } };

test("room lookups run one at a time, share calls and put the watched shop first", async () => {
  const calls = [];
  let active = 0;
  const lookup = createRoomLookup({
    gapMs: 1,
    fetchImpl: async (url) => {
      active += 1;
      assert.equal(active, 1);
      calls.push(url.split("uniqueId=")[1]);
      await sleep(2);
      active -= 1;
      return reply(200, offline);
    },
  });
  await Promise.all([
    lookup("aa", { background: true }),
    lookup("bb", { background: true }),
    lookup("cc", { background: true }),
    lookup("watched"),
    lookup("watched"),
    lookup("cc"),
  ]);
  await lookup("aa");
  assert.deepEqual(calls, ["aa", "cc", "watched", "bb"]);
});

test("stops calling while TikTok refuses, and serves the last known room", async () => {
  let refuse = false;
  let calls = 0;
  const lookup = createRoomLookup({
    gapMs: 0,
    cacheMs: 0,
    cooldownMs: 30,
    fetchImpl: async () => {
      calls += 1;
      return refuse ? reply(403) : reply(200, offline);
    },
  });
  await lookup("known");
  refuse = true;
  assert.equal((await lookup("known")).stale, true);
  await assert.rejects(lookup("other"), (error) => error.retryAfter > 0);
  await assert.rejects(lookup("known", { fresh: true }));
  assert.equal(calls, 2);
  refuse = false;
  await sleep(40);
  assert.equal((await lookup("other")).state, "offline");
});

test("watchlist answers with what is known and waits only as long as asked", async () => {
  let release;
  let calls = 0;
  const read = createWatchlist({
    usernames: ["fast", "slow"],
    lookup: (username) => {
      calls += 1;
      const room = { state: "live", nickname: username, viewerCount: 3 };
      return username === "fast" ? Promise.resolve(room) : new Promise((resolve) => (release = () => resolve(room)));
    },
  });
  const states = (items) => items.map((item) => item.state);
  assert.deepEqual(states(await read()), ["unknown", "unknown"]);
  assert.deepEqual(states(await read(10)), ["live", "unknown"]);
  setTimeout(() => release(), 5);
  assert.deepEqual(states(await read(1_000)), ["live", "live"]);
  await read(10);
  assert.equal(calls, 2);
});

test("watchlist keeps the last state when TikTok refuses, then asks again", async () => {
  let refuse = false;
  let calls = 0;
  const read = createWatchlist({
    usernames: ["shop"],
    refreshMs: 0,
    lookup: async () => {
      calls += 1;
      if (refuse) throw Object.assign(new Error("throttled"), { retryAfter: 10_000 });
      return { state: "offline" };
    },
  });
  assert.equal((await read(100))[0].state, "offline");
  refuse = true;
  assert.equal((await read(100))[0].state, "offline");
  await read(100);
  assert.equal(calls, 2);
});
