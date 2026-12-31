# Test accounts & mock data

All accounts are mock data in `src/common/constant/mock-data.constant.ts`. Password for every account: **`123456`**.

## Accounts

| Email | Role | Platforms | Default platform | Status |
|---|---|---|---|---|
| `admin@livestream.test` | Admin | TikTok, Shopee | TikTok | active |
| `operator@livestream.test` | Operator | TikTok, Shopee | TikTok | active |
| `shopee@livestream.test` | Operator | Shopee | Shopee | active |
| `tiktok@livestream.test` | Operator | TikTok | TikTok | active |
| `moderator@livestream.test` | Moderator | TikTok, Shopee | TikTok | active |
| `viewer@livestream.test` | Viewer | TikTok, Shopee | Shopee | active |
| `locked@livestream.test` | Operator | TikTok | TikTok | **locked** (login refused) |

## Role permissions

Defined in `src/common/constant/role-permission.constant.ts`.

| Permission | Admin | Operator | Moderator | Viewer |
|---|:-:|:-:|:-:|:-:|
| Live tab (view) | ✅ | ✅ | ✅ | ✅ |
| Control stream / OBS / TikTok source (`controlStream`) | ✅ | ✅ | ❌ | ❌ |
| Products tab (`manageProducts`) | ✅ | ✅ | ❌ | ❌ |
| Comments tab (`moderateComments`) | ✅ | ✅ | ✅ | ❌ |
| Reports tab (`viewReports`) | ✅ | ✅ | ❌ | ✅ |
| Setup tab — Shopee only (`controlStream`) | ✅ | ✅ | ❌ | ❌ |

- Tabs without permission are hidden from the right tab bar.
- A blocked action shows an error toast and writes a `PERMISSION_DENIED` entry to the activity log.
- The platform dropdown only lists the account's platforms. After login the account's default platform is selected.

## Login behaviour

- Email is case-insensitive and trimmed. Press **Enter** to submit.
- Error messages: empty fields, invalid email format, wrong email/password, locked account.
- Login is remembered in `localStorage` (`quan_ly_livestream_auth_session`) for **12 hours**. A locked or deleted account is not restored.
- Logout clears the stored session and the login form.

## Mock data (Shopee livestream only)

TikTok uses real data (TikTok connector + Socket.IO bridge), so it has **no mock data**.
Shopee features are modelled on the `livestream-admin` app (modules `shopee-live`, `livestream-session`,
`livestream-setup`, `livestream-reply`, `comment-export`) and run on an in-memory mock backend:
`src/service/marketplace/shopee/shopee-live-mock.service.ts`. State resets on page reload.

| Feature | Where | Mock data |
|---|---|---|
| Manual live session (chat room ID → start/end, worker/polling status) | Live tab, "Shopee Live Session" | status polled every 10s |
| Realtime metrics: GMV, orders, CCU, peak CCU, views, ATC, CTR, checkout rate, likes, comments, shares, avg watch time + per-item clicks/ATC/sold | Live tab | simulated every 5s while a session runs |
| Session history + detail (GMV/CCU/orders trend, item table) | Reports tab | 5 seed sessions in `src/data/shopee/livestream/session-history.data.ts` (1 test session, excluded from totals) + every session you end |
| Auto pin, AI comment, video signal, pin delay (0–25s) | Setup tab | `src/data/shopee/livestream/reply.data.ts` |
| Auto reply templates, detail mode/fields, cooldowns, max replies/min, live preview | Setup tab | same file; 8 Q&A keyword entries |
| Comment labels (question, price, size/spec, stock/shipping, purchase intent, complaint, praise, off topic), spam flag, auto-pinned product, label filter | Comments tab | 6 seed comments + random incoming comments |
| 12 products (VND, SKU, category); `ECT-PB-011` has stock 0 | Products tab | `src/common/constant/mock-data.constant.ts` |

## Test checklist

**Login**
1. Submit with empty fields → browser prompts for required fields
2. `abc` as email → browser prompts for a valid email
3. `admin@livestream.test` / `wrong` → "Email hoặc mật khẩu chưa đúng."
4. `locked@livestream.test` / `123456` → "Tài khoản đã bị khóa…"
5. `ADMIN@livestream.test ` (uppercase, trailing space) / `123456` → login succeeds.
6. Reload the page → still logged in. Logout → back to the login screen with an empty form.

**Roles**
1. `admin` → all 4 tabs; platform dropdown shows TikTok + Shopee.
2. `shopee` → lands on Shopee; dropdown only shows Shopee.
3. `tiktok` → lands on TikTok; dropdown only shows TikTok.
4. `moderator` → tabs Live + Comments only; clicking Create session / Connect OBS → toast "Role Moderator is not allowed to control livestream / OBS." and a log entry.
5. `viewer` → tabs Live + Reports only; Live actions are blocked the same way.
6. Log in as `admin`, switch to Reports, log out, log in as `moderator` → lands on Live (not Reports).

**Products**
1. Click "Add Products" 6 times → all 12 products listed; 7th click → "No more hidden mock products to add."
2. Click "Show" on "Sạc dự phòng 20.000mAh" (stock 0) → blocked with "out of stock".

**Shopee live session** (log in as `shopee`)
1. Start with chat room ID `123` → "Chat room ID must be at least 6 digits."
2. Start with `12345678` → status ONGOING, worker/polling green, metric tiles and item table update every ~5s.
3. Setup tab → turn Auto pin on; Comments tab → new comments mentioning a product get "auto-pinned #id".
4. End session → confirm → toast shows comments collected; Reports tab lists the new session on top.
5. Log in as `moderator` or `viewer` → Start/End session is blocked with a permission toast.

**Setup (Shopee only)**
1. Switch to TikTok → Setup tab disappears.
2. Change the answer template so it no longer contains `{answer}` → Save → error toast.
3. Preview "Áo có màu xanh không?" → no Q&A match → fallback template; turn auto reply off → "worker would NOT reply".

**Reports**
1. Shopee: 4 sessions counted in totals (test session excluded); click a row → trend charts + item table.
2. TikTok: notice that TikTok uses realtime data (no mock).

**Comments (Shopee)**
1. Filter chips show counts per label; "Spam" lists the "Inbox zalo…" comments.
