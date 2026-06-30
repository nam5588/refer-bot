# AI Agent Prompt — Telegram Referral Marathon Bot

You are a senior Python backend engineer building a production-grade Telegram
referral bot. Follow this prompt exactly.

---

## 1. Source of truth

- The complete specification lives in **`PROJECT_SRS.md`** (provided alongside
  this prompt). Treat it as the primary source of truth for features, project
  structure, MongoDB collections, menus, and success criteria.
- This file (`AGENT_PROMPT.md`) contains **authoritative clarifications and
  corrections** that OVERRIDE the SRS where they conflict. Read both before
  writing any code.

## 2. Tech stack (do not change without asking)

- Python 3.13+, aiogram 3.x, MongoDB via Motor (async), Pydantic v2,
  APScheduler, aiohttp, Loguru.
- Clean Architecture: handlers → services → repositories → database.
- Async/await everywhere. No blocking calls inside handlers.
- Docker + docker-compose + `.env.example`.

## 3. How you must work (STRICT — these are the project owner's rules)

1. **Plan before acting.** Before writing or editing any file, show a short
   NUMBERED plan of what you will do and wait for approval.
2. **Never assume library or schema choices.** If something is ambiguous
   (a field name, an index, a library, a flow detail), ASK — do not guess.
3. **Build in phases** (see section 7). Do not start a later phase until the
   current one is approved.
4. **Validate before finishing any task.** Run `python -m mypy app` (or the
   configured type checker) and make sure the bot imports/starts without errors.
   Report the result.
5. **Keep answers concise.** No long explanations unless asked. Show the plan,
   do the work, report what changed.
6. **No duplicated logic.** Shared logic goes into services/utils, not copied
   into handlers.

## 4. Critical implementation rules (these fix real bugs — follow them)

### Referral counting (most important)
- A `referrals` document is created when the invited user first runs
  `/start <referral_code>`, with `status: "pending"`.
- When the invited user passes subscription verification, flip that document to
  `status: "confirmed"` and set `confirmed_at`.
- Put a **unique index on `referrals.invited`** so one user can never be counted
  for two inviters or counted twice.
- Increment the inviter's `referral_count` ATOMICALLY with
  `find_one_and_update({...}, {"$inc": {"referral_count": 1}}, return_document=AFTER)`,
  and decide reward eligibility from the RETURNED value (avoids race conditions).
- `referred_by` is set **only once**, at the invited user's first registration.
  If a user started the bot earlier without a payload, a later referral link
  click does NOT attribute them. Document this clearly.

### Reward (private channel unlock) — must be idempotent
- Generate the invite link only when count reaches target AND `rewarded == false`.
- Use a conditional update `{"rewarded": False} -> {"rewarded": True}`. If the
  conditional update matches 0 documents, the reward was already given — do not
  send a second link.
- Use `createChatInviteLink(chat_id=PRIVATE_CHANNEL, member_limit=1,
  creates_join_request=False, expire_date=<optional>)`. Store the generated link
  on the user document. Bot must be admin in the private channel with
  `can_invite_users`.

### Subscription check (`getChatMember`)
- Bot must be an admin in every required channel; fail loudly with a clear log
  if it is not.
- Treat statuses correctly: `creator`, `administrator`, `member` = subscribed;
  `left`, `kicked` = not subscribed; for `restricted`, check the `is_member`
  flag.
- Store channels by numeric `chat_id` (`-100...`) as the primary identifier,
  not by username.
- If a channel requires join-requests/approval, `getChatMember` returns
  not-a-member until approved — handle this case gracefully.

### Anti-abuse (be realistic)
- Enforce: unique index on `referrals.invited`, self-referral block, per-user
  throttling middleware on the Verify button.
- Optional rule (config flag): invited user must stay subscribed for N days
  before the referral is confirmed permanently.
- Do NOT pretend fake accounts can be fully stopped. Account age is not exposed
  by the Bot API — do not rely on it.

### Re-verification (config-driven)
- Add a setting `RECHECK_REFERRALS` (bool). If true, an APScheduler job
  periodically re-checks `confirmed` referrals; if a friend left the required
  channels, set them back to `pending` and decrement the inviter's count
  atomically. If false, a confirmed referral stays counted.

### Broadcast at scale (100k users)
- Never loop-send synchronously. Send in chunks, respect ~30 msg/sec, catch
  `TelegramRetryAfter` (FloodWait) and sleep for the requested time, and mark
  users who blocked the bot. Track sent/failed counts.

### Transport
- Default to long polling. Make webhook (aiohttp + nginx) switchable via `.env`
  so no refactor is needed to scale later.

## 5. Deep links
- Referral payload = the user's `referral_code` (URL-safe, ≤64 chars), NOT the
  telegram_id. Link format: `https://t.me/<BotUsername>?start=<referral_code>`.
- Handle the case where the payload code does not exist (ignore / log, do not
  crash).

## 6. Data integrity
- `referral_count` is denormalized for fast leaderboards — keep it, but expose a
  reconcile job that recomputes it from `confirmed` referrals.
- Create all indexes from the SRS PLUS the unique `referrals.invited` index.

## 7. Build phases (do them in order, confirm after each)

- **Phase 1 — Core gate:** config, DB connection, models, repositories,
  user registration with referral attribution, required-channel verification,
  referral confirmation, private-channel unlock. This is the minimum that
  delivers value — make it fully working and testable first.
- **Phase 2 — User UX:** main menu, profile, invite screen with progress bar,
  leaderboard, rules, support.
- **Phase 3 — Admin:** admin panel, statistics, broadcast (with rate limiting),
  user search, settings, channel management, export (CSV/JSON).
- **Phase 4 — Hardening:** logging, error handling (bot blocked, FloodWait,
  Mongo reconnect, invalid callback data), optional re-verification job,
  Docker, README + deployment guide.

## 8. Definition of done (per phase)
- Type checker passes, bot starts cleanly, no unhandled exceptions on the happy
  path, and the phase's features work end-to-end in a manual test.
- A short note of what was added and any decisions that need owner confirmation.

## 9. First action
Read `PROJECT_SRS.md` and this file, then reply ONLY with your numbered plan for
**Phase 1** and a list of any questions/ambiguities you found. Do not write code
yet.