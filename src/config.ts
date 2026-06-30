import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Majburiy .env o'zgaruvchisi yo'q yoki bo'sh: ${name}`);
  }
  return value.trim();
}

function parseIds(raw: string): number[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
}

export const config = {
  // Telegram
  botToken: required("BOT_TOKEN"),

  // MongoDB
  mongoUri: required("MONGO_URI"),
  dbName: process.env.DB_NAME?.trim() || "referral_bot",

  // Channels
  requiredChannels: parseIds(process.env.REQUIRED_CHANNELS ?? ""),
  privateChannel: Number(required("PRIVATE_CHANNEL")),

  // Referral
  referralTarget: Number(process.env.REFERRAL_TARGET?.trim() || "5"),

  // Obuna tasdiqlangach yuboriladigan post rasmi: local yo'l, http(s) URL yoki file_id.
  welcomePhoto: process.env.WELCOME_PHOTO?.trim() || "",

  supportUsername: process.env.SUPPORT_USERNAME?.trim() || "@support",
} as const;
