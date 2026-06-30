// O'zbek tilidagi barcha UI matnlari (kelajakda ru.ts/en.ts qo'shsa bo'ladi).

export const BRAND = "Rebels School";

// Tugmalar
export const BTN_VERIFY = "✅ Tasdiqlash";

// Asosiy menyu inline tugmalari
export const MENU_INVITE = "👥 Do'stlarni taklif qilish";
export const MENU_LEADERBOARD = "🏆 Leaderboard";

// Menyu guard / holat xabarlari
export const NEED_START = "Iltimos, avval /start bosing va kanalga obuna bo'ling.";
export const SUBSCRIPTION_OK = "✅ Obuna tasdiqlandi!";

// «Tasdiqlash» bosilib, obuna topilmaganda chiqadigan alert (popup)
export const NOT_SUBSCRIBED_ALERT =
  "❌ Siz hali kanal(lar)ga obuna bo'lmadingiz.\n" +
  "Obuna bo'ling va qaytadan «✅ Tasdiqlash»ni bosing.";

function channelBullets(titles: string[]): string {
  return titles.map((t) => `  • ${t}`).join("\n");
}

export function successPost(target: number): string {
  return (
    "🎉 <b>Tabriklaymiz!</b> A'zoligingiz tasdiqlandi.\n\n" +
    `👥 Endi <b>${target}</b> ta do'stingizni taklif qiling va bepul ` +
    "darslarni qo'lga kiriting!\n\n" +
    "Quyidagi «👥 Do'stlarni taklif qilish» tugmasini bosib, " +
    "do'stlaringizga yuboriladigan postni oling 👇"
  );
}

export function welcome(channelTitles: string[], target: number): string {
  return (
    "📚 <b>Rebellarim!</b>\n\n" +
    "Bepul darslik guruhimga <b>abadiy</b> qo'shilish uchun quyidagi " +
    "shartlarni bajaring:\n\n" +
    `1️⃣ Shaxsiy havolangizni <b>${target}</b> nafar do'stingizga ulashing. ` +
    "Ular albatta quyidagi kanal(lar)ga obuna bo'lishi shart:\n" +
    `${channelBullets(channelTitles)}\n` +
    "2️⃣ Uni tasdiqlang! So'ng sizga havola yuboriladi.\n" +
    "3️⃣ Havola orqali kiring va darslarimdan mazza qilib foydalaning! 🎓\n\n" +
    "👇 Avval o'zingiz kanalga obuna bo'lib «✅ Tasdiqlash»ni bosing:"
  );
}

export function invitePost(link: string): string {
  // Havola MATN ichida — post forward qilinganda do'st o'sha havola orqali
  // kirib referrer'ga hisoblanadi.
  return (
    `📚 <b>${BRAND}</b> — bepul darslik! 🎓\n\n` +
    "Bepul darslik guruhimizga qo'shiling — 100% tekin!\n" +
    "Marafonda qatnashing va bilimingizni oshiring 💪\n\n" +
    "👇 Botga kirish uchun havola:\n" +
    `${link}`
  );
}

export function forwardInstructions(target: number): string {
  return (
    "🔝 Yuqoridagi postni do'stlaringizga ulashing.\n\n" +
    "Post ustida biroz ushlab turing (yoki ➦ tugmasi) → <b>Forward</b> → " +
    "bir nechta do'stingizni belgilang → <b>Send</b>. Post tanlangan " +
    "hammasiga bittada yuboriladi — hech narsa yozish shart emas.\n\n" +
    `<b>${target}</b> ta do'stingiz sizning taklif havolangiz orqali botga ` +
    "kirib kanal(lar)ga a'zo bo'lsa, bot sizga loyiha kanali uchun bir " +
    "martalik link beradi. 🎁"
  );
}

export function progressBar(count: number, target: number, slots = 10): string {
  const t = Math.max(target, 1);
  const filled = Math.min(slots, Math.round((slots * count) / t));
  const bar = "█".repeat(filled) + "░".repeat(slots - filled);
  return `${bar}  ${count} / ${t}`;
}

export function rewardUnlocked(link: string): string {
  return (
    "🎉 <b>Tabriklaymiz!</b>\n\n" +
    "Siz barcha shartlarni bajardingiz va marafon kanaliga kirish " +
    "huquqini qo'lga kiritdingiz! 🔓\n\n" +
    "Quyidagi havola orqali yopiq marafon kanaliga qo'shiling:\n" +
    `👉 ${link}\n\n` +
    "⚠️ Havola faqat siz uchun va bir martalik."
  );
}

export function referralConfirmedNotice(count: number, target: number): string {
  const left = Math.max(target - count, 0);
  const tail =
    left === 0 ? "🎯 Maqsadga yetdingiz!" : `Yana <b>${left}</b> ta qoldi 💪`;
  return (
    "🎉 Yangi do'stingiz havolangiz orqali qo'shildi!\n\n" +
    `${progressBar(count, target)}\n${tail}`
  );
}

export function leaderboard(
  rows: Array<[string, number]>,
  mePosition: number | null,
): string {
  if (rows.length === 0) {
    return (
      "🏆 <b>Reyting</b>\n" +
      "➖➖➖➖➖➖➖➖➖\n" +
      "Hozircha hech kim taklif qilmagan.\n" +
      "Birinchi bo'ling! 🚀"
    );
  }
  const medals: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
  const lines = ["🏆 <b>Reyting — TOP 10</b>", "➖➖➖➖➖➖➖➖➖"];
  rows.forEach(([name, count], idx) => {
    const rank = idx + 1;
    const prefix = medals[rank] ?? `${rank}.`;
    lines.push(`${prefix} ${name} — <b>${count}</b> ta`);
  });
  if (mePosition !== null) {
    lines.push("➖➖➖➖➖➖➖➖➖");
    lines.push(`📍 Sizning o'rningiz: <b>${mePosition}</b>-o'rin`);
  }
  return lines.join("\n");
}
