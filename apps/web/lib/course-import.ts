import { ADMIN_BODY_MAX_BYTES, type CourseImportAction } from "@ielts/shared";

export const COURSE_ACTION_LABELS: Record<CourseImportAction, string> = {
  create: "Bài mới",
  update: "Có thay đổi",
  unchanged: "Giống hệt, bỏ qua",
};

/** A downloadable example of the import file; a test keeps it valid. */
export const COURSE_TEMPLATE = {
  deck: { id: "cefr-a1-mau", level: "A1", title: "Bộ từ mẫu A1", order: 99 },
  lessons: [
    {
      order: 1,
      title: "Bài 1",
      cards: ["cat|mèo|kæt", "dog|chó|dɔːɡ", "fish|cá|fɪʃ", "bird|chim|bɝːd"].map((row) => {
        const [word = "", meaningVi = "", ipa = ""] = row.split("|");
        return {
          word, pos: "noun", ipa, meaningVi, noteVi: "Ghi chú ngắn, có thể bỏ.",
          examples: [{ en: `I see a ${word}.`, vi: `Tôi thấy một con ${meaningVi}.` }],
        };
      }),
    },
  ],
};

export const readCourseFile = (name: string, size: number, text: string): { file: unknown } | { error: string } => {
  // The request wraps the file, so it must be a little smaller than the API limit.
  if (size > ADMIN_BODY_MAX_BYTES - 1024) return { error: `${name} lớn hơn 2 MB. Hãy chia bộ thành nhiều file.` };
  try {
    return { file: JSON.parse(text) };
  } catch {
    return { error: `${name} không phải JSON hợp lệ.` };
  }
};
