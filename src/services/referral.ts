import { Api } from "grammy";

import { logger } from "../logger";
import * as uz from "../locales/uz";
import { ReferralRepository } from "../repositories/referral";
import { UserRepository } from "../repositories/user";

export class ReferralService {
  constructor(
    private users: UserRepository,
    private referrals: ReferralRepository,
    private privateChannel: number,
    private target: number,
  ) {}

  /**
   * Taklif qilingan foydalanuvchi hisobga olinganda chaqiriladi: uning
   * `pending` referralini `confirmed` qiladi, inviter `referral_count`ini
   * atomik oshiradi va inviter mukofotini tekshiradi.
   */
  async confirmForInvited(api: Api, invitedId: number): Promise<void> {
    const referral = await this.referrals.confirm(invitedId);
    if (!referral) return; // referral yo'q yoki allaqachon confirmed

    // Count'ni $inc emas, balki tasdiqlangan referrallardan QAYTA HISOBLAB
    // o'rnatamiz — shunda hech qachon drift (confirmed bo'lib count=0) bo'lmaydi.
    const newCount = await this.referrals.countConfirmedForReferrer(
      referral.referrer,
    );
    await this.users.setReferralCount(referral.referrer, newCount);

    logger.info(
      `Referral confirmed: referrer=${referral.referrer} invited=${invitedId} count=${newCount}`,
    );
    await this.notifyReferrer(api, referral.referrer, newCount);
    await this.checkAndGrantReward(api, referral.referrer);
  }

  /**
   * Shart bajarilsa yopiq kanalga bir martalik havola beradi.
   * Shart: subscribed && referral_count >= target. Idempotent.
   */
  async checkAndGrantReward(api: Api, userId: number): Promise<string | null> {
    const user = await this.users.getByTelegramId(userId);
    if (!user) return null;
    if (!user.subscribed || user.referral_count < this.target) return null;

    if (user.rewarded) {
      // Allaqachon mukofotlangan. Yetkazilmagan bo'lsa — qayta yuborib kafolatlaymiz.
      if (user.reward_link && !user.reward_notified) {
        await this.deliverReward(api, userId, user.reward_link);
      }
      return null;
    }

    // Avval atomik egallaymiz — parallel chaqiruv ikkinchi link yaratmasligi uchun.
    const claimed = await this.users.tryMarkRewarded(userId);
    if (!claimed) return null;

    let link: string;
    try {
      link = await this.createInviteLink(api);
    } catch (err) {
      await this.users.clearRewardedForRetry(userId);
      logger.error(
        `Yopiq kanal havolasini yaratib bo'lmadi (user=${userId}). ` +
          "Bot yopiq kanalda admin (can_invite_users) ekanini tekshiring:",
        err,
      );
      return null;
    }

    await this.users.setRewardLink(userId, link);
    logger.info(`Mukofot berildi: user=${userId}`);
    await this.deliverReward(api, userId, link);
    return link;
  }

  private async createInviteLink(api: Api): Promise<string> {
    const invite = await api.createChatInviteLink(this.privateChannel, {
      member_limit: 1,
      creates_join_request: false,
    });
    return invite.invite_link;
  }

  private async notifyReferrer(
    api: Api,
    referrerId: number,
    count: number,
  ): Promise<void> {
    try {
      await api.sendMessage(
        referrerId,
        uz.referralConfirmedNotice(count, this.target),
      );
    } catch (err) {
      // Inviter botni bloklagan bo'lishi mumkin — kritik emas.
      logger.info(`Inviter'ga xabar yuborilmadi (id=${referrerId}):`, err);
    }
  }

  /**
   * Mukofot havolasini yuboradi va yetkazilsa `reward_notified` belgilaydi.
   * Yuborish xato bersa — flag o'rnatilmaydi, keyingi tasdiqlashda qayta urinadi.
   */
  private async deliverReward(
    api: Api,
    userId: number,
    link: string,
  ): Promise<void> {
    try {
      await api.sendMessage(userId, uz.rewardUnlocked(link));
    } catch (err) {
      logger.warn(
        `Mukofot xabarini yuborib bo'lmadi (user=${userId}). ` +
          "Keyingi tasdiqlashda qayta urinamiz:",
        err,
      );
      return;
    }
    await this.users.markRewardNotified(userId);
  }
}
