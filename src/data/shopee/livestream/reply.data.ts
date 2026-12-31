import type { ShopeeLiveConfig, ShopeeQaEntry, ShopeeReplySettings } from "../../../common/type/shopee-live.type";

/** Same defaults as livestream-admin `DEFAULT_REPLY_SETTINGS`. */
export const defaultShopeeReplySettings: ShopeeReplySettings = {
  enabled: true,
  templateAnswer: 'Shop nhìn thấy bạn {user} hỏi "{question}", shop xin phép trả lời: {answer} {detail}',
  templateFallback:
    "Shop thấy bạn {user} hỏi, về vấn đề này shop tạm thời chưa có câu trả lời, " +
    "bạn vui lòng nhắn tin cho shop qua Shopee Chat để được giải đáp {detail}",
  detailMode: "when_no_answer",
  detailFields: ["name", "current_price"],
  answerCooldownSeconds: 90,
  fallbackCooldownSeconds: 180,
  maxRepliesPerMinute: 8,
};

export const defaultShopeeLiveConfig: ShopeeLiveConfig = {
  autoPinEnabled: true,
  aiCommentEnabled: false,
  videoSignalEnabled: true,
  pinDelaySeconds: 5,
};

export const PIN_DELAY_MAX_SECONDS = 25;

/** Q&A mapping (keyword -> answer), like livestream-mapping QA tab. */
export const shopeeQaSeed: ShopeeQaEntry[] = [
  { id: "QA-01", keywords: ["size", "sz", "kích thước"], answer: "áo có đủ size S, M, L, XL; bạn cao 1m60 nặng 50kg mặc size M vừa đẹp nhé.", productId: 1 },
  { id: "QA-02", keywords: ["freeship", "phí ship", "ship"], answer: "đơn từ 150k được freeship, áp mã FREESHIP ở giỏ hàng nha.", },
  { id: "QA-03", keywords: ["voucher", "mã giảm", "mã"], answer: "shop đang có mã LIVE50K giảm 50k cho đơn từ 399k, chỉ áp dụng trong live.", },
  { id: "QA-04", keywords: ["da dầu", "da nhạy cảm", "da mụn"], answer: "kem chống nắng kết cấu mỏng nhẹ, kiềm dầu tốt, da nhạy cảm dùng được.", productId: 4 },
  { id: "QA-05", keywords: ["serum", "vitamin c"], answer: "serum vitamin C 15% dùng buổi sáng trước kem chống nắng nhé.", productId: 3 },
  { id: "QA-06", keywords: ["đổi trả", "bảo hành"], answer: "shop hỗ trợ đổi trả trong 7 ngày nếu lỗi do nhà sản xuất.", },
  { id: "QA-07", keywords: ["giữ nhiệt", "giữ nóng", "giữ lạnh"], answer: "bình giữ nóng 12 tiếng, giữ lạnh 24 tiếng ạ.", productId: 6 },
  { id: "QA-08", keywords: ["chống nước", "balo"], answer: "balo vải chống nước, có ngăn laptop 15.6 inch.", productId: 5 },
];
