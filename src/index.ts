import { parseMode } from "@grammyjs/parse-mode";
import { Bot } from "grammy";

import { config } from "./config";
import { closeDb, connectDb } from "./db";
import { Deps } from "./deps";
import { registerMenuHandlers } from "./handlers/menu";
import { registerUserHandlers } from "./handlers/user";
import { logger } from "./logger";
import { ReferralRepository } from "./repositories/referral";
import { UserRepository } from "./repositories/user";
import { ChannelService } from "./services/channel";
import { ReferralService } from "./services/referral";
import { RegistrationService } from "./services/registration";

// Callback spam'iga qarshi oddiy per-user throttle (Verify tugmasi uchun).
const RATE_MS = 1500;

async function main(): Promise<void> {
  await connectDb();

  const users = new UserRepository();
  const referrals = new ReferralRepository();
  const deps: Deps = {
    users,
    referrals,
    registration: new RegistrationService(users, referrals),
    channels: new ChannelService(config.requiredChannels),
    referral: new ReferralService(
      users,
      referrals,
      config.privateChannel,
      config.referralTarget,
    ),
  };

  const bot = new Bot(config.botToken);
  bot.api.config.use(parseMode("HTML")); // barcha xabarlar uchun HTML parse_mode

  // Throttle middleware — handlerlardan OLDIN ro'yxatdan o'tishi shart.
  const lastCall = new Map<number, number>();
  bot.on("callback_query", async (ctx, next) => {
    const id = ctx.from?.id;
    if (id !== undefined) {
      const now = Date.now();
      if (now - (lastCall.get(id) ?? 0) < RATE_MS) {
        await ctx.answerCallbackQuery({ text: "⏳ Biroz kuting..." });
        return;
      }
      lastCall.set(id, now);
    }
    await next();
  });

  registerUserHandlers(bot, deps);
  registerMenuHandlers(bot, deps);

  bot.catch((err) => logger.error("Bot handler xatosi:", err.error));

  if (config.requiredChannels.length === 0) {
    logger.warn("REQUIRED_CHANNELS bo'sh — obuna tekshiruvi o'tkazib yuboriladi!");
  }

  // Graceful shutdown
  const stop = async () => {
    logger.info("To'xtatilmoqda...");
    await bot.stop();
    await closeDb();
    process.exit(0);
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  await bot.start({
    drop_pending_updates: true,
    onStart: async (info) => {
      logger.info(`Bot ishga tushdi: @${info.username} (id=${info.id})`);
      await bot.api.setMyCommands([
        { command: "start", description: "Botni ishga tushirish" },
      ]);
      // Kanal nomi/URL'larini oldindan keshlaymiz (admin emasligini erta aniqlaymiz).
      await deps.channels.getLinks(bot.api);
    },
  });
}

main().catch((err) => {
  logger.error("Fatal xato:", err);
  process.exit(1);
});
