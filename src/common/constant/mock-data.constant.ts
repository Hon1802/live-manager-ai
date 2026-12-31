import type {
  CommentItem,
  MockAccount,
  ManagementPlatform,
  Product,
} from "../type/app.type";

/**
 * Product catalog (VND). The first DEFAULT_VISIBLE_PRODUCT_COUNT items are listed
 * by default, the rest are revealed one by one via "Add Products".
 */
export const seedProducts: Product[] = [
  { id: 1, sku: "ECT-TS-001", category: "Thời trang", name: "Áo thun cotton oversize", price: 189000, stock: 120 },
  { id: 2, sku: "ECT-HP-002", category: "Điện tử", name: "Tai nghe Bluetooth chống ồn", price: 590000, stock: 45 },
  { id: 3, sku: "ECT-SR-003", category: "Mỹ phẩm", name: "Serum Vitamin C 30ml", price: 329000, stock: 80 },
  { id: 4, sku: "ECT-SC-004", category: "Mỹ phẩm", name: "Kem chống nắng SPF50+", price: 245000, stock: 150 },
  { id: 5, sku: "ECT-BP-005", category: "Phụ kiện", name: "Balo laptop chống nước", price: 459000, stock: 18 },
  { id: 6, sku: "ECT-BT-006", category: "Gia dụng", name: "Bình giữ nhiệt inox 750ml", price: 199000, stock: 64 },
  { id: 7, sku: "ECT-LP-007", category: "Gia dụng", name: "Đèn bàn LED cảm ứng", price: 279000, stock: 32 },
  { id: 8, sku: "ECT-SN-008", category: "Thời trang", name: "Giày sneaker trắng basic", price: 690000, stock: 25 },
  { id: 9, sku: "ECT-SW-009", category: "Điện tử", name: "Đồng hồ thông minh theo dõi sức khoẻ", price: 890000, stock: 12 },
  { id: 10, sku: "ECT-LS-010", category: "Mỹ phẩm", name: "Son kem lì 5 màu", price: 159000, stock: 200 },
  { id: 11, sku: "ECT-PB-011", category: "Điện tử", name: "Sạc dự phòng 20.000mAh", price: 399000, stock: 0 },
  { id: 12, sku: "ECT-TW-012", category: "Gia dụng", name: "Bộ khăn tắm cotton 3 chiếc", price: 229000, stock: 70 },
];

export const DEFAULT_VISIBLE_PRODUCT_COUNT = 6;

/**
 * Mock login accounts (all use password "123456").
 * Full list + test scenarios: docs/test-accounts.md
 */
export const mockAccounts: MockAccount[] = [
  {
    id: 1,
    role: "Admin",
    email: "admin@livestream.test",
    password: "123456",
    name: "Quản trị viên",
    shopName: "Cửa hàng Livestream",
    platforms: ["Tiktok", "Shopee"],
    defaultPlatform: "Tiktok",
    status: "active",
  },
  {
    id: 2,
    role: "Operator",
    email: "operator@livestream.test",
    password: "123456",
    name: "Điều phối viên",
    shopName: "Cửa hàng Livestream",
    platforms: ["Tiktok", "Shopee"],
    defaultPlatform: "Tiktok",
    status: "active",
  },
  {
    id: 3,
    role: "Operator",
    email: "shopee@livestream.test",
    password: "123456",
    name: "Livestream Shopee",
    shopName: "Shopee Store",
    platforms: ["Shopee"],
    defaultPlatform: "Shopee",
    status: "active",
  },
  {
    id: 4,
    role: "Operator",
    email: "tiktok@livestream.test",
    password: "123456",
    name: "Livestream TikTok",
    shopName: "TikTok Creator Shop",
    platforms: ["Tiktok"],
    defaultPlatform: "Tiktok",
    status: "active",
  },
  {
    id: 5,
    role: "Moderator",
    email: "moderator@livestream.test",
    password: "123456",
    name: "Comment Moderator",
    shopName: "Cửa hàng Livestream",
    platforms: ["Tiktok", "Shopee"],
    defaultPlatform: "Tiktok",
    status: "active",
  },
  {
    id: 6,
    role: "Viewer",
    email: "viewer@livestream.test",
    password: "123456",
    name: "Brand Viewer",
    shopName: "Cửa hàng Livestream",
    platforms: ["Tiktok", "Shopee"],
    defaultPlatform: "Shopee",
    status: "active",
  },
  {
    id: 7,
    role: "Operator",
    email: "locked@livestream.test",
    password: "123456",
    name: "Locked Account",
    shopName: "Cửa hàng Livestream",
    platforms: ["Tiktok"],
    defaultPlatform: "Tiktok",
    status: "locked",
  },
];

const seedComment = (
  id: number,
  platform: ManagementPlatform,
  user: string,
  text: string,
  time: string,
  sentiment: CommentItem["sentiment"]
): CommentItem => ({ id, platform, user, text, time, sentiment });

export const initialCommentsByPlatform: Record<ManagementPlatform, CommentItem[]> = {
  Shopee: [
    seedComment(1, "Shopee", "sp_viewer_01", "Shop ơi áo thun còn size M không?", "10:12", "question"),
    seedComment(2, "Shopee", "sp_viewer_02", "Cho xin link serum vitamin C với", "10:13", "positive"),
    seedComment(3, "Shopee", "linh.nguyen", "Kem chống nắng này da dầu dùng được không ạ?", "10:14", "question"),
    seedComment(4, "Shopee", "minhtuan_92", "Đã chốt 2 bình giữ nhiệt, ship nhanh nha shop", "10:15", "positive"),
    seedComment(5, "Shopee", "sp_viewer_17", "Voucher freeship còn không shop?", "10:16", "question"),
    seedComment(6, "Shopee", "thao.pham", "Balo màu đen đẹp quá", "10:17", "neutral"),
  ],
  // TikTok comments come from the realtime socket bridge — no mock data.
  Tiktok: [],
};
