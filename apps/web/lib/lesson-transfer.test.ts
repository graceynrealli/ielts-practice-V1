import { ApiError } from "@ielts/shared";
import { describe, expect, it } from "vitest";
import { downloadedNotice, downloadFailedText, editorExportSource, exportFile, neverPublished, skippedText } from "./lesson-transfer";

const today = new Date(2026, 11, 3, 23, 30);

describe("exportFile", () => {
  it("names one lesson after its id and writes it as an object", () => {
    const file = exportFile([{ id: "a1-05-so-huu", title: "Sở hữu" }], today);
    expect(file.name).toBe("a1-05-so-huu.json");
    expect(JSON.parse(file.text)).toEqual({ id: "a1-05-so-huu", title: "Sở hữu" });
    expect(file.text.endsWith("}\n")).toBe(true);
  });

  it("writes several lessons as a list named by the local date", () => {
    const file = exportFile([{ id: "a" }, { id: "b" }], today);
    expect(file.name).toBe("bai-hoc-2026-12-03.json");
    expect(JSON.parse(file.text)).toEqual([{ id: "a" }, { id: "b" }]);
  });

  it("never takes a file name from an id that is not a plain lesson id", () => {
    expect(exportFile([{ id: "../x" }], today).name).toBe("bai-hoc-2026-12-03.json");
    expect(exportFile([{}], today).name).toBe("bai-hoc-2026-12-03.json");
  });
});

describe("skippedText", () => {
  it("says which lessons are missing and why", () => {
    expect(skippedText([])).toBe("");
    expect(skippedText([{ id: "a", reason: "never_published" }, { id: "b", reason: "not_found" }])).toBe(
      "Không có trong file: a (chưa từng xuất bản), b (không tìm thấy).",
    );
  });
});

describe("neverPublished", () => {
  it("lists the chosen lessons that have no published version", () => {
    const lessons = [{ id: "a", publishedNumber: 1 }, { id: "b", publishedNumber: null }, { id: "c", publishedNumber: null }];
    expect(neverPublished(lessons, new Set(["a", "b"]))).toEqual(["b"]);
  });
});

describe("editorExportSource", () => {
  const versions = [{ number: 1, status: "superseded" }, { number: 2, status: "published" }, { number: 3, status: "draft" }] as const;

  it("maps the open version to the export that returns it", () => {
    expect(editorExportSource(versions, versions[1])).toBe("published");
    expect(editorExportSource(versions, versions[2])).toBe("latest");
  });

  it("has none for an old version", () => {
    expect(editorExportSource(versions, versions[0])).toBeNull();
  });
});

describe("downloadedNotice", () => {
  it("names the file and the lessons left out", () => {
    expect(downloadedNotice("a.json", [{ id: "b", reason: "not_found" }])).toEqual({ kind: "ok", text: "Đã tải a.json. Không có trong file: b (không tìm thấy)." });
  });

  it("is an error when nothing was downloaded", () => {
    expect(downloadedNotice(null, [{ id: "b", reason: "not_found" }])).toEqual({ kind: "error", text: "Chưa tải file nào. Không có trong file: b (không tìm thấy)." });
  });
});

describe("downloadFailedText", () => {
  it("asks to sign in again when the session ended", () => {
    expect(downloadFailedText(new ApiError(401, "x"))).toBe("Phiên đăng nhập đã hết. Đăng nhập lại rồi tải tiếp.");
  });

  it("blames the network otherwise", () => {
    expect(downloadFailedText(new TypeError("fetch failed"))).toBe("Không tải được. Kiểm tra mạng rồi thử lại.");
  });
});
