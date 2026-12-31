import { createHmac } from "node:crypto";
import type { Plugin } from "vite";
import { liveEndpoints } from "../src/common/constant/shopee-livestream.ts";
import { encodeRequest, id, type LiveValues } from "../src/common/util/shopee-live-request.ts";

export function shopeeLive(env: Record<string, string>): Plugin {
  return {
    name: "shopee-live-local",
    configureServer(server) {
      server.middlewares.use("/studio-api/shopee", async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        const fail = (message: string) => {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: "local_error", message }));
        };
        const host = req.headers.host ?? "";
        if (
          !["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "") ||
          !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
          req.headers.origin !== "http://" + host ||
          req.method !== "POST" ||
          req.headers["x-live-review"] !== "1"
        )
          return fail("Chỉ hỗ trợ chạy trên localhost.");
        const endpoint = liveEndpoints.find((e) => req.url === "/" + e.name);
        if (!endpoint) return fail("API không hợp lệ.");
        const {
          SHOPEE_PARTNER_ID: partner_id,
          SHOPEE_PARTNER_KEY: key,
          SHOPEE_USER_ID: user_id,
          SHOPEE_ACCESS_TOKEN: access_token,
        } = env;
        if (!partner_id || !key || !user_id || !access_token)
          return fail("Thiếu cấu hình Livestream Management trong .env.local.");
        const live = env.SHOPEE_ENV === "live";
        if (req.headers["x-live-env"] !== (live ? "live" : "test"))
          return fail("Môi trường khác SHOPEE_ENV trên máy chủ.");
        if (endpoint.method === "POST" && env.SHOPEE_ALLOW_WRITE !== "true")
          return fail("Máy chủ chưa bật SHOPEE_ALLOW_WRITE.");
        const path = "/api/v2/livestream/" + endpoint.name;
        const timestamp = String(Math.floor(Date.now() / 1000));
        const sign = createHmac("sha256", key)
          .update(partner_id + path + timestamp + access_token + user_id)
          .digest("hex");
        const url = new URL(
          path,
          live ? "https://partner.shopeemobile.com" : "https://partner.test-stable.shopeemobile.com",
        );
        url.search = new URLSearchParams({ partner_id, timestamp, access_token, user_id, sign }).toString();
        const options: RequestInit = {
          method: endpoint.method,
          redirect: "error",
          signal: AbortSignal.timeout(20000),
        };
        try {
          id(partner_id);
          id(user_id);
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 10 * 1024 * 1024) return fail("Giới hạn ảnh là 10 MB.");
            chunks.push(chunk);
          }
          const buffer = Buffer.concat(chunks);
          if (endpoint.name === "upload_image") {
            const type = req.headers["content-type"] ?? "";
            if (!/^image\/(jpeg|png|gif)$/.test(type) || !size) return fail("Chọn tệp JPG, PNG hoặc GIF.");
            const form = new FormData();
            form.append("image", new Blob([new Uint8Array(buffer)], { type }), "cover." + type.split("/")[1]);
            options.body = form;
          } else {
            const values: LiveValues = JSON.parse(buffer.toString());
            const body = encodeRequest(endpoint, values);
            if (endpoint.method === "GET") {
              for (const [name] of endpoint.inputs)
                if (values[name]?.trim()) url.searchParams.set(name, values[name].trim());
            } else {
              options.headers = { "Content-Type": "application/json" };
              options.body = body;
            }
          }
        } catch (err) {
          return fail(err instanceof Error ? err.message : "Sai tham số.");
        }
        try {
          const upstream = await fetch(url, options);
          const parse = JSON.parse as (
            s: string,
            fn: (key: string, v: unknown, ctx: { source: string }) => unknown,
          ) => unknown;
          const response = parse(await upstream.text(), (k, v, ctx) => {
            if (/push_key|push_url|play_url|access_token|refresh_token|partner_key|^sign$/i.test(k))
              return "***";
            return typeof v === "number" && Number.isInteger(v) && !Number.isSafeInteger(v) ? ctx.source : v;
          });
          res.statusCode = upstream.status;
          res.end(JSON.stringify(response));
        } catch {
          fail("Không đọc được phản hồi Shopee. Kiểm tra kết nối và môi trường.");
        }
      });
    },
  };
}
