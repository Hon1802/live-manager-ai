import type { ShopeeReplyDetailField, ShopeeReplyDetailMode } from "../../../common/type/shopee-live.type";

export const DETAIL_MODE_LABEL: Record<ShopeeReplyDetailMode, string> = {
  off: "Never add product detail",
  when_no_answer: "Add detail only when there is no answer",
  always: "Always add product detail",
};

export const DETAIL_FIELD_LABEL: Record<ShopeeReplyDetailField, string> = {
  name: "Product name",
  current_price: "Current price",
  original_price: "Original price",
  discount_percent: "Discount %",
};

export const REPLY_PLACEHOLDERS = ["{user}", "{question}", "{answer}", "{detail}"];

export const toggleItem = <T,>(list: T[], item: T): T[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
