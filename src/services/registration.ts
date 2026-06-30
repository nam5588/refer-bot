import { DEFAULT_LANGUAGE } from "../constants";
import { logger } from "../logger";
import { User } from "../models";
import { ReferralRepository } from "../repositories/referral";
import { UserRepository } from "../repositories/user";
import { generateReferralCode } from "../utils/referralCode";

export class RegistrationService {
  constructor(
    private users: UserRepository,
    private referrals: ReferralRepository,
  ) {}

  private async uniqueReferralCode(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const code = generateReferralCode();
      if (!(await this.users.existsReferralCode(code))) return code;
    }
    return generateReferralCode(12);
  }

  /**
   * Foydalanuvchini ro'yxatga oladi yoki mavjudini qaytaradi.
   * `referred_by` faqat YANGI foydalanuvchi uchun, faqat bir marta o'rnatiladi.
   */
  async register(
    telegramId: number,
    username: string | null,
    firstName: string | null,
    payloadCode: string | null,
  ): Promise<{ user: User; isNew: boolean }> {
    const existing = await this.users.getByTelegramId(telegramId);
    if (existing) {
      await this.users.touch(telegramId);
      return { user: existing, isNew: false };
    }

    const referredBy = await this.resolveReferrer(telegramId, payloadCode);
    const now = new Date();
    const user: User = {
      telegram_id: telegramId,
      username,
      first_name: firstName,
      language: DEFAULT_LANGUAGE,
      referral_code: await this.uniqueReferralCode(),
      referred_by: referredBy,
      referral_count: 0,
      subscribed: false,
      rewarded: false,
      reward_link: null,
      reward_notified: false,
      banned: false,
      registered_at: now,
      last_activity: now,
    };
    await this.users.create(user);
    logger.info(`Yangi foydalanuvchi: id=${telegramId} referred_by=${referredBy}`);

    if (referredBy !== null) {
      const created = await this.referrals.createPending(referredBy, telegramId);
      if (created) {
        logger.info(`Pending referral: referrer=${referredBy} invited=${telegramId}`);
      }
    }

    return { user, isNew: true };
  }

  private async resolveReferrer(
    telegramId: number,
    payloadCode: string | null,
  ): Promise<number | null> {
    if (!payloadCode) return null;

    const inviter = await this.users.getByReferralCode(payloadCode);
    if (!inviter) {
      logger.info(`Noma'lum referral kod e'tiborsiz qoldirildi: ${payloadCode}`);
      return null;
    }
    if (inviter.telegram_id === telegramId) {
      logger.info(`Self-referral bloklandi: id=${telegramId}`);
      return null;
    }
    return inviter.telegram_id;
  }
}
