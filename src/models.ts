// MongoDB hujjat modellari (Python pydantic modellarining aynan o'zi).

export interface User {
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  language: string;
  referral_code: string;
  referred_by: number | null;
  referral_count: number;
  subscribed: boolean;
  rewarded: boolean;
  reward_link: string | null;
  reward_notified: boolean;
  banned: boolean;
  registered_at: Date;
  last_activity: Date;
}

export interface Referral {
  referrer: number;
  invited: number;
  status: string; // pending -> confirmed (yoki left)
  created_at: Date;
  confirmed_at: Date | null;
}
