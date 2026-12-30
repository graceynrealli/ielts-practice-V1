import type { CourseSaved } from "../../lib/course-progress";
import { GameButton } from "../practice/game-button";
import { Text } from "../text";
import { course } from "./ui";

export type SaveState = CourseSaved | { status: "saving" };

export function SaveLine({ save, onRetry }: { save: SaveState; onRetry: () => void }) {
  if (save.status === "failed") return <GameButton label="Chưa lưu được. Thử lại" tone="plain" small onPress={onRetry} />;
  const text =
    save.status === "saving" ? "Đang lưu..."
    : save.status === "guest" ? "Đã lưu trên máy. Đăng nhập để nhận XP."
    : save.xp > 0 ? `+${save.xp} XP`
    : "Đã lưu. Phần này đã nhận XP trước đó.";
  return <Text style={course.text} accessibilityLiveRegion="polite">{text}</Text>;
}
