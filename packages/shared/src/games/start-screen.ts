/** Words and pictures of the screen before a ván, the same on web and app. */
export const GAME_START_TEXT = {
  solo: "▶ Oánh solo",
  duel: "⚔️ Rủ bạn so tài",
  mixed: "🌈 Trộn tất cả",
  pickTopic: "Hoặc chọn một chủ đề để oánh solo",
  reward: "⭐ Chơi để nhận XP và sao",
  xpReward: "⭐ Chơi để nhận XP",
  record: (best: number): string => `🏆 Kỷ lục: ${best}`,
} as const;

export const VOCAB_TOPIC_ICONS: Record<string, string> = {
  family: "👪", food: "🍎", home: "🏠", animals: "🐱", colors: "🎨", body: "✋", nature: "🌳", school: "🎒",
  daily: "⏰", feelings: "😊", travel: "✈️", clothes: "👕", jobs: "🧑‍⚕️", time: "📅", actions: "🏃",
};
export const VOCAB_TOPIC_FALLBACK_ICON = "🌱";

/** Sideways step of the path between two topics, in pixels. */
export const TOPIC_PATH_SWAY = 80;
