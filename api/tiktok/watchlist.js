import { readWatchlist } from "../../server/tiktok/watchlist.js";

const WAIT_MS = 4_000;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ status: "error", message: "Method not allowed" });
    return;
  }
  const items = await readWatchlist(WAIT_MS);
  const complete = items.every((item) => item.state !== "unknown");
  // Let Vercel's CDN answer the browsers' polling once every account is known.
  res.setHeader("Cache-Control", complete ? "public, s-maxage=30" : "no-store");
  res.status(200).json(items);
}
