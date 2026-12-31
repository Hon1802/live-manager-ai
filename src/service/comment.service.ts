import type { CommentItem, CommentSentiment, ManagementPlatform } from "../common/type/app.type";
import type { ShopeeCommentLabel } from "../common/type/shopee-live.type";
import { DEFAULT_VISIBLE_PRODUCT_COUNT, seedProducts } from "../common/constant/mock-data.constant";
import { isQuestionText, peekLiveConfig } from "./marketplace/shopee/shopee-live-mock.service";

const shopeeMockPool = [
  "Shopee Live có voucher không shop?",
  "Xin mã freeship 0đ với ạ",
  "Mẫu này có size M không?",
  "Shop pin giúp em sản phẩm này nhé",
  "Serum dùng cho da nhạy cảm được không?",
  "Đã đặt 1 balo, khi nào giao vậy shop?",
  "Giá này rẻ quá, chốt luôn",
  "Bình giữ nhiệt giữ nóng được bao lâu?",
  "Shop có đổi trả trong 7 ngày không?",
  "Combo 2 kem chống nắng có giảm thêm không?",
  "Hàng giao chậm quá, đặt 5 ngày chưa tới",
  "Tai nghe đẹp quá shop ơi",
  "Inbox zalo 09xx để nhận quà miễn phí",
];

const viewerNamePool = ["linh", "tuan", "thao", "minh", "huong", "nam", "trang", "duc", "vy", "khoa"];

const LABEL_KEYWORDS: Record<Exclude<ShopeeCommentLabel, "off_topic" | "question">, string[]> = {
  price: ["giá", "bao nhiêu", "voucher", "mã", "giảm", "rẻ"],
  size_spec: ["size", "kích thước", "màu", "chất", "dung tích"],
  stock_shipping: ["còn hàng", "còn", "ship", "giao", "freeship", "hết hàng"],
  purchase_intent: ["chốt", "đặt", "mua", "lấy", "link", "pin"],
  complaint: ["chậm", "lỗi", "tệ", "hỏng", "chưa tới"],
  praise: ["đẹp", "tốt", "ok", "thích", "xinh"],
};

const SPAM_PATTERN = /(zalo|inbox|\b0\d{2,3}x+\b|miễn phí 100%)/i;

/** Keyword-based stand-in for the AI comment classifier of livestream-admin. */
export const labelShopeeComment = (text: string): string[] => {
  const t = text.toLowerCase();
  const labels = (Object.keys(LABEL_KEYWORDS) as (keyof typeof LABEL_KEYWORDS)[]).filter((label) =>
    LABEL_KEYWORDS[label].some((k) => t.includes(k))
  ) as string[];
  if (isQuestionText(text)) labels.unshift("question");
  return labels.length ? labels : ["off_topic"];
};

export const isSpamComment = (text: string): boolean => SPAM_PATTERN.test(text);

/** Product mentioned by the comment, used by the auto-pin simulation. */
const findMentionedProductId = (text: string): number | null => {
  const t = text.toLowerCase();
  const product = seedProducts
    .slice(0, DEFAULT_VISIBLE_PRODUCT_COUNT)
    .find((p) => p.name.toLowerCase().split(" ").slice(0, 2).every((w) => t.includes(w)) || t.includes(p.name.toLowerCase().split(" ")[0]));
  return product ? product.id : null;
};

/** Add Shopee-only fields: labels, spam flag, auto-pinned product. */
export const enrichShopeeComment = (comment: CommentItem): CommentItem => {
  const isSpam = isSpamComment(comment.text);
  const config = peekLiveConfig();
  const pinnedItemId = !isSpam && config.autoPinEnabled ? findMentionedProductId(comment.text) : null;
  return { ...comment, labels: labelShopeeComment(comment.text), isSpam, pinnedItemId };
};

const detectSentiment = (text: string): CommentSentiment => {
  const normalized = text.toLowerCase();
  if (normalized.includes("?") || normalized.includes("không") || normalized.includes("ko")) {
    return "question";
  }

  if (normalized.includes("xin") || normalized.includes("giúp") || normalized.includes("tốt")) {
    return "positive";
  }

  return "neutral";
};

export const createManualComment = async (
  platform: ManagementPlatform,
  user: string,
  text: string
): Promise<CommentItem> => {
  const comment: CommentItem = {
    id: Date.now(),
    user,
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    platform,
    sentiment: detectSentiment(text),
  };
  return platform === "Shopee" ? enrichShopeeComment(comment) : comment;
};

/** Simulated incoming Shopee live comment (TikTok comments come from the real socket bridge). */
export const getMockIncomingComment = async (platform: ManagementPlatform): Promise<CommentItem> => {
  const text = shopeeMockPool[Math.floor(Math.random() * shopeeMockPool.length)];
  const prefix = "sp_viewer";

  return enrichShopeeComment({
    id: Date.now() + Math.random(),
    user:
      Math.random() < 0.5
        ? `${prefix}_${Math.floor(Math.random() * 100)}`
        : `${viewerNamePool[Math.floor(Math.random() * viewerNamePool.length)]}.${Math.floor(Math.random() * 99)}`,
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    platform,
    sentiment: detectSentiment(text),
  });
};
