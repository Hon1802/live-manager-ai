import type { ManagementPlatform, MarketplaceShopProfile, RealtimeMetrics, StreamHealth } from "../../../common/type/app.type";
import {
  generateShopeeMockStreamUrl,
  getShopeeMockMetrics,
  getShopeeMockShopProfile,
  getShopeeMockStreamHealth,
} from "../shopee/shopee-mock.service";
import {
  generateTiktokMockStreamUrl,
  getTiktokMockMetrics,
  getTiktokMockShopProfile,
  getTiktokMockStreamHealth,
} from "../tiktok/tiktok-mock.service";

type MarketplaceMockAdapter = {
  getShopProfile: () => Promise<MarketplaceShopProfile>;
  getRealtimeMetrics: () => RealtimeMetrics;
  getStreamHealth: () => StreamHealth;
  generateStreamUrl: () => string;
  getCommentAutoRefreshMs: () => number;
};

const shopeeAdapter: MarketplaceMockAdapter = {
  getShopProfile: getShopeeMockShopProfile,
  getRealtimeMetrics: getShopeeMockMetrics,
  getStreamHealth: getShopeeMockStreamHealth,
  generateStreamUrl: generateShopeeMockStreamUrl,
  getCommentAutoRefreshMs: () => 5000,
};

const tiktokAdapter: MarketplaceMockAdapter = {
  getShopProfile: getTiktokMockShopProfile,
  getRealtimeMetrics: getTiktokMockMetrics,
  getStreamHealth: getTiktokMockStreamHealth,
  generateStreamUrl: generateTiktokMockStreamUrl,
  getCommentAutoRefreshMs: () => 3500,
};

const adapters: Record<ManagementPlatform, MarketplaceMockAdapter> = {
  Shopee: shopeeAdapter,
  Tiktok: tiktokAdapter,
};

export const getMarketplaceMockAdapter = (platform: ManagementPlatform): MarketplaceMockAdapter => {
  return adapters[platform];
};
