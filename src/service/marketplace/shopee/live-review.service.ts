import type { LiveValues } from "../../../common/util/shopee-live-request";

export const example: LiveValues = {
  title: "Ưu đãi cuối tuần",
  description: "Bộ chăm sóc da",
  cover_image_url: "https://example.com/cover.jpg",
  session_id: "190823645",
  domain_id: "1",
  is_test: "true",
  ai_stream: "false",
  item_id: "832155",
  shop_id: "2026",
  item_list: "832155, 2026\n832156, 2026",
  offset: "0",
  page_size: "20",
  item_set_id: "301",
  item_set_ids: "301",
  content: "Chào mừng bạn đến với phiên live!",
  ban_user_id: "702",
  unban_user_id: "702",
};
export type Output = Record<string, unknown>;
const now = () => Math.floor(Date.now() / 1000);
const catalog = [
  "Serum B5",
  "Kem chống nắng SPF 50+",
  "Sữa rửa mặt",
  "Nước cân bằng trà xanh",
  "Dầu tẩy trang",
  "Kem dưỡng phục hồi",
].map((name, i) => ({
  item_id: String(832155 + i),
  shop_id: "2026",
  name,
  image_url: "https://example.com/item.jpg",
  price: { currency: "VND", current_price: 189000 + i * 10000, original_price: 249000 },
  affiliate: { commission_rate: 0.05, is_campaign: false },
}));
export function createMock() {
  let session = {
    session_id: example.session_id,
    title: example.title,
    description: example.description,
    cover_image_url: example.cover_image_url,
    status: 1,
    is_test: true,
    create_time: now() - 3900,
    update_time: now() - 3600,
    start_time: now() - 3600,
    end_time: 0,
  };
  let items = catalog.slice(0, 4);
  let pinned: (typeof catalog)[number] | undefined = items[0];
  const banned = new Set<string>();
  const comments = [
    {
      comment_id: "900",
      user_id: "702",
      username: "Minh Anh",
      content: "Có mã giảm giá không shop?",
      timestamp: now() - 300,
    },
    ...[
      ["Ngọc Mai", "Da nhạy cảm có dùng B5 được không ạ?"],
      ["Tú Anh", "Mình vừa đặt combo serum và kem dưỡng."],
      ["An Nhiên", "Shop ghim giúp em kem chống nắng nhé!"],
      ["Thanh Hà", "Đơn từ bao nhiêu được miễn phí vận chuyển?"],
      ["Hoàng My", "Còn set chăm sóc da buổi tối không shop?"],
    ].map(([username, content], i) => ({
      username,
      content,
      comment_id: String(901 + i),
      user_id: String(703 + i),
      timestamp: now() - 240 + i * 54,
    })),
  ];
  return (name: string, v: LiveValues): Output => {
    const offset = Number(v.offset || 0),
      limit = Number(v.page_size || 20);
    const page = (list: unknown[]) => ({
      more: offset + limit < list.length,
      next_offset: Math.min(offset + limit, list.length),
      list: list.slice(offset, offset + limit),
    });
    const details = {
      title: v.title,
      description: v.description ?? "",
      cover_image_url: v.cover_image_url,
      is_test: v.is_test === "true",
    };
    const listed = items.map((item, i) => ({ ...item, item_no: i + 1 }));
    switch (name) {
      case "upload_image":
        return { image_url: example.cover_image_url };
      case "create_session":
        session = {
          ...details,
          session_id: String(Number(session.session_id) + 1),
          status: 0,
          create_time: now(),
          update_time: now(),
          start_time: 0,
          end_time: 0,
        };
        items = [];
        pinned = undefined;
        banned.clear();
        comments.length = 0;
        return { session_id: session.session_id };
      case "update_session":
        Object.assign(session, details, { update_time: now() });
        break;
      case "start_session":
        session.status = 1;
        session.start_time = now();
        session.end_time = 0;
        break;
      case "end_session":
        session.status = 2;
        session.end_time = now();
        break;
      case "get_session_detail":
        return {
          ...session,
          share_url: "https://example.com/live",
          stream_url_list: [{ domain_id: "1", push_key: "***", push_url: "***", play_url: "***" }],
        };
      case "add_item_list":
      case "delete_item_list":
      case "update_item_list": {
        const chosen = v.item_list
          .trim()
          .split(/\r?\n/)
          .map((line) => {
            const [item_id, shop_id] = line.trim().split(/[,\s]+/);
            return (
              catalog.find((p) => p.item_id === item_id && p.shop_id === shop_id) ?? {
                ...catalog[0],
                name: "Sản phẩm " + item_id,
                item_id,
                shop_id,
              }
            );
          });
        const rest = items.filter(
          (i) => !chosen.some((j) => i.item_id === j.item_id && i.shop_id === j.shop_id),
        );
        items = name === "delete_item_list" ? rest : name === "add_item_list" ? [...rest, ...chosen] : chosen;
        pinned = items.find((i) => i.item_id === pinned?.item_id && i.shop_id === pinned.shop_id);
        break;
      }
      case "get_item_count":
        return { item_count: items.length, max_item_count: 100 };
      case "get_item_list":
        return page(listed);
      case "update_show_item":
        pinned = items.find((i) => i.item_id === v.item_id && i.shop_id === v.shop_id);
        if (!pinned) throw Error("Thêm sản phẩm vào phiên trước khi ghim.");
        break;
      case "delete_show_item":
        pinned = undefined;
        break;
      case "get_show_item":
        return { has_show_item: !!pinned, item: pinned };
      case "get_recent_item_list":
        return page(catalog.map((p, i) => ({ ...p, item_no: i + 1 })));
      case "get_like_item_list":
        return page(catalog.filter((p) => p.name.toLowerCase().includes(v.keyword?.toLowerCase() || "")));
      case "get_item_set_list":
        return page(
          [{ item_set_id: "301", item_set_name: "Skincare", item_count: catalog.length }].filter((p) =>
            p.item_set_name.toLowerCase().includes(v.keyword?.toLowerCase() || ""),
          ),
        );
      case "get_item_set_item_list":
        return page(v.item_set_id === "301" ? catalog : []);
      case "apply_item_set":
        if (
          !v.item_set_ids
            .split(",")
            .map((s) => s.trim())
            .includes("301")
        )
          throw Error("Bộ mẫu có ID 301.");
        items = catalog.slice();
        pinned = items.find((i) => i.item_id === pinned?.item_id && i.shop_id === pinned.shop_id);
        break;
      case "review_banned":
        return { ids: [...banned] };
      case "get_session_metric":
        if (session.session_id !== example.session_id)
          return {
            gmv: 0,
            orders: 0,
            views: 0,
            ccu: 0,
            atc: 0,
            ctr: 0,
            co: 0,
            engage_ccu_1m: 0,
            peak_ccu: 0,
            likes: 0,
            comments: comments.length,
            shares: 0,
            avg_viewing_duration: 0,
          };
        return {
          gmv: 28650000,
          orders: 186,
          views: 24810,
          ccu: session.status === 1 ? 1284 : 0,
          atc: 542,
          ctr: 0.084,
          co: 0.032,
          engage_ccu_1m: session.status === 1 ? 381 : 0,
          peak_ccu: 1682,
          likes: 12590,
          comments: comments.length,
          shares: 348,
          avg_viewing_duration: 96,
        };
      case "get_session_item_metric":
        return page(
          items.map((item, i) => ({
            item,
            metric:
              session.session_id === example.session_id
                ? { item_clicks: 620 - i * 65, atc: 167 - i * 21, sold_items: 63 - i * 11 }
                : { item_clicks: 0, atc: 0, sold_items: 0 },
          })),
        );
      case "get_latest_comment_list":
        return { list: comments.slice(offset), next_offset: comments.length };
      case "post_comment": {
        const comment_id = String(901 + comments.length);
        if (banned.has("101")) throw Error("Người gửi đã bị chặn trong phiên này.");
        comments.push({
          comment_id,
          username: "Live AI",
          user_id: "101",
          content: v.content,
          timestamp: now(),
        });
        return { comment_id };
      }
      case "ban_user_comment":
        banned.add(v.ban_user_id);
        break;
      case "unban_user_comment":
        banned.delete(v.unban_user_id);
        break;
      default:
        throw Error("API không hỗ trợ.");
    }
    return {};
  };
}
