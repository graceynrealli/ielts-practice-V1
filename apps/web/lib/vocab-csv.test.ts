import { describe, expect, it } from "vitest";
import { CSV_TEMPLATE, parseCsv, readVocabCsv } from "./vocab-csv";

describe("vocabulary CSV", () => {
  it("keeps commas, quotes and line breaks inside a quoted cell, and drops the byte order mark", () => {
    expect(parseCsv('\uFEFFa,b\r\n"one, two","say ""hi""\nthen go"\r\n\r\n')).toEqual([["a", "b"], ["one, two", 'say "hi"\nthen go']]);
  });

  it("names the cells after the first line", () => {
    expect(readVocabCsv(CSV_TEMPLATE)).toEqual({
      rows: [{ word: "get along with", meaningVi: "hoà thuận với", pos: "phrase", level: "B1", topic: "feelings", exampleEn: "I get along with her, mostly.", ipa: "" }],
    });
  });

  it("refuses a file without the two needed columns, with an unknown one, empty or too long", () => {
    expect(readVocabCsv("word\ncat")).toHaveProperty("error");
    expect(readVocabCsv("word,meaningVi,extra\ncat,mèo,x")).toHaveProperty("error");
    expect(readVocabCsv("word,meaningVi\n")).toHaveProperty("error");
    expect(readVocabCsv(`word,meaningVi\n${"cat,mèo\n".repeat(501)}`)).toHaveProperty("error");
  });
});
