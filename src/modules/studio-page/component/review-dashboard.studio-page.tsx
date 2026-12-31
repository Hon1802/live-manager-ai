import { useState } from "react";
import {
  AudioLines,
  LogOut,
  CircleDollarSign,
  ShoppingBag,
  Eye,
  Users,
  LayoutDashboard,
  MessagesSquare,
  Boxes,
  CodeXml,
  RefreshCcw,
  Send,
  Pin,
  PinOff,
  Plus,
  Trash2,
  ShieldBan,
  ShieldCheck,
  Radio,
  Square,
  Play,
  ArrowUpRight,
} from "lucide-react";
import { createMock, example, type Output } from "../../../service/marketplace/shopee/live-review.service";
import type { LiveValues } from "../../../common/util/shopee-live-request";
import LiveReview from "./live-review.studio-page";
import { clearAuthSession } from "../../../common/util/auth-session";
import "./review.css";

const sections = ["Tổng quan", "Sản phẩm", "Bình luận", "Kiểm tra API"];
const icons = [LayoutDashboard, Boxes, MessagesSquare, CodeXml];
type Product = { item_id: string; shop_id: string; name: string; price: { current_price: number } };
type Message = { user_id: string; comment_id: string; username: string; content: string; timestamp: number };
const money = (v: number) => v.toLocaleString("vi-VN") + " ₫";
function Trend({ empty }: { empty: boolean }) {
  const [metric, setMetric] = useState("Người xem");
  const counts =
    metric === "Người xem"
      ? [
          195, 330, 260, 420, 580, 430, 515, 480, 805, 740, 690, 934, 810, 990, 1080, 1020, 1230, 1180, 1090,
          1360, 1280, 1550, 1682, 1410, 1284,
        ]
      : [
          2, 7, 10, 13, 19, 26, 36, 38, 42, 53, 56, 62, 74, 81, 88, 101, 111, 122, 131, 142, 151, 167, 171,
          180, 186,
        ];
  const max = metric === "Người xem" ? 2000 : 200;
  const coords = counts.map((v, i) => [52 + i * 23, 188 - (168 * v) / max]);
  const line = coords
    .map(([x, y], i) =>
      i
        ? "C" + (x - 12) + " " + coords[i - 1][1] + " " + (x - 12) + " " + y + " " + x + " " + y
        : "M" + x + " " + y,
    )
    .join(" ");
  return (
    <section className="rv-box rv-trend">
      <div className="rv-row">
        <h2>Diễn biến phiên</h2>
        <select aria-label="Chỉ số" value={metric} onChange={(e) => setMetric(e.target.value)}>
          <option>Người xem</option>
          <option>Đơn hàng</option>
        </select>
      </div>
      {empty ? (
        <p>Chưa có dữ liệu cho phiên mới.</p>
      ) : (
        <svg viewBox="0 0 632 224" role="img" aria-label={metric + " trong 60 phút đầu của phiên mẫu"}>
          <defs>
            <linearGradient id="purple" x2="0" y2="1">
              <stop stopColor="#8060f9" stopOpacity=".32" />
              <stop offset="1" stopColor="#8060f9" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path d={"M52 " + (20 + 42 * i) + "h552"} stroke="#e3e0ea" strokeDasharray="4 4" />
              <text x="40" y={24 + 42 * i} textAnchor="end">
                {max - (i * max) / 4}
              </text>
              <text x={52 + i * 138} y="216" textAnchor="middle">
                {i * 15} phút
              </text>
            </g>
          ))}
          <path d={line + " L604 188 H52Z"} fill="url(#purple)" />
          <path d={line} fill="none" stroke="#7050e8" strokeWidth="3" />
          {coords.map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r={i === 24 ? 5 : 2} fill="#7050e8">
              <title>
                {counts[i]} · {i * 2.5} phút
              </title>
            </circle>
          ))}
        </svg>
      )}
    </section>
  );
}
export default function ReviewStudio() {
  const [closed, setClosed] = useState(false);
  function logout() {
    if (location.protocol !== "file:" && location.pathname.endsWith("/review.html")) {
      clearAuthSession();
      location.replace("./");
    } else {
      setClosed(true);
    }
  }
  if (closed) return (
    <div className="grid min-h-screen place-items-center bg-violet-950 p-5 text-center text-white">
      <section>
        <h1 className="text-2xl font-bold">Đã kết thúc phiên</h1>
        <p className="my-4">Bạn có thể đóng cửa sổ này hoặc mở lại phiên mẫu.</p>
        <button className="rounded-xl bg-lime-200 px-5 py-3 font-bold text-violet-950" onClick={() => setClosed(false)}>Mở lại phiên</button>
      </section>
    </div>
  );
  return <Dashboard onLogout={logout} />;
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState(0);
  const [mock, setMock] = useState(createMock);
  const [generation, setGeneration] = useState(0);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const read = (name: string) => mock(name, { ...example, page_size: "100" });
  const session = read("get_session_detail");
  const metrics = read("get_session_metric") as Record<string, number>;
  const items = read("get_item_list").list as Product[];
  const products = read("get_recent_item_list").list as Product[];
  const current = read("get_show_item").item as Product | undefined;
  const comments = (read("get_latest_comment_list").list as Message[]).slice().reverse();
  const banned = read("review_banned").ids as string[];
  function call(name: string, values: LiveValues): Output {
    const result = mock(name, values);
    setRevision((n) => n + 1);
    setNotice("Đã chạy " + name + " · Mô phỏng");
    return result;
  }
  function reset() {
    setMock(() => createMock());
    setGeneration((n) => n + 1);
    setMessage("");
    setSearch("");
    setTab(0);
    setRevision(0);
    setNotice("Đã khôi phục phiên mẫu");
  }
  function navigate(i: number) {
    setTab(i);
    setNotice("");
    window.scrollTo(0, 0);
  }
  const kpis = [
    ["Doanh thu", money(metrics.gmv)],
    ["Đơn hàng", metrics.orders],
    ["Lượt xem", metrics.views.toLocaleString("vi-VN")],
    ["Đang xem", metrics.ccu.toLocaleString("vi-VN")],
  ];
  const list =
    tab === 1
      ? [
          ...items,
          ...products.filter((p) => !items.some((i) => i.item_id === p.item_id && i.shop_id === p.shop_id)),
        ]
      : items;
  return (
    <div className="rv" data-dark="false">
      <aside className="rv-nav">
        <div className="rv-logo">
          <AudioLines /> Hệ thống quản lý Live&nbsp;AI
        </div>
        <nav>
          {sections.map((s, i) => {
            const Icon = icons[i];
            return (
              <button key={s} aria-current={tab === i ? "page" : undefined} onClick={() => navigate(i)}>
                <Icon />
                {s}
              </button>
            );
          })}
        </nav>
        <div className="rv-profile">
          <b>AI</b>
          <div>
            Live AI<small>Shopee · VN</small>
          </div>
        </div>
      </aside>
      <main>
        <div className="rv-row rv-heading">
          <h1>{sections[tab]}</h1>
          <div className="rv-tools">
            <span>Dữ liệu mẫu</span>
            <button onClick={reset} title="Khôi phục phiên mẫu">
              <RefreshCcw />
              Đặt lại
            </button>
            <button type="button" onClick={onLogout}>
              <LogOut /> Đăng xuất
            </button>
          </div>
        </div>
        <p className="rv-info" role="status">
          {notice || "Dữ liệu mô phỏng trong trình duyệt. Thao tác không ảnh hưởng đến Shopee."}
        </p>
        {tab === 0 && (
          <>
            <div className="rv-hero">
              <div>
                <div className="rv-status">
                  <Radio /> Shopee Live{" "}
                  <b>{["Bản nháp", "Đang phát", "Đã kết thúc"][Number(session.status)]}</b>
                </div>
                <h2>{String(session.title)}</h2>
                <p>
                  ID {String(session.session_id)} · {items.length} sản phẩm · {comments.length} bình luận
                </p>
              </div>
              <button
                onClick={() =>
                  call(session.status === 1 ? "end_session" : "start_session", {
                    ...example,
                    session_id: String(session.session_id),
                  })
                }
              >
                {session.status === 1 ? (
                  <>
                    <Square /> Kết thúc phiên
                  </>
                ) : (
                  <>
                    <Play /> Bắt đầu phát
                  </>
                )}
              </button>
            </div>
            <div className="rv-kpis">
              {kpis.map(([name, value], i) => {
                const Icon = [CircleDollarSign, ShoppingBag, Eye, Users][i];
                return (
                  <div className="rv-box" key={name}>
                    <Icon />
                    <div>
                      {name}
                      <b>{value}</b>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
        <div className={tab === 0 ? "rv-columns" : ""}>
          {tab === 0 && <Trend empty={session.session_id !== example.session_id} />}
          {(tab === 0 || tab === 2) && (
            <section className="rv-box">
              <div className="rv-row">
                <h2>
                  Bình luận <small>{comments.length}</small>
                </h2>
                {tab === 0 && (
                  <button aria-label="Xem bình luận" onClick={() => navigate(2)}>
                    <ArrowUpRight />
                  </button>
                )}
              </div>
              <div className={"rv-feed " + (tab === 2 ? "rv-full" : "")}>
                {comments.length === 0 && <p>Gửi bình luận đầu tiên cho phiên này.</p>}
                {comments.map((c) => (
                  <div key={c.comment_id} className="rv-comment">
                    <b>{c.username[0]}</b>
                    <div>
                      <strong>{c.username}</strong>{" "}
                      <small>
                        {new Date(c.timestamp * 1000).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </small>
                      <p>{c.content}</p>
                    </div>
                    {tab === 2 &&
                      c.user_id !== "101" &&
                      (banned.includes(c.user_id) ? (
                        <button onClick={() => call("unban_user_comment", { unban_user_id: c.user_id })}>
                          <ShieldCheck />
                          Bỏ chặn
                        </button>
                      ) : (
                        <button onClick={() => call("ban_user_comment", { ban_user_id: c.user_id })}>
                          <ShieldBan />
                          Chặn
                        </button>
                      ))}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (message.trim()) {
                    call("post_comment", { content: message.trim() });
                    setMessage("");
                  }
                }}
              >
                <input
                  placeholder="Viết bình luận…"
                  aria-label="Bình luận"
                  value={message}
                  maxLength={150}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <button aria-label="Gửi bình luận">
                  <Send />
                </button>
              </form>
            </section>
          )}
        </div>
        {(tab === 0 || tab === 1) && (
          <section className="rv-box rv-products">
            <div className="rv-row">
              <h2>{tab === 1 ? "Danh mục sản phẩm" : "Giỏ hàng phiên live"}</h2>
              {tab === 0 ? (
                <button onClick={() => navigate(1)}>
                  Quản lý <ArrowUpRight />
                </button>
              ) : (
                <input
                  placeholder="Tìm theo tên hoặc ID"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}
            </div>
            {!list.length && <p>Giỏ hàng trống. Mở Quản lý để thêm sản phẩm.</p>}
            {list
              .filter((p) => tab === 0 || (p.name + p.item_id).toLowerCase().includes(search.toLowerCase()))
              .map((p) => {
                const key = p.item_id + ", " + p.shop_id;
                const isPinned = current?.item_id === p.item_id && current.shop_id === p.shop_id;
                return (
                  <div key={key} className="rv-product">
                    <span className="rv-bottle" aria-hidden="true" />
                    <div>
                      <strong>{p.name}</strong>
                      <small>ID {p.item_id}</small>
                    </div>
                    <b>{money(p.price.current_price)}</b>
                    {items.includes(p) ? (
                      <>
                        <button
                          className={isPinned ? "selected" : ""}
                          onClick={() =>
                            call(isPinned ? "delete_show_item" : "update_show_item", {
                              item_id: p.item_id,
                              shop_id: p.shop_id,
                            })
                          }
                        >
                          {isPinned ? (
                            <>
                              <PinOff />
                              Bỏ ghim
                            </>
                          ) : (
                            <>
                              <Pin />
                              Ghim
                            </>
                          )}
                        </button>
                        {tab === 1 && (
                          <button
                            title="Xóa khỏi giỏ"
                            onClick={() => call("delete_item_list", { item_list: key })}
                          >
                            <Trash2 />
                          </button>
                        )}
                      </>
                    ) : (
                      <button onClick={() => call("add_item_list", { item_list: key })}>
                        <Plus />
                        Thêm
                      </button>
                    )}
                  </div>
                );
              })}
          </section>
        )}
        <div hidden={tab !== 3}>
          <LiveReview key={generation} darkMode={false} sandbox={call} />
        </div>
        <footer>Shopee Livestream Management · {revision} thao tác mẫu</footer>
      </main>
    </div>
  );
}
