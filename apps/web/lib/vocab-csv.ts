/** Reads the word file of the CSV import (FEAT-038 AC21): comma separated, quoted cells, UTF-8. */

export const CSV_COLUMNS = ["word", "meaningVi", "pos", "level", "topic", "exampleEn", "ipa"] as const;
export const CSV_MAX_ROWS = 500;
export const CSV_TEMPLATE = `${CSV_COLUMNS.join(",")}\nget along with,hoà thuận với,phrase,B1,feelings,"I get along with her, mostly.",\n`;

/** Cells by line. A quoted cell may hold commas, line breaks and doubled quotes. */
export const parseCsv = (raw: string): string[][] => {
  const text = raw.replace(/^\uFEFF/, "");
  const lines: string[][] = [];
  let line: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    line.push(cell);
    cell = "";
  };
  const endLine = () => {
    endCell();
    if (line.some((value) => value.trim() !== "")) lines.push(line);
    line = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === ",") endCell();
    else if (char === "\n") endLine();
    else if (char !== "\r") cell += char;
  }
  if (cell !== "" || line.length > 0) endLine();
  return lines;
};

export type CsvRows = { rows: Record<string, string>[] } | { error: string };

/** The first line names the columns. */
export const readVocabCsv = (raw: string): CsvRows => {
  const [header, ...body] = parseCsv(raw);
  const names = (header ?? []).map((name) => name.trim());
  const unknown = names.filter((name) => !(CSV_COLUMNS as readonly string[]).includes(name));
  if (!names.includes("word") || !names.includes("meaningVi")) return { error: "Dòng đầu phải có cột word và meaningVi." };
  if (unknown.length) return { error: `Không có cột: ${unknown.join(", ")}.` };
  if (body.length === 0) return { error: "File không có dòng nào." };
  if (body.length > CSV_MAX_ROWS) return { error: `Mỗi lần nhập tối đa ${CSV_MAX_ROWS} dòng.` };
  return { rows: body.map((cells) => Object.fromEntries(names.map((name, i) => [name, (cells[i] ?? "").trim()]))) };
};
