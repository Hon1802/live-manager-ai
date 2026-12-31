// Mock of the Shopee livestream backend used by livestream-admin
// (start/end manual session, session_status, session_metrics, sessions history,
// reply settings + preview, livestream config). State lives in memory for the tab.
import { DEFAULT_VISIBLE_PRODUCT_COUNT, seedProducts } from "../../../common/constant/mock-data.constant";
import type {
  ShopeeLiveConfig,
  ShopeeManualSessionStatus,
  ShopeeMetricSnapshot,
  ShopeeRealtimeSessionMetrics,
  ShopeeReplyPreview,
  ShopeeReplySettings,
  ShopeeSessionItemMetric,
  ShopeeSessionMetricValues,
  ShopeeSessionSummary,
  ShopeeSessionSummaryDetail,
} from "../../../common/type/shopee-live.type";
import { shopeeSessionHistorySeed } from "../../../data/shopee/livestream/session-history.data";
import {
  defaultShopeeLiveConfig,
  defaultShopeeReplySettings,
  PIN_DELAY_MAX_SECONDS,
  shopeeQaSeed,
} from "../../../data/shopee/livestream/reply.data";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const latency = () => delay(250 + Math.floor(Math.random() * 350));
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const ZERO_SHOPEE_METRIC: ShopeeSessionMetricValues = {
  gmv: 0, ctr: 0, co: 0, orders: 0, atc: 0, ccu: 0, engageCcu1m: 0, peakCcu: 0,
  likes: 0, comments: 0, shares: 0, views: 0, avgViewingDuration: 0,
};

const IDLE_STATUS: ShopeeManualSessionStatus = {
  active: false, sessionId: null, chatRoomId: null, sessionStatus: null,
  workerAlive: true, polling: false, lastPolledAt: null, startedAt: null,
};

const liveProducts = () => seedProducts.slice(0, DEFAULT_VISIBLE_PRODUCT_COUNT).filter((p) => p.stock > 0);

const freshItems = (): ShopeeSessionItemMetric[] =>
  liveProducts().map((p) => ({
    itemId: p.id,
    name: p.name,
    currentPrice: p.price,
    originalPrice: Math.round((p.price * 1.25) / 1000) * 1000,
    itemClicks: 0,
    atc: 0,
    soldItems: 0,
  }));

let status: ShopeeManualSessionStatus = { ...IDLE_STATUS };
let metric: ShopeeSessionMetricValues = { ...ZERO_SHOPEE_METRIC };
let items: ShopeeSessionItemMetric[] = freshItems();
let snapshots: ShopeeMetricSnapshot[] = [];
let sessionTitle = "";
let history: ShopeeSessionSummary[] = [...shopeeSessionHistorySeed];
let replySettings: ShopeeReplySettings = { ...defaultShopeeReplySettings };
let liveConfig: ShopeeLiveConfig = { ...defaultShopeeLiveConfig };

// ---------- manual session ----------

export const getManualSessionStatus = async (): Promise<ShopeeManualSessionStatus> => {
  await latency();
  if (status.active) status = { ...status, lastPolledAt: new Date().toISOString() };
  return status;
};

export const startManualSession = async (chatRoomId: string, title: string): Promise<ShopeeManualSessionStatus> => {
  await latency();
  const roomId = chatRoomId.trim();
  if (!/^\d{6,}$/.test(roomId)) throw new Error("Chat room ID must be at least 6 digits.");
  if (status.active) throw new Error("A Shopee session is already running for this shop.");

  const now = new Date();
  const sessionId = `SP-${now.getTime().toString().slice(-8)}`;
  status = {
    active: true, sessionId, chatRoomId: roomId, sessionStatus: "ongoing",
    workerAlive: true, polling: true, lastPolledAt: now.toISOString(), startedAt: now.toISOString(),
  };
  metric = { ...ZERO_SHOPEE_METRIC, ccu: rand(20, 60) };
  items = freshItems();
  snapshots = [];
  sessionTitle = title.trim() || `Live Shopee ${now.toLocaleDateString("vi-VN")}`;
  return status;
};

export const endManualSession = async (host: string): Promise<{ sessionId: string; totalComments: number }> => {
  await latency();
  if (!status.active || !status.sessionId) throw new Error("No running Shopee session to end.");

  const summary: ShopeeSessionSummary = {
    ...metric,
    ccu: 0,
    engageCcu1m: 0,
    sessionId: status.sessionId,
    title: sessionTitle,
    host,
    isTest: false,
    isManual: true,
    startedAt: status.startedAt || new Date().toISOString(),
    endedAt: new Date().toISOString(),
    endReason: "normal",
  };
  history = [summary, ...history];
  detailCache.set(summary.sessionId, { summary, items: items.map((i) => ({ ...i })), snapshots: [...snapshots] });

  const result = { sessionId: status.sessionId, totalComments: metric.comments };
  status = { ...IDLE_STATUS };
  return result;
};

// ---------- realtime metrics ----------

const tickItems = (newOrders: number, newAtc: number, newClicks: number) => {
  for (let i = 0; i < newClicks; i += 1) items[rand(0, items.length - 1)].itemClicks += 1;
  for (let i = 0; i < newAtc; i += 1) items[rand(0, items.length - 1)].atc += 1;
  let gmvDelta = 0;
  for (let i = 0; i < newOrders; i += 1) {
    const item = items[rand(0, items.length - 1)];
    const qty = Math.random() < 0.2 ? 2 : 1;
    item.soldItems += qty;
    gmvDelta += item.currentPrice * qty;
  }
  return gmvDelta;
};

const tickMetric = () => {
  const ccu = clamp(metric.ccu + rand(-25, 45), 15, 1600);
  const newViews = rand(Math.floor(ccu * 0.05), Math.floor(ccu * 0.15)) + 1;
  const newClicks = rand(0, Math.ceil(newViews * 0.12));
  const newAtc = rand(0, Math.ceil(newClicks * 0.6));
  const newOrders = rand(0, Math.ceil(newAtc * 0.5));
  const gmvDelta = items.length ? tickItems(newOrders, newAtc, newClicks) : 0;

  const views = metric.views + newViews;
  const orders = metric.orders + newOrders;
  const clicks = items.reduce((s, i) => s + i.itemClicks, 0);
  metric = {
    gmv: metric.gmv + gmvDelta,
    ctr: views ? Number(((clicks / views) * 100).toFixed(2)) : 0,
    co: clicks ? Number(((orders / clicks) * 100).toFixed(2)) : 0,
    orders,
    atc: metric.atc + newAtc,
    ccu,
    engageCcu1m: Math.round(ccu * (0.3 + Math.random() * 0.2)),
    peakCcu: Math.max(metric.peakCcu, ccu),
    likes: metric.likes + rand(ccu, ccu * 4),
    comments: metric.comments + rand(0, Math.ceil(ccu * 0.08)),
    shares: metric.shares + rand(0, 3),
    views,
    avgViewingDuration: clamp(metric.avgViewingDuration + rand(-5, 12), 30, 900),
  };
  const { gmv, orders: o, views: v, comments, likes, atc } = metric;
  snapshots = [...snapshots, { capturedAt: new Date().toISOString(), gmv, orders: o, views: v, comments, likes, atc, ccu }].slice(-120);
};

export const getRealtimeSessionMetrics = async (): Promise<ShopeeRealtimeSessionMetrics | null> => {
  await latency();
  if (!status.active || !status.sessionId) return null;
  tickMetric();
  return {
    sessionId: status.sessionId,
    isManual: true,
    title: sessionTitle,
    startedAt: status.startedAt,
    metric: { ...metric },
    items: items.map((i) => ({ ...i })).sort((a, b) => b.soldItems - a.soldItems),
    metricUpdatedAt: new Date().toISOString(),
  };
};

// ---------- history / report ----------

const detailCache = new Map<string, ShopeeSessionSummaryDetail>();

/** Deterministic pseudo-random from a string, so a past session always renders the same detail. */
const seeded = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

const buildDetail = (summary: ShopeeSessionSummary): ShopeeSessionSummaryDetail => {
  const r = seeded(summary.sessionId);
  const weights = liveProducts().map(() => 0.2 + r());
  const total = weights.reduce((s, w) => s + w, 0);
  const detailItems = liveProducts().map((p, idx) => {
    const share = weights[idx] / total;
    return {
      itemId: p.id,
      name: p.name,
      currentPrice: p.price,
      originalPrice: Math.round((p.price * 1.25) / 1000) * 1000,
      itemClicks: Math.round(summary.views * (summary.ctr / 100) * share),
      atc: Math.round(summary.atc * share),
      soldItems: Math.round((summary.gmv * share) / p.price),
    };
  }).sort((a, b) => b.soldItems - a.soldItems);

  const start = new Date(summary.startedAt).getTime();
  const end = new Date(summary.endedAt).getTime();
  const points = 24;
  const detailSnapshots = Array.from({ length: points }, (_, i) => {
    const progress = (i + 1) / points;
    const curve = progress ** (1.1 + r() * 0.3);
    return {
      capturedAt: new Date(start + ((end - start) * (i + 1)) / points).toISOString(),
      gmv: Math.round(summary.gmv * curve),
      orders: Math.round(summary.orders * curve),
      views: Math.round(summary.views * progress),
      comments: Math.round(summary.comments * curve),
      likes: Math.round(summary.likes * curve),
      atc: Math.round(summary.atc * curve),
      ccu: Math.round(summary.peakCcu * (0.35 + 0.65 * Math.sin(Math.PI * progress)) * (0.85 + r() * 0.15)),
    };
  });
  return { summary, items: detailItems, snapshots: detailSnapshots };
};

export const getSessionHistory = async (): Promise<ShopeeSessionSummary[]> => {
  await latency();
  return [...history];
};

export const getSessionDetail = async (sessionId: string): Promise<ShopeeSessionSummaryDetail | null> => {
  await latency();
  const summary = history.find((s) => s.sessionId === sessionId);
  if (!summary) return null;
  if (!detailCache.has(sessionId)) detailCache.set(sessionId, buildDetail(summary));
  return detailCache.get(sessionId) || null;
};

// ---------- livestream config (auto pin / AI comment) ----------

export const getLiveConfig = async (): Promise<ShopeeLiveConfig> => {
  await latency();
  return { ...liveConfig };
};

export const patchLiveConfig = async (patch: Partial<ShopeeLiveConfig>): Promise<ShopeeLiveConfig> => {
  await latency();
  liveConfig = {
    ...liveConfig,
    ...patch,
    pinDelaySeconds: clamp(Math.round(patch.pinDelaySeconds ?? liveConfig.pinDelaySeconds), 0, PIN_DELAY_MAX_SECONDS),
  };
  return { ...liveConfig };
};

/** Sync read for the comment simulator (auto-pin badge). */
export const peekLiveConfig = (): ShopeeLiveConfig => liveConfig;

// ---------- auto reply ----------

export const getReplySettings = async (): Promise<ShopeeReplySettings> => {
  await latency();
  return { ...replySettings, detailFields: [...replySettings.detailFields] };
};

export const saveReplySettings = async (next: ShopeeReplySettings): Promise<ShopeeReplySettings> => {
  await latency();
  if (!next.templateAnswer.includes("{answer}")) throw new Error("Answer template must contain {answer}.");
  if (next.maxRepliesPerMinute < 1 || next.maxRepliesPerMinute > 30) throw new Error("Max replies per minute must be 1–30.");
  replySettings = { ...next, detailFields: [...next.detailFields] };
  return getReplySettings();
};

const QUESTION_HINTS = ["?", "không", "ko", "k ", "bao nhiêu", "sao", "nào", "còn", "có ", "được"];

export const isQuestionText = (text: string): boolean => {
  const t = ` ${text.toLowerCase()} `;
  return QUESTION_HINTS.some((hint) => t.includes(hint));
};

const formatPrice = (value: number) => `${value.toLocaleString("vi-VN")}đ`;

const buildDetailText = (settings: ShopeeReplySettings, productId?: number): string => {
  const product = seedProducts.find((p) => p.id === productId);
  if (!product) return "";
  const original = Math.round((product.price * 1.25) / 1000) * 1000;
  const parts: string[] = [];
  if (settings.detailFields.includes("name")) parts.push(product.name);
  if (settings.detailFields.includes("current_price")) parts.push(`giá ${formatPrice(product.price)}`);
  if (settings.detailFields.includes("original_price")) parts.push(`giá gốc ${formatPrice(original)}`);
  if (settings.detailFields.includes("discount_percent")) parts.push(`giảm ${Math.round((1 - product.price / original) * 100)}%`);
  return parts.length ? `(${parts.join(", ")})` : "";
};

/** Same idea as POST /reply_settings/preview: what the worker would post for a comment. */
export const previewReply = (
  settings: ShopeeReplySettings,
  username: string,
  question: string,
  productId?: number
): ShopeeReplyPreview => {
  const q = question.toLowerCase();
  const matched = shopeeQaSeed.find((qa) => qa.keywords.some((k) => q.includes(k)));
  const isQuestion = isQuestionText(question);
  const isFallback = !matched;
  const showDetail =
    settings.detailMode === "always" || (settings.detailMode === "when_no_answer" && isFallback);
  const detail = showDetail ? buildDetailText(settings, matched?.productId ?? productId) : "";
  const template = isFallback ? settings.templateFallback : settings.templateAnswer;
  const content = template
    .replaceAll("{user}", username || "bạn")
    .replaceAll("{question}", question)
    .replaceAll("{answer}", matched?.answer || "")
    .replaceAll("{detail}", detail)
    .replace(/\s+/g, " ")
    .trim();

  return {
    content,
    isFallback,
    isQuestion,
    matchedQaId: matched?.id || "",
    wouldReply: settings.enabled && isQuestion,
  };
};

export const getQaEntries = () => shopeeQaSeed;
