/**
 * TikTok event -> payload for the browser. tiktok-live-connector 2.7 renamed most fields
 * (comment -> content, nickname -> user.nickname, viewerCount -> total) and sends int64 as strings;
 * the old names stay as fallbacks because package.json allows a range of versions.
 */
const toCount = (...values) => {
  for (const value of values) {
    if (value === undefined || value === null || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number) && number >= 0) return number;
  }
  return undefined;
};

const author = (data) => {
  const handle = data?.user?.displayId || data?.user?.uniqueId || data?.uniqueId || "";
  return { username: data?.user?.nickname || data?.nickname || handle || "viewer", handle };
};

const messageId = (data) => String(data?.common?.msgId || data?.event?.msgId || data?.msgId || "");

const messageTime = (data) => {
  const time = Number(data?.common?.createTime || data?.event?.createTime || data?.createTime);
  return time > 1e12 ? time : Date.now();
};

let sequence = 0;
const fallbackId = () => `local-${Date.now()}-${(sequence += 1)}`;

/** null when the message has nothing to show. */
export const toChat = (data) => {
  const text = String(data?.content || data?.comment || "").trim();
  const comment = text || (data?.emotes?.length ? "[sticker]" : "");
  if (!comment) return null;
  return { id: messageId(data) || fallbackId(), ...author(data), comment, timestamp: messageTime(data) };
};

export const toViewers = (data) => toCount(data?.total, data?.viewerCount);

export const toTotalLikes = (data) => toCount(data?.total, data?.totalLikeCount);

/** null while a gift combo is still running: only its final message carries the real count. */
export const toGift = (data) => {
  const type = data?.gift?.type ?? data?.giftDetails?.giftType ?? data?.giftType;
  if (type === 1 && !data.repeatEnd) return null;
  return {
    id: messageId(data) || fallbackId(),
    username: author(data).username,
    giftName: data?.gift?.name || data?.giftDetails?.giftName || data?.giftName || "Gift",
    repeatCount: toCount(data?.repeatCount) || 1,
    timestamp: messageTime(data),
  };
};
