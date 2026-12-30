import type { CourseSaved } from "../../lib/course-progress";
import { GameButton } from "../practice/game-button";
import { Text } from "../text";
import { course } from "./ui";

export type SaveState = CourseSaved | { status: "saving" };

/** `onReload` loads the lesson again, for a result that was refused because the lesson changed. */
export function SaveLine({ save, onRetry, onReload }: { save: SaveState; onRetry: () => void; onReload: () => void }) {
  if (save.status === "stale") return <GameButton label="Bài vừa được cập nhật. Tải lại bài" tone="plain" small onPress={onReload} />;
  if (save.status === "failed") return <GameButton label="Chưa lưu được. Thử lại" tone="plain" small onPress={onRetry} />;
  const text =
    save.status === "saving" ? "Đang lưu..."
    : save.status === "guest" ? "Đã lưu trên máy. Đăng nhập để nhận XP."
    : save.xp > 0 ? `+${save.xp} XP`
    : "Đã lưu. Phần này đã nhận XP trước đó.";
  return <Text style={course.text} accessibilityLiveRegion="polite">{text}</Text>;
}
