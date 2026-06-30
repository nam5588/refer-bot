import { Api } from "grammy";

import { SUBSCRIBED_STATUSES } from "../constants";
import { logger } from "../logger";

export interface ChannelLink {
  chatId: number;
  title: string;
  url: string | null;
}

export class ChannelService {
  private links: ChannelLink[] = [];

  constructor(private requiredChannels: number[]) {}

  /** Kanal nomi + obuna URL'lari (birinchi chaqiruvda keshlanadi). */
  async getLinks(api: Api): Promise<ChannelLink[]> {
    if (this.links.length) return this.links;

    const links: ChannelLink[] = [];
    for (const chatId of this.requiredChannels) {
      try {
        const chat = (await api.getChat(chatId)) as {
          title?: string;
          username?: string;
          invite_link?: string;
        };
        const title = chat.title ?? "Kanal";
        let url: string | null = null;
        if (chat.username) url = `https://t.me/${chat.username}`;
        else if (chat.invite_link) url = chat.invite_link;
        else {
          logger.warn(
            `Kanal uchun join URL topilmadi (chat_id=${chatId}). ` +
              "Kanalga username yoki invite link qo'shing.",
          );
        }
        links.push({ chatId, title, url });
      } catch (err) {
        logger.error(
          `Kanal ma'lumotini olib bo'lmadi (chat_id=${chatId}). ` +
            "Bot ushbu kanalda admin ekanini tekshiring:",
          err,
        );
      }
    }
    this.links = links;
    return links;
  }

  /** Foydalanuvchi obuna bo'lMAGAN kanallar. */
  async missingLinks(api: Api, userId: number): Promise<ChannelLink[]> {
    const links = await this.getLinks(api);
    const missing: ChannelLink[] = [];
    for (const link of links) {
      if (!(await this.isMember(api, link.chatId, userId))) missing.push(link);
    }
    return missing;
  }

  async isSubscribedAll(api: Api, userId: number): Promise<boolean> {
    for (const chatId of this.requiredChannels) {
      if (!(await this.isMember(api, chatId, userId))) return false;
    }
    return true;
  }

  private async isMember(
    api: Api,
    chatId: number,
    userId: number,
  ): Promise<boolean> {
    try {
      const member = await api.getChatMember(chatId, userId);
      if (member.status === "restricted") {
        return member.is_member === true;
      }
      return SUBSCRIBED_STATUSES.includes(member.status);
    } catch (err) {
      logger.error(
        `getChatMember xato (chat_id=${chatId}). ` +
          "Bot ushbu kanalda admin ekanini tekshiring:",
        err,
      );
      return false;
    }
  }
}
