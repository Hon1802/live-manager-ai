import { getRoom, normalizeUsername } from "./room.js";

/** GET /api/tiktok/live-snapshot?username= — shared by the Express server and the Vercel function. */
export const liveSnapshot = async (req, res) => {
  const username = normalizeUsername(req.query?.username);
  res.setHeader("Cache-Control", "no-store"); // pull URLs are signed and expire
  if (!username) {
    res.status(400).json({ status: "error", message: "Username TikTok không hợp lệ." });
    return;
  }

  try {
    const room = await getRoom(username);
    const messages = {
      live: `@${username} đang live.`,
      offline: `@${username} hiện không live.`,
      not_found: `Không tìm thấy tài khoản TikTok @${username}.`,
    };
    res.status(200).json({
      status: room.state === "live" ? "connected" : "disconnected",
      message: messages[room.state],
      viewerCount: 0,
      ...room,
      timestamp: Date.now(),
    });
  } catch (error) {
    res.status(200).json({ status: "error", username, message: error.message, timestamp: Date.now() });
  }
};
