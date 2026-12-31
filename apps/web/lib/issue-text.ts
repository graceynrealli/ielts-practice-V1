/** Turns a content issue's path, such as `exercises.0.items.2.prompt`, into words and a place in the editor (AC15). */

const FIELD: Record<string, string> = {
  id: "Mã bài", slug: "Slug", title: "Tên bài", level: "Trình độ", order: "Thứ tự", version: "Phiên bản nội dung", tracks: "Lộ trình",
};

export const issuePlace = (path: string): string => {
  const [root = "", index, child, childIndex] = path.split(".");
  const nth = (value: string | undefined): number | null => (value !== undefined && /^\d+$/.test(value) ? Number(value) + 1 : null);
  const first = nth(index);
  if (root === "sections") return first === null ? "Lý thuyết" : `Phần lý thuyết ${first}`;
  if (root === "exercises") {
    if (first === null) return "Bài tập";
    const question = child === "items" ? nth(childIndex) : null;
    return question === null ? `Cấp ${first}` : `Cấp ${first}, câu ${question}`;
  }
  return FIELD[root] ?? "";
};

/** The editor step that shows the path. */
export const issueTarget = (path: string): "info" | "theory" | "exercises" => {
  const root = path.split(".")[0];
  if (root === "sections") return "theory";
  return root === "exercises" ? "exercises" : "info";
};
