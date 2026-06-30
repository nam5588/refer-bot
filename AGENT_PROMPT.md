# Telegram Referral Marathon Bot — Software Requirements Specification (SRS)

## Project Overview

Build a **production-ready Telegram Referral Bot** using **Python**, **aiogram
3.x**, and **MongoDB**.

The bot's purpose: a user gets access to a **private (closed) marathon channel**
only after **both** conditions are met:

1. The user is subscribed to the required public channel.
2. The user has invited **5 friends** who also subscribed to that same channel
   (verified referrals).

The project must follow **Clean Architecture**, be fully asynchronous, modular,
scalable, secure, and easy to extend.

---

## Authoritative Configuration (current decisions)

These values are fixed for the current build. They override anything more
generic below.

- **REQUIRED_CHANNELS:** exactly **ONE** channel for now. Provided via `.env`
  as a **list** (one entry now) so more can be added later with no refactor.
  Identify the channel by numeric `chat_id` (`-100...`). The bot must be an
  **admin** in this channel.
- **REFERRAL_TARGET:** `5` (configurable by admin).
- **REWARD CONDITION:** `user.subscribed == true` AND `referral_count >= 5`.
  The user must themselves be subscribed AND have 5 confirmed referrals.
- **REFERRED FRIENDS** subscribe to the **same single channel** the inviter
  subscribed to.
- **INTERFACE LANGUAGE:** default `uz` (Uzbek). All UI strings live in a
  separate locale/constants module so `ru`/`en` can be added later.
- **DEV + PROD:** MongoDB runs via **Docker Compose** (`mongo` + `bot`
  services). No local Mongo install required.

---

## Tech Stack

**Backend:** Python 3.13+, aiogram 3.x, MongoDB, Motor (async driver),
APScheduler, aiohttp, Pydantic v2, Loguru.

**Deployment:** Docker, Docker Compose, Ubuntu VPS, systemd service, Nginx
(optional, for webhook mode).

**Architecture:** Clean Architecture, Repository Pattern, Service Layer,
Dependency Injection, async/await everywhere.

---

## Project Structure

```
project/
│
├── app/
│   ├── handlers/        (user.py, admin.py, callbacks.py)
│   ├── services/        (auth, referral, channel, invite, statistics, broadcast)
│   ├── repositories/    (user, referral, settings, channel, reward)
│   ├── database/        (mongo.py)
│   ├── models/          (user, referral, settings, channel)
│   ├── middlewares/
│   ├── keyboards/
│   ├── filters/
│   ├── states/
│   ├── utils/
│   ├── locales/         (uz.py for now; ru/en later)
│   ├── config.py
│   └── constants.py
│
├── logs/
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── README.md
├── .env.example
└── main.py
```

---

## Bot Flow

```
User starts bot (optionally with ?start=<referral_code>)
        ▼
Register user (set referred_by once, on first start only)
        ▼
Check subscription to the single required channel
   ├── Not joined → show "Join channel" + "✅ Verify" buttons
   └── Joined → mark subscribed = true
        ▼
Give the user their personal referral link
        ▼
Friend opens link → registers → subscribes to the channel → verifies
        ▼
Referral becomes "confirmed" → inviter's referral_count += 1
        ▼
Inviter subscribed AND referral_count >= 5 ?
   ├── No  → show progress (e.g. 3/5)
   └── Yes → generate ONE-TIME invite link to the private marathon channel
             (reward given only once)
```

---

## Functional Requirements

### 1. User Registration (`/start`)
Register if new; save telegram_id, username, first_name, language; generate a
unique permanent URL-safe `referral_code`; save timestamp; prevent duplicate
registration. If a `?start=<code>` payload is present and valid and not
self-referral, set `referred_by` — **only on first registration**.

### 2. Referral Link
Each user gets one permanent link: `https://t.me/<BotUsername>?start=<referral_code>`.
The code is unique and never changes. Unknown codes are ignored gracefully.

### 3. Referral Rules
- One inviter per user (enforced by a **unique index on `referrals.invited`**).
- Self-referral forbidden.
- A referral counts at most once, and only after the friend's verification
  succeeds.

### 4. Mandatory Channel Subscription
The required channel is configured (one channel now). The bot checks membership
with `getChatMember`:
- `creator` / `administrator` / `member` = subscribed.
- `left` / `kicked` = not subscribed.
- `restricted` = check the `is_member` flag.
The user cannot proceed until subscribed. UI shows a "Join channel" button and a
"✅ Verify subscription" button.

### 5. Referral Validation
A referral is confirmed only if the friend: started the bot via a referral code,
subscribed to the required channel, pressed Verify, and verification succeeded.
On confirmation, increment the inviter's `referral_count` **atomically** and
decide reward eligibility from the returned value.

### 6. Private Channel Unlock
When `subscribed == true` AND `referral_count >= REFERRAL_TARGET` AND
`rewarded == false`: generate `createChatInviteLink(chat_id=PRIVATE_CHANNEL,
member_limit=1, creates_join_request=False, expire_date=<optional>)`, store it,
flip `rewarded` to true with a conditional update (idempotent), and send the
congratulations message with the link. Bot must be admin (with
`can_invite_users`) in the private channel.

---

## Menus

**Main menu:** 👤 Profile · 👥 Invite Friends · 🏆 Leaderboard · 📖 Rules · 📞 Support

**Profile:** name, username, telegram_id, referral count, required referrals,
reward status, referral link, registration date.

**Invite Friends:** referral link, share button, copy button, progress bar
(e.g. `████░░░░░░  2 / 5`).

**Leaderboard:** top 10 users by confirmed referrals.

**Rules:** join the channel → verify → share your link → invite 5 friends →
unlock the private channel.

**Support:** support username from settings.

---

## Admin Panel (admin-only)

📊 Statistics · 📢 Broadcast · 👥 Users · 📺 Channels · ⚙ Settings ·
🏆 Leaderboard · 📤 Export · 🔄 Reset User · 🚫 Ban · ✅ Unban

- **Statistics:** total users, verified users, rewarded users, today's
  registrations, today's referrals, active users.
- **Broadcast:** text/photo/video/animation/document; shows sent, failed,
  success rate. Must be rate-limited (chunked, respect ~30 msg/sec, handle
  `TelegramRetryAfter`, mark blocked users).
- **User search:** by telegram_id, username, or referral_code.
- **Settings (editable):** required referral count, support username, private
  channel id, welcome message, rules text.
- **Channel management:** add / remove / enable / disable / reorder (list-based,
  supports >1 channel in future).
- **Export:** CSV / JSON.

---

## MongoDB Collections

**users**
```json
{
  "telegram_id": 123456789,
  "username": "john",
  "first_name": "John",
  "language": "uz",
  "referral_code": "ABCD123",
  "referred_by": 111111,
  "referral_count": 3,
  "subscribed": true,
  "rewarded": false,
  "reward_link": null,
  "banned": false,
  "registered_at": "...",
  "last_activity": "..."
}
```

**referrals**
```json
{
  "referrer": 111111,
  "invited": 222222,
  "status": "pending",      // pending -> confirmed (or left, if re-checked)
  "created_at": "...",
  "confirmed_at": null
}
```

**channels**
```json
{
  "chat_id": -100123456789,
  "title": "Announcements",
  "username": "channel_username",
  "enabled": true,
  "order": 1
}
```

**settings**
```json
{
  "required_referrals": 5,
  "private_channel": -100987654321,
  "support_username": "@support",
  "rules": "...",
  "recheck_referrals": false
}
```

**broadcasts**
```json
{ "created_by": 123456, "sent": 1050, "failed": 10, "created_at": "..." }
```

---

## Database Indexes
- `users.telegram_id` (unique)
- `users.referral_code` (unique)
- `referrals.invited` (**unique** — enforces one inviter, no double count)
- `referrals.referrer`
- `users.subscribed`, `users.rewarded`, `users.referred_by`, `users.registered_at`
- `users.username`

---

## Security Requirements
Prevent: self-referrals, duplicate referrals, reward duplication, fake
verification, flood/spam (per-user throttling on Verify), unauthorized admin
access (admin IDs from config). Note: fake accounts cannot be fully stopped;
account age is not exposed by the Bot API.

---

## Logging (Loguru)
Log: registration, referral creation, referral confirmation, verification,
reward issued, broadcast, admin actions, errors, and Telegram API failures.

---

## Error Handling
Gracefully handle: bot blocked by user, Telegram API errors, `TelegramRetryAfter`
(FloodWait), timeouts, MongoDB reconnect, invalid callback data.

---

## Transport
Default to long polling. Webhook (aiohttp + Nginx) is switchable via `.env` so no
refactor is needed to scale.

---

## Docker
Provide Dockerfile, docker-compose.yml (with `mongo` + `bot` services), and
`.env.example`.

---

## Documentation
README, installation guide, deployment guide, environment variables, database
schema, architecture diagram.

---

## Code Quality
Type hints, PEP-8, docstrings, fully async, no duplicated logic, dependency
injection, repository pattern, modular, production-ready, testable.

---

## Future Extensions (design so these need no major refactor)
Multiple required channels, multiple campaigns, reward levels/milestones,
digital product delivery, scheduled campaigns, referral analytics,
multi-language (ru/en), REST API, web/admin dashboard, payments, coupons,
achievement badges, Telegram Stars.

---

## Success Criteria
- Users cannot bypass channel verification.
- Referral fraud is mitigated (unique index, self-referral block, throttling).
- Private invite links are generated securely and only once per user.
- The bot supports up to ~100,000 users.
- All database operations are asynchronous.
- The architecture is modular and maintainable.
- The codebase is production-ready and documented.
