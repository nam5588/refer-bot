import { Collection } from "mongodb";

import { COLLECTION_USERS } from "../constants";
import { getDb } from "../db";
import { User } from "../models";

export class UserRepository {
  private col: Collection<User>;

  constructor() {
    this.col = getDb().collection<User>(COLLECTION_USERS);
  }

  getByTelegramId(id: number): Promise<User | null> {
    return this.col.findOne({ telegram_id: id });
  }

  getByReferralCode(code: string): Promise<User | null> {
    return this.col.findOne({ referral_code: code });
  }

  async existsReferralCode(code: string): Promise<boolean> {
    const n = await this.col.countDocuments({ referral_code: code }, { limit: 1 });
    return n > 0;
  }

  async create(user: User): Promise<void> {
    await this.col.insertOne(user);
  }

  async touch(id: number): Promise<void> {
    await this.col.updateOne(
      { telegram_id: id },
      { $set: { last_activity: new Date() } },
    );
  }

  async setSubscribed(id: number, value: boolean): Promise<void> {
    await this.col.updateOne(
      { telegram_id: id },
      { $set: { subscribed: value, last_activity: new Date() } },
    );
  }

  /** Referral count'ni aniq qiymatga o'rnatadi (tasdiqlangan referrallardan qayta hisoblab). */
  async setReferralCount(id: number, count: number): Promise<void> {
    await this.col.updateOne(
      { telegram_id: id },
      { $set: { referral_count: count } },
    );
  }

  /** Shartli `rewarded: false -> true`. Allaqachon true bo'lsa false. */
  async tryMarkRewarded(id: number): Promise<boolean> {
    const r = await this.col.updateOne(
      { telegram_id: id, rewarded: false },
      { $set: { rewarded: true } },
    );
    return r.modifiedCount === 1;
  }

  async setRewardLink(id: number, link: string): Promise<void> {
    await this.col.updateOne({ telegram_id: id }, { $set: { reward_link: link } });
  }

  /** Mukofot havolasi yetkazilganini belgilaydi (qayta yuborilmasligi uchun). */
  async markRewardNotified(id: number): Promise<void> {
    await this.col.updateOne(
      { telegram_id: id },
      { $set: { reward_notified: true } },
    );
  }

  /** Link yaratish muvaffaqiyatsiz bo'lsa egallashni qaytaradi. */
  async clearRewardedForRetry(id: number): Promise<void> {
    await this.col.updateOne({ telegram_id: id }, { $set: { rewarded: false } });
  }

  async getTopByReferrals(limit = 10): Promise<User[]> {
    return this.col
      .find({ banned: { $ne: true }, referral_count: { $gt: 0 } })
      .sort({ referral_count: -1 })
      .limit(limit)
      .toArray();
  }

  /** O'zidan ko'proq referrali bo'lganlar soni + 1. */
  async getRank(referralCount: number): Promise<number> {
    const better = await this.col.countDocuments({
      banned: { $ne: true },
      referral_count: { $gt: referralCount },
    });
    return better + 1;
  }
}
