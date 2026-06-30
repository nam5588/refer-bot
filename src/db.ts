import { Db, MongoClient } from "mongodb";

import { config } from "./config";
import { COLLECTION_REFERRALS, COLLECTION_USERS } from "./constants";
import { logger } from "./logger";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectDb(): Promise<void> {
  // Atlas (mongodb+srv) TLS'ni Node drayveri o'zi hal qiladi — certifi shart emas.
  client = new MongoClient(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  await client.connect();
  db = client.db(config.dbName);
  await client.db("admin").command({ ping: 1 });
  logger.info(`MongoDB'ga ulanildi: db=${config.dbName}`);
  await createIndexes();
}

async function createIndexes(): Promise<void> {
  const d = getDb();
  const users = d.collection(COLLECTION_USERS);
  const referrals = d.collection(COLLECTION_REFERRALS);

  await users.createIndex({ telegram_id: 1 }, { unique: true });
  await users.createIndex({ referral_code: 1 }, { unique: true });
  await users.createIndex({ subscribed: 1 });
  await users.createIndex({ rewarded: 1 });
  await users.createIndex({ referred_by: 1 });
  await users.createIndex({ registered_at: -1 });

  // Eng muhim: bitta foydalanuvchi faqat bitta inviter'ga biriktiriladi.
  await referrals.createIndex({ invited: 1 }, { unique: true });
  await referrals.createIndex({ referrer: 1 });

  logger.info("MongoDB indekslari yaratildi");
}

export function getDb(): Db {
  if (!db) throw new Error("Database ulanmagan. Avval connectDb() chaqiring.");
  return db;
}

export async function closeDb(): Promise<void> {
  if (client) {
    await client.close();
    logger.info("MongoDB ulanishi yopildi");
  }
}
