# Deploy qo'llanmasi — TG Invite Bot (Node.js / grammY)

Bot **polling** rejimida ishlaydi (ochiq port/domain shart emas). MongoDB sifatida
tashqi **MongoDB Atlas** ishlatiladi. Stek: **Node.js 20 + TypeScript + grammY**.

## 1. Telegram tomonidan sozlash (DEPLOYDAN OLDIN majburiy)

- [ ] **Majburiy kanal** (`REQUIRED_CHANNELS`): bot shu kanalda **admin** bo'lishi
      shart — aks holda obunani tekshira olmaydi (`getChatMember`).
- [ ] **Yopiq/mukofot kanal** (`PRIVATE_CHANNEL`): bot shu kanalda **admin** +
      **«Invite users via link»** huquqiga ega bo'lishi shart — aks holda mukofot
      havolasi yaratilmaydi.
- [x] Buyruqlar menyusi (`start`) startup'da avtomatik o'rnatiladi.

> Eslatma: ulashish endi **forward** asosida (do'st postni forward qiladi), shuning
> uchun inline mode yoqish SHART EMAS.

## 2. `.env` ni tayyorlash

`.env.example` dan nusxa oling va to'ldiring (Python versiyasidagi `.env` aynan
mos keladi — qayta yozish shart emas):

```bash
cp .env.example .env
```

Majburiy: `BOT_TOKEN`, `MONGO_URI`, `REQUIRED_CHANNELS`, `PRIVATE_CHANNEL`.
`REFERRAL_TARGET` — mukofotgacha kerakli takliflar soni.

> ⚠️ `.env` git/Docker image ichiga tushmaydi (`.gitignore` + `.dockerignore`).

## 3. Docker bilan ishga tushirish (tavsiya)

```bash
docker compose up -d --build      # qurish va fon rejimida ishga tushirish
docker compose logs -f            # loglarni kuzatish
docker compose restart            # qayta ishga tushirish
docker compose down               # to'xtatish
```

Loglarda `Bot ishga tushdi: @<username>` va `MongoDB'ga ulanildi` ko'rinishi kerak.

## 4. Docker'siz ishga tushirish

```bash
npm ci            # paketlarni o'rnatish
npm run build     # TypeScript -> dist/
npm start         # node dist/index.js
```

Lokal ishlab chiqish (avto-qayta yuklash bilan):

```bash
npm run dev       # tsx watch src/index.ts
```

systemd unit (`/etc/systemd/system/tg-invite-bot.service`):

```ini
[Unit]
Description=TG Invite Bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/opt/tg-invite-bot
EnvironmentFile=/opt/tg-invite-bot/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

## 5. Deploydan keyin smoke-test

1. Botga shaxsiy `/start` → rasm + welcome + obuna tugmalari.
2. Kanalga obuna bo'lmasdan «✅ Tasdiqlash» → **alert** chiqishi kerak.
3. Obuna bo'lib «✅ Tasdiqlash» → 🎉 Tabriklaymiz posti + inline tugmalar.
4. «👥 Do'stlarni taklif qilish» → forward posti (havola bilan) + yo'riqnoma.
5. Ikkinchi akkauntdan referral havola orqali `/start` → referrer mukofot havolasini
   oldimi? (`REFERRAL_TARGET=1` bo'lsa darrov).

## Loyiha tuzilishi (`src/`)

```
src/
  index.ts              — kirish nuqtasi (DI, bot, polling)
  config.ts             — .env sozlamalari
  constants.ts          — callback data, statuslar
  db.ts                 — MongoDB ulanish + indekslar
  models.ts             — User / Referral tiplar
  locales/uz.ts         — barcha UI matnlari
  keyboards.ts          — inline klaviaturalar
  repositories/         — user.ts, referral.ts (Mongo)
  services/             — channel.ts, referral.ts, registration.ts
  handlers/             — user.ts (start/verify), menu.ts (invite/leaderboard)
  utils/                — referralCode.ts, reply.ts
```

> Eski Python implementatsiyasi (`app/`, `main.py`, `requirements.txt`) endi
> **legacy** — o'chirib tashlasa bo'ladi. Docker image'ga kirmaydi.
