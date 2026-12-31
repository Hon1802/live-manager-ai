// Shopee livestream types — mirror the DTOs of the livestream-admin reference app
// (modules/shopee-live, livestream-session, livestream-reply, livestream-setup).
// Field names are camelCase here; all data is mock.

export type ShopeeManualSessionStatus = {
  active: boolean;
  sessionId: string | null;
  chatRoomId: string | null;
  /** e.g. "ongoing" | "ended" */
  sessionStatus: string | null;
  workerAlive: boolean;
  polling: boolean;
  lastPolledAt: string | null;
  startedAt: string | null;
};

export type ShopeeSessionMetricValues = {
  gmv: number;
  /** click-through rate, % */
  ctr: number;
  /** checkout (conversion) rate, % */
  co: number;
  orders: number;
  /** add-to-cart count */
  atc: number;
  /** concurrent users right now */
  ccu: number;
  engageCcu1m: number;
  peakCcu: number;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  /** seconds */
  avgViewingDuration: number;
};

export type ShopeeCumulativeMetricKey = "gmv" | "orders" | "views" | "comments" | "likes" | "atc";

export type ShopeeSessionItemMetric = {
  itemId: number;
  name: string;
  currentPrice: number;
  originalPrice: number;
  itemClicks: number;
  atc: number;
  soldItems: number;
};

export type ShopeeRealtimeSessionMetrics = {
  sessionId: string;
  isManual: boolean;
  title: string;
  startedAt: string | null;
  metric: ShopeeSessionMetricValues;
  items: ShopeeSessionItemMetric[];
  metricUpdatedAt: string;
};

export type ShopeeSessionSummary = ShopeeSessionMetricValues & {
  sessionId: string;
  title: string;
  host: string;
  isTest: boolean;
  isManual: boolean;
  startedAt: string;
  endedAt: string;
  endReason: "normal" | "interrupted";
};

export type ShopeeMetricSnapshot = Pick<
  ShopeeSessionMetricValues,
  "gmv" | "orders" | "views" | "comments" | "likes" | "atc" | "ccu"
> & { capturedAt: string };

export type ShopeeSessionSummaryDetail = {
  summary: ShopeeSessionSummary;
  items: ShopeeSessionItemMetric[];
  snapshots: ShopeeMetricSnapshot[];
};

export type ShopeeReplyDetailMode = "off" | "when_no_answer" | "always";
export type ShopeeReplyDetailField = "name" | "current_price" | "original_price" | "discount_percent";

export type ShopeeReplySettings = {
  enabled: boolean;
  templateAnswer: string;
  templateFallback: string;
  detailMode: ShopeeReplyDetailMode;
  detailFields: ShopeeReplyDetailField[];
  answerCooldownSeconds: number;
  fallbackCooldownSeconds: number;
  maxRepliesPerMinute: number;
};

export type ShopeeQaEntry = {
  id: string;
  keywords: string[];
  answer: string;
  productId?: number;
};

export type ShopeeReplyPreview = {
  content: string;
  isFallback: boolean;
  isQuestion: boolean;
  matchedQaId: string;
  wouldReply: boolean;
};

export type ShopeeLiveConfig = {
  autoPinEnabled: boolean;
  aiCommentEnabled: boolean;
  videoSignalEnabled: boolean;
  /** seconds, 0..25 */
  pinDelaySeconds: number;
};

export type ShopeeCommentLabel =
  | "question"
  | "price"
  | "size_spec"
  | "stock_shipping"
  | "purchase_intent"
  | "complaint"
  | "praise"
  | "off_topic";
