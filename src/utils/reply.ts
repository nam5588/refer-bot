import fs from "node:fs";

import { Context, InlineKeyboard, InputFile } from "grammy";

import { logger } from "../logger";

/**
 * `.env`dagi WELCOME_PHOTO qiymatini grammY tushunadigan ko'rinishga keltiradi.
 * - bo'sh → null (rasmsiz)
 * - http(s):// → URL (grammY string sifatida qabul qiladi)
 * - mavjud fayl yo'li → InputFile
 * - aks holda → Telegram file_id (string)
 */
export function resolvePhoto(value: string): InputFile | string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  if (fs.existsSync(v)) return new InputFile(v);
  return v;
}

/** Caption'li rasm yuboradi; rasm bo'sh/yaroqsiz bo'lsa matnli xabarga tushadi. */
export async function answerWithPhoto(
  ctx: Context,
  photoValue: string,
  caption: string,
  keyboard?: InlineKeyboard,
): Promise<void> {
  const photo = resolvePhoto(photoValue);
  if (photo !== null) {
    try {
      await ctx.replyWithPhoto(photo, { caption, reply_markup: keyboard });
      return;
    } catch (err) {
      logger.warn("Rasmni yuborib bo'lmadi, matnli xabarga tushamiz:", err);
    }
  }
  await ctx.reply(caption, { reply_markup: keyboard });
}
