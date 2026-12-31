import type { CommentItem } from "../type/app.type";

/** TikTok comments carry a display name and an @username; other platforms only a username. */
export const commentAuthor = ({ user, handle }: CommentItem): string =>
  handle && handle !== user ? `${user} (@${handle})` : `@${user}`;
