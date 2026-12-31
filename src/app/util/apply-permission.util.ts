import type { Permission } from "../../common/type/app.type";

type Guard = <Args extends unknown[], R>(
  permission: Permission,
  action: (...args: Args) => R
) => (...args: Args) => R | undefined;

type AnyAction = (...args: never[]) => unknown;

/**
 * Return a copy of `slice` where every listed action key is wrapped with `guard(permission, ...)`.
 */
const guardKeys = <T extends Record<string, unknown>, K extends keyof T>(
  slice: T,
  keys: readonly K[],
  permission: Permission,
  guard: Guard
): T => {
  const next = { ...slice };
  keys.forEach((key) => {
    const action = slice[key];
    if (typeof action === "function") {
      next[key] = guard(permission, action as AnyAction) as T[K];
    }
  });
  return next;
};

const STREAM_ACTIONS = [
  "onCoverChange",
  "onCreateSession",
  "onStartStream",
  "onEndStream",
  "onGenerateUrl",
  "onConnectObs",
  "onDisconnectObs",
  "onSwitchObsScene",
  "onAttachTiktokLiveUrl",
  "onDetachTiktokLiveUrl",
] as const;

const PRODUCT_ACTIONS = [
  "toggleProduct",
  "handleSelectAllProducts",
  "addProduct",
  "applySet",
  "showProduct",
  "removeProduct",
] as const;

const COMMENT_ACTIONS = ["sendComment", "refreshComments"] as const;

const SHOPEE_LIVE_ACTIONS = ["onStartShopeeSession", "onEndShopeeSession"] as const;

export const guardSessionActions = <T extends Record<(typeof STREAM_ACTIONS)[number], unknown>>(session: T, guard: Guard) =>
  guardKeys(session, STREAM_ACTIONS, "controlStream", guard);

export const guardProductActions = <T extends Record<(typeof PRODUCT_ACTIONS)[number], unknown>>(product: T, guard: Guard) =>
  guardKeys(product, PRODUCT_ACTIONS, "manageProducts", guard);

export const guardCommentActions = <T extends Record<(typeof COMMENT_ACTIONS)[number], unknown>>(comment: T, guard: Guard) =>
  guardKeys(comment, COMMENT_ACTIONS, "moderateComments", guard);

export const guardShopeeLiveActions = <T extends Record<(typeof SHOPEE_LIVE_ACTIONS)[number], unknown>>(
  shopeeLive: T,
  guard: Guard
) => guardKeys(shopeeLive, SHOPEE_LIVE_ACTIONS, "controlStream", guard);
