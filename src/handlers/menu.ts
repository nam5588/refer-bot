import { Bot, Context } from "grammy";

import { config } from "../config";
import { CB_INVITE, CB_LEADERBOARD } from "../constants";
import { Deps } from "../deps";
import { mainMenuInline } from "../keyboards";
import * as uz from "../locales/uz";
import { User } from "../models";
import { answerWithPhoto } from "../utils/reply";

export function registerMenuHandlers(bot: Bot, deps: Deps): void {
  // «👥 Do'stlarni taklif qilish» — forward posti + yo'riqnoma.
  bot.callbackQuery(CB_INVITE, async (ctx) => {
    const user = await requireSubscribed(ctx, deps);
    if (!user) return;
    await ctx.answerCallbackQuery();

    const link = `https://t.me/${ctx.me.username}?start=${user.referral_code}`;
    // 1) Do'stlarga forward qilinadigan taklif posti (rasm + havola matnda).
    await answerWithPhoto(ctx, config.welcomePhoto, uz.invitePost(link));
    // 2) Postni qanday forward qilishni o'rgatuvchi yo'riqnoma + menyu tugmalari.
    await ctx.reply(uz.forwardInstructions(config.referralTarget), {
      reply_markup: mainMenuInline(),
    });
  });

  // «🏆 Leaderboard» — top foydalanuvchilar.
  bot.callbackQuery(CB_LEADERBOARD, async (ctx) => {
    const user = await requireSubscribed(ctx, deps);
    if (!user) return;
    await ctx.answerCallbackQuery();

    const top = await deps.users.getTopByReferrals(10);
    const rows: Array<[string, number]> = top.map((u) => [
      displayName(u),
      u.referral_count,
    ]);
    const mePosition =
      user.referral_count > 0
        ? await deps.users.getRank(user.referral_count)
        : null;
    await ctx.reply(uz.leaderboard(rows, mePosition), {
      reply_markup: mainMenuInline(),
    });
  });
}

async function requireSubscribed(
  ctx: Context,
  deps: Deps,
): Promise<User | null> {
  const from = ctx.from;
  const user = from ? await deps.users.getByTelegramId(from.id) : null;
  if (!user || !user.subscribed) {
    await ctx.answerCallbackQuery({ text: uz.NEED_START, show_alert: true });
    return null;
  }
  return user;
}

function displayName(u: User): string {
  if (u.first_name) return u.first_name;
  if (u.username) return `@${u.username}`;
  return `ID ${u.telegram_id}`;
}
