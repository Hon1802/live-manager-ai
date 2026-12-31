import { liveSnapshot } from "../../server/tiktok/snapshot.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ status: "error", message: "Method not allowed" });
    return;
  }
  await liveSnapshot(req, res);
}
