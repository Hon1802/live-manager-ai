import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, Radio, Play, ImageUp } from "lucide-react";
import Card from "../../../components/Card";
import { liveEndpoints } from "../../../common/constant/shopee-livestream";
import { encodeRequest, type LiveValues } from "../../../common/util/shopee-live-request";
import { createMock, example, type Output } from "../../../service/marketplace/shopee/live-review.service";

const groups = [
  ["Phiên live", 0, 6],
  ["Giỏ hàng", 6, 14],
  ["Bộ sản phẩm", 14, 19],
  ["Hiệu suất", 19, 21],
  ["Bình luận", 21, 25],
] as const;
const labels = [
  "Tải ảnh bìa",
  "Tạo phiên",
  "Cập nhật phiên",
  "Bắt đầu phát",
  "Kết thúc phiên",
  "Thông tin phiên",
  "Thêm sản phẩm",
  "Xóa sản phẩm",
  "Sắp xếp sản phẩm",
  "Đếm sản phẩm",
  "Danh sách sản phẩm",
  "Ghim sản phẩm",
  "Bỏ ghim",
  "Sản phẩm đang ghim",
  "Sản phẩm yêu thích",
  "Sản phẩm gần đây",
  "Danh sách bộ",
  "Chi tiết bộ",
  "Áp dụng bộ",
  "Chỉ số phiên",
  "Hiệu suất sản phẩm",
  "Đọc bình luận",
  "Gửi bình luận",
  "Chặn bình luận",
  "Bỏ chặn",
];
const titles: LiveValues = {
  image: "Ảnh bìa",
  title: "Tiêu đề",
  description: "Mô tả",
  cover_image_url: "URL ảnh bìa",
  is_test: "Phiên thử nghiệm",
  session_id: "Mã phiên",
  domain_id: "Mã miền phát",
  ai_stream: "Phát bằng AI",
  item_list: "Sản phẩm · mỗi dòng item_id, shop_id",
  item_id: "Mã sản phẩm",
  shop_id: "Mã shop",
  item_set_id: "Mã bộ",
  item_set_ids: "Mã các bộ, cách nhau bằng dấu phẩy",
  page_size: "Số dòng mỗi trang",
  offset: "Vị trí bắt đầu",
  keyword: "Từ khóa",
  content: "Nội dung",
  ban_user_id: "Mã người cần chặn",
  unban_user_id: "Mã người cần bỏ chặn",
};
const common = "partner_id · timestamp · access_token · user_id · sign";
const empty = { offset: "0", page_size: "20", is_test: "true", ai_stream: "false" };

export default function LiveReview({
  darkMode,
  sandbox,
}: {
  darkMode: boolean;
  sandbox?: ReturnType<typeof createMock>;
}) {
  const [mode, setMode] = useState("mock");
  const [index, setIndex] = useState(sandbox ? 5 : 0);
  const [values, setValues] = useState<LiveValues>(example);
  const [file, setFile] = useState<File>();
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (preview.current) preview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [result, setResult] = useState<Output>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [simulate, setSimulate] = useState(createMock);
  const mock = import.meta.env.PROD || Boolean(sandbox) || mode === "mock";
  const endpoint = liveEndpoints[index];
  const { name, method, inputs, outputs } = endpoint;
  const group = groups.find(([, start, end]) => index >= start && index < end)!;
  const panel = darkMode ? "border-white/10 bg-white/5" : "border-slate-200 bg-slate-50";
  const field =
    "mt-1.5 block w-full min-w-0 rounded-xl border p-2.5 text-sm " +
    (darkMode ? "bg-slate-900 border-white/15" : "bg-white border-slate-200");
  function requestPreview() {
    if (name === "upload_image")
      return "multipart/form-data · image = " + (file?.name ?? (mock ? "cover.jpg" : "—"));
    try {
      const encoded = encodeRequest(endpoint, values);
      return method === "POST"
        ? encoded
        : new URLSearchParams(
            inputs.flatMap(([k]) => (values[k]?.trim() ? [[k, values[k].trim()]] : [])),
          ).toString();
    } catch (err) {
      return err instanceof Error ? err.message : "";
    }
  }
  const data = result?.response as Output | undefined;
  function reset() {
    setError("");
    setResult(undefined);
  }
  function change(key: string, value: string) {
    reset();
    setValues({ ...values, [key]: value });
  }
  function select(next: number) {
    reset();
    setIndex(next);
    setFile(undefined);
    setValues({ ...values, offset: "0" });
  }
  async function run() {
    reset();
    try {
      if (name === "upload_image" && !file && !mock) throw Error("Chọn ảnh JPG, PNG hoặc GIF.");
      if (file && (!/^image\/(jpeg|png|gif)$/.test(file.type) || file.size > 10 * 1024 * 1024))
        throw Error("Chọn ảnh JPG, PNG hoặc GIF tối đa 10 MB.");
      encodeRequest(endpoint, values);
      if (
        !mock &&
        method === "POST" &&
        !window.confirm(
          "Xác nhận " +
            labels[index] +
            " trên Shopee " +
            mode +
            "?" +
            (values.session_id ? " Mã phiên " + values.session_id : ""),
        )
      )
        return;
      setBusy(true);
      let payload: Output;
      if (mock) {
        payload = {
          error: "",
          message: "",
          request_id: "mock-" + Date.now(),
          response: (sandbox ?? simulate)(name, values),
        };
      } else {
        const params = Object.fromEntries(inputs.map(([k]) => [k, values[k]]));
        const response = await fetch("/studio-api/shopee/" + name, {
          method: "POST",
          headers: {
            "X-Live-Review": "1",
            "X-Live-Env": mode,
            "Content-Type": file?.type ?? "application/json",
          },
          body: file ?? JSON.stringify(params),
        });
        payload = await response.json();
        setResult(payload);
        if (!response.ok || payload.error)
          throw Error(String(payload.message || payload.error || response.status));
      }
      const out = payload.response as Output | undefined;
      const domain = (out?.stream_url_list as Output[] | undefined)?.[0]?.domain_id;
      setValues({
        ...values,
        ...(out?.session_id ? { session_id: String(out.session_id) } : {}),
        ...(out?.image_url ? { cover_image_url: String(out.image_url) } : {}),
        ...(domain ? { domain_id: String(domain) } : {}),
      });
      setResult(payload);
      if (!done.includes(name)) setDone([...done, name]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi yêu cầu.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card darkMode={darkMode}>
      <fieldset
        disabled={busy}
        className={"min-w-0 space-y-5 " + (darkMode ? "text-slate-100" : "text-slate-900")}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-violet-700 p-3 text-white">
              <Radio />
            </span>
            <div>
              <h2 className="text-xl font-bold">Shopee Live</h2>
              <p className="text-xs opacity-70">
                Livestream Management · Đã chạy {done.length}/25 API {mock ? "mẫu" : mode}
              </p>
            </div>
          </div>
          <select
            aria-label="Môi trường Shopee"
            className={field + " max-w-52"}
            value={mode}
            onChange={(e) => {
              const m = e.target.value;
              setMode(m);
              setDone([]);
              setValues(m === "mock" ? example : empty);
              setFile(undefined);
              setSimulate(() => createMock());
              reset();
            }}
          >
            <option value="mock">Mô phỏng tại máy</option>
            {!sandbox && import.meta.env.DEV && (
              <>
                <option value="test">Shopee Test</option>
                <option value="live">Shopee Live · thật</option>
              </>
            )}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {groups.map(([label, start, end]) => (
            <button
              type="button"
              key={label}
              onClick={() => select(start)}
              className={
                "rounded-xl px-3 py-2 text-sm font-semibold " +
                (group[0] === label ? "bg-violet-700 text-white" : "border " + panel)
              }
            >
              {label} <small className="ml-1 opacity-70">{end - start}</small>
            </button>
          ))}
        </div>
        <div className="grid min-w-0 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="grid content-start gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {labels.slice(group[1], group[2]).map((label, j) => {
              const i = group[1] + j;
              return (
                <button
                  type="button"
                  key={label}
                  onClick={() => select(i)}
                  aria-pressed={index === i}
                  className={
                    "flex items-center gap-2 rounded-xl p-2.5 text-left text-sm font-semibold " +
                    (index === i
                      ? "bg-violet-500/15 " + (darkMode ? "text-violet-300" : "text-violet-800")
                      : "hover:bg-slate-400/10")
                  }
                >
                  {done.includes(liveEndpoints[i].name) ? (
                    <CheckCircle2 size={16} className="text-emerald-500" />
                  ) : (
                    <span className="text-xs opacity-50">{String(i + 1).padStart(2, "0")}</span>
                  )}
                  {label}
                </button>
              );
            })}
          </div>
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold">{labels[index]}</h3>
              <a
                className="flex items-center gap-1 text-xs underline"
                target="_blank"
                rel="noreferrer"
                href={"https://open.shopee.com/documents/v2/v2.livestream." + name + "?module=125&type=1"}
              >
                Tài liệu Shopee <ExternalLink size={13} />
              </a>
            </div>
            <code className="block break-all text-xs">
              <b className={method === "GET" ? "text-emerald-500" : "text-orange-500"}>{method}</b>{" "}
              /api/v2/livestream/{name}
            </code>
            <div className="grid gap-3 sm:grid-cols-2">
              {inputs.map(([k, type, required]) => (
                <label
                  key={k + mode}
                  className={
                    "min-w-0 text-sm font-semibold " +
                    (["file", "object[]"].includes(type) ? "sm:col-span-2" : "")
                  }
                >
                  {titles[k]} {required && <span className="text-orange-500">*</span>}
                  <span className="block text-xs font-normal opacity-65">
                    {k} · {type}
                    {type === "object[]" ? " · item_id, shop_id (int64)" : ""}
                  </span>
                  {type === "file" ? (
                    <input
                      type="file"
                      className={field}
                      accept="image/jpeg,image/png,image/gif"
                      onChange={(e) => {
                        reset();
                        setFile(e.target.files?.[0]);
                      }}
                    />
                  ) : type === "boolean" ? (
                    <select className={field} value={values[k]} onChange={(e) => change(k, e.target.value)}>
                      <option value="true">Có</option>
                      <option value="false">Không</option>
                    </select>
                  ) : type === "object[]" ? (
                    <textarea
                      rows={3}
                      className={field}
                      value={values[k] ?? ""}
                      onChange={(e) => change(k, e.target.value)}
                    />
                  ) : (
                    <input
                      className={field}
                      value={values[k] ?? ""}
                      inputMode={type.startsWith("int") && !type.endsWith("[]") ? "numeric" : "text"}
                      onChange={(e) => change(k, e.target.value)}
                    />
                  )}
                </label>
              ))}
            </div>
            {mock && name === "upload_image" && !file && (
              <div className="rounded-xl bg-violet-950 p-5 text-white">
                <strong>Ưu đãi cuối tuần</strong>
                <p className="text-xs">Ảnh bìa mẫu · Chạy ngay hoặc chọn ảnh từ máy.</p>
              </div>
            )}
            {file && <img ref={preview} alt="Xem trước ảnh bìa" className="h-36 rounded-xl object-contain" />}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={run}
                className="flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-50"
              >
                {index === 0 ? <ImageUp size={16} /> : <Play size={15} />}
                {busy ? "Đang xử lý…" : mock ? "Chạy API" : "Gửi tới Shopee " + mode}
              </button>
              <span className="text-xs opacity-70">
                {mock
                  ? "Dữ liệu mẫu · Không gửi đến Shopee"
                  : method === "POST"
                    ? "Thao tác sẽ thay đổi dữ liệu trên Shopee."
                    : "Chỉ đọc dữ liệu."}
              </span>
            </div>
            {error && (
              <p role="alert" className="break-words text-sm text-red-500">
                {error}
              </p>
            )}
            {result && (
              <div className={"space-y-3 rounded-2xl border p-4 " + panel}>
                <p className="text-sm font-bold">
                  {error ? "Lỗi" : labels[index] + " · Thành công"} {mock ? "(mẫu)" : ""}
                </p>
                {data && (
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {Object.entries(data)
                      .filter(([, v]) => typeof v !== "object")
                      .map(([k, v]) => (
                        <div key={k} className="min-w-0 rounded-xl bg-slate-400/10 p-2">
                          <div className="text-xs opacity-70">{k}</div>
                          <b className="break-all text-sm">{String(v)}</b>
                        </div>
                      ))}
                  </div>
                )}
                {Array.isArray(data?.list) &&
                  data.list.map((row, i) => (
                    <div key={i} className="break-words border-b border-slate-400/20 pb-2 text-sm">
                      <b>{row.name ?? row.username ?? row.item_set_name ?? row.item?.name}</b>{" "}
                      {row.content ?? row.item_id ?? row.item_set_id ?? row.item?.item_id}
                      {row.metric && (
                        <p>
                          Nhấp {row.metric.item_clicks} · Thêm giỏ {row.metric.atc} · Đã bán{" "}
                          {row.metric.sold_items}
                        </p>
                      )}
                    </div>
                  ))}
                {data?.more !== false && Number(data?.next_offset) > Number(values.offset || 0) && (
                  <button
                    type="button"
                    className="text-sm underline"
                    onClick={() => change("offset", String(data?.next_offset))}
                  >
                    Điền offset trang tiếp theo
                  </button>
                )}
                <details>
                  <summary className="cursor-pointer text-sm">Phản hồi JSON</summary>
                  <pre className="max-h-72 overflow-auto text-xs">{JSON.stringify(result, null, 2)}</pre>
                </details>
              </div>
            )}
            <details className={"rounded-xl border p-3 text-xs " + panel}>
              <summary className="cursor-pointer font-semibold">Tham số chung và cấu trúc phản hồi</summary>
              <p className="my-3 break-words">Query · {common}</p>
              <p className="font-bold">
                {method === "POST" ? "Body" : "Query"} · {mock ? "Mẫu" : mode}
              </p>
              <pre className="my-2 whitespace-pre-wrap break-all">{requestPreview()}</pre>
              <p className="mb-2 font-bold">Phản hồi</p>
              {outputs.map(([k, t]) => (
                <div key={k} className="flex justify-between gap-2 border-t border-slate-400/15 py-1">
                  <code className="break-all">{k}</code>
                  <span>{t}</span>
                </div>
              ))}
            </details>
          </div>
        </div>
      </fieldset>
    </Card>
  );
}
