import { Bot, Context } from "grammy";

import { config } from "../config";
import { CB_VERIFY } from "../constants";
import { Deps } from "../deps";
import { mainMenuInline, subscriptionKeyboard } from "../keyboards";
import * as uz from "../locales/uz";
import { logger } from "../logger";
import { answerWithPhoto } from "../utils/reply";

export function registerUserHandlers(bot: Bot, deps: Deps): void {
  // `/start [code]` — ro'yxatga olish, obunani tekshirish, asosiy holat.
  bot.command("start", async (ctx) => {
    const from = ctx.from;
    if (!from) return;

    const payload = (ctx.match as string) || null; // referral_code yoki null
    await deps.registration.register(
      from.id,
      from.username ?? null,
      from.first_name ?? null,
      payload,
    );

    // Taklif qilingan do'st BOTGA KIRISHI bilanoq (obunani kutmasdan) uni
    // taklif qilgan referrer hisobiga qo'shamiz. Idempotent.
    await deps.referral.confirmForInvited(ctx.api, from.id);

    if (!(await deps.channels.isSubscribedAll(ctx.api, from.id))) {
      const links = await deps.channels.getLinks(ctx.api);
      const titles = links.map((l) => l.title);
      await answerWithPhoto(
        ctx,
        config.welcomePhoto,
        uz.welcome(titles, config.referralTarget),
        subscriptionKeyboard(links),
      );
      return;
    }

    await applyVerifiedState(ctx, deps, from.id);
    await sendSuccess(ctx);
  });

  // «✅ Tasdiqlash» tugmasi.
  bot.callbackQuery(CB_VERIFY, async (ctx) => {
    const from = ctx.from;
    if (!from) {
      await ctx.answerCallbackQuery();
      return;
    }

    const missing = await deps.channels.missingLinks(ctx.api, from.id);
    if (missing.length > 0) {
      // Welcome posti rasm bo'lgani uchun edit ishlamaydi — alert ko'rsatamiz.
      await ctx.answerCallbackQuery({
        text: uz.NOT_SUBSCRIBED_ALERT,
        show_alert: true,
      });
      return;
    }

    await applyVerifiedState(ctx, deps, from.id);
    await ctx.answerCallbackQuery({ text: uz.SUBSCRIPTION_OK });
    await sendSuccess(ctx);
  });
}

async function applyVerifiedState(
  ctx: Context,
  deps: Deps,
  userId: number,
): Promise<void> {
  await deps.users.setSubscribed(userId, true);
  // Bu foydalanuvchi kimningdir taklifi bo'lsa — inviter count'ini oshiradi.
  await deps.referral.confirmForInvited(ctx.api, userId);
  // Bu foydalanuvchining o'zi shartni bajargan bo'lishi mumkin.
  await deps.referral.checkAndGrantReward(ctx.api, userId);
  logger.info(`Obuna tasdiqlandi va holat yangilandi: user=${userId}`);
}

async function sendSuccess(ctx: Context): Promise<void> {
  await answerWithPhoto(
    ctx,
    config.welcomePhoto,
    uz.successPost(config.referralTarget),
    mainMenuInline(),
  );
}
