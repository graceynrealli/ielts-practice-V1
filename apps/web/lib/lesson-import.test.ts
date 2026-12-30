import { ApiError, lessonContentIssues, lessonSchema, publishIssues, type ImportPreview } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { ValidationFailed } from "./admin-api";
import {
  failureText, IMPORT_MAX_BYTES, importable, parseImportFile, sampleLessonText, shortValue, tooLarge, withBatchIssues, withRateLimit,
} from "./lesson-import";

const preview = (status: ImportPreview["status"]): ImportPreview => ({ status, latestNumber: null, errors: [], warnings: [], changes: [] });

describe("parseImportFile", () => {
  it("reads one lesson or a list", () => {
    expect(parseImportFile('{"id":"a"}')).toEqual({ ok: true, lessons: [{ id: "a" }] });
    expect(parseImportFile('\uFEFF[{"id":"a"},{"id":"b"}]')).toEqual({ ok: true, lessons: [{ id: "a" }, { id: "b" }] });
  });

  it("says which line is broken", () => {
    expect(parseImportFile('{\n  "id": "a",\n  oops\n}')).toEqual({ ok: false, error: "File này không phải JSON hợp lệ (dòng 3). Sửa file rồi chọn lại." });
  });

  it("still explains when the line is unknown", () => {
    expect(parseImportFile("")).toEqual({ ok: false, error: "File này không phải JSON hợp lệ. Sửa file rồi chọn lại." });
  });

  it("refuses an empty list", () => {
    expect(parseImportFile("[]")).toEqual({ ok: false, error: "File không có bài nào." });
  });
});

describe("tooLarge", () => {
  it("accepts the largest lessons of the course", () => {
    expect(tooLarge({ body: "a".repeat(900 * 1024) })).toBe(false);
  });

  it("counts bytes, not characters", () => {
    expect(tooLarge({ body: "a".repeat(1000) })).toBe(false);
    expect(tooLarge({ body: "ạ".repeat(IMPORT_MAX_BYTES / 2) })).toBe(true);
  });
});

describe("withBatchIssues", () => {
  const lesson = (id: string, slug: string, order: number) => ({ id, slug, level: "A1", order });

  it("marks every lesson that clashes within the file as invalid", () => {
    const result = withBatchIssues([lesson("a", "s", 1), lesson("b", "s", 2), lesson("c", "c", 3)], [preview("new"), preview("new"), preview("new")]);
    expect(result.map((p) => p?.status)).toEqual(["invalid", "invalid", "new"]);
    expect(result[0]?.errors.map((e) => e.path)).toEqual(["slug"]);
  });

  it("keeps a lesson that could not be checked unchecked", () => {
    expect(withBatchIssues([lesson("a", "s", 1), {}], [null, preview("new")])).toEqual([null, preview("new")]);
  });
});

describe("importable", () => {
  it("allows only new and changed lessons", () => {
    const statuses = ["new", "changed", "identical", "open_draft", "archived", "invalid"] as const;
    expect(statuses.filter((s) => importable(preview(s)))).toEqual(["new", "changed"]);
    expect(importable(null)).toBe(false);
  });
});

describe("withRateLimit", () => {
  it("waits and tries again on 429", async () => {
    const wait = vi.fn(async () => {});
    const call = vi.fn().mockRejectedValueOnce(new ApiError(429, "x")).mockResolvedValueOnce("ok");
    await expect(withRateLimit(call, wait)).resolves.toBe("ok");
    expect(wait).toHaveBeenCalledTimes(1);
  });

  it("gives up after the limit resets and passes other errors through", async () => {
    const wait = vi.fn(async () => {});
    await expect(withRateLimit(() => Promise.reject(new ApiError(429, "x")), wait)).rejects.toThrow("x");
    expect(wait).toHaveBeenCalledTimes(7);
    await expect(withRateLimit(() => Promise.reject(new Error("offline")), wait)).rejects.toThrow("offline");
    expect(wait).toHaveBeenCalledTimes(7);
  });
});

describe("failureText", () => {
  it("explains each way a request can fail", () => {
    expect(failureText(new ApiError(401, "x"))).toBe("Phiên đăng nhập đã hết. Đăng nhập lại rồi thử tiếp.");
    expect(failureText(new ApiError(413, "x"))).toBe("Bài lớn hơn 2 MB.");
    expect(failureText(new ValidationFailed([{ path: "title", message: "Thiếu" }]))).toBe("Tiêu đề: Thiếu");
    expect(failureText(new ApiError(403, "x"))).toBe("Bạn không còn quyền nhập bài.");
    expect(failureText(new ApiError(429, "x"))).toBe("Gửi quá nhiều yêu cầu. Đợi một phút rồi thử lại.");
    expect(failureText(new ApiError(500, "x"))).toBe("Máy chủ báo lỗi (500). Thử lại sau.");
    expect(failureText(new TypeError("fetch failed"))).toBe("Không gửi được. Kiểm tra mạng rồi thử lại.");
  });
});

describe("shortValue", () => {
  it("shows a value briefly", () => {
    expect(shortValue("Sở hữu")).toBe("Sở hữu");
    expect(shortValue([1])).toBe("[1]");
    expect(shortValue("a".repeat(200))).toHaveLength(120);
    expect(shortValue(undefined)).toBe("");
  });
});

describe("sample file", () => {
  it("is a lesson that can be imported and published", () => {
    const lesson = lessonSchema.parse(JSON.parse(sampleLessonText()));
    expect(lessonContentIssues(lesson)).toEqual([]);
    expect(publishIssues(lesson)).toEqual([]);
  });
});
