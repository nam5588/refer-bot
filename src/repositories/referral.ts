import { Collection, MongoServerError } from "mongodb";

import {
  COLLECTION_REFERRALS,
  REFERRAL_CONFIRMED,
  REFERRAL_PENDING,
} from "../constants";
import { getDb } from "../db";
import { Referral } from "../models";

export class ReferralRepository {
  private col: Collection<Referral>;

  constructor() {
    this.col = getDb().collection<Referral>(COLLECTION_REFERRALS);
  }

  /**
   * Yangi `pending` referral. `invited` unique index tufayli takror yozuv
   * `false` qaytaradi (foydalanuvchi allaqachon biror inviter'ga biriktirilgan).
   */
  async createPending(referrer: number, invited: number): Promise<boolean> {
    try {
      await this.col.insertOne({
        referrer,
        invited,
        status: REFERRAL_PENDING,
        created_at: new Date(),
        confirmed_at: null,
      });
      return true;
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) return false;
      throw err;
    }
  }

  getByInvited(invited: number): Promise<Referral | null> {
    return this.col.findOne({ invited });
  }

  /** Inviter'ning tasdiqlangan (confirmed) referrallar soni — count'ni qayta hisoblash uchun. */
  countConfirmedForReferrer(referrer: number): Promise<number> {
    return this.col.countDocuments({ referrer, status: REFERRAL_CONFIRMED });
  }

  /**
   * `pending -> confirmed` (idempotent): faqat hozir `pending` bo'lganni
   * o'zgartiradi. Ikkinchi marta chaqirilsa `null` — count oshmaydi.
   */
  async confirm(invited: number): Promise<Referral | null> {
    return this.col.findOneAndUpdate(
      { invited, status: REFERRAL_PENDING },
      { $set: { status: REFERRAL_CONFIRMED, confirmed_at: new Date() } },
      { returnDocument: "after" },
    );
  }
}
