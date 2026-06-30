import { InlineKeyboard } from "grammy";

import { CB_INVITE, CB_LEADERBOARD, CB_VERIFY } from "./constants";
import * as uz from "./locales/uz";
import { ChannelLink } from "./services/channel";

/** Har bir kanal uchun «📢 Obuna» tugmasi + «✅ Tasdiqlash». */
export function subscriptionKeyboard(links: ChannelLink[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const link of links) {
    if (link.url) kb.url(`📢 ${link.title}`, link.url).row();
  }
  kb.text(uz.BTN_VERIFY, CB_VERIFY);
  return kb;
}

/** Asosiy menyu — inline tugmalar (post tagida, «Tasdiqlash» uslubida). */
export function mainMenuInline(): InlineKeyboard {
  return new InlineKeyboard()
    .text(uz.MENU_INVITE, CB_INVITE)
    .row()
    .text(uz.MENU_LEADERBOARD, CB_LEADERBOARD);
}
