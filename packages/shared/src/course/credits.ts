/** Open data behind the vocabulary course (FEAT-034 R5). Shown on the "Nguồn dữ liệu" screen of web and app. */
export { TATOEBA_CREDITS } from "./credits-data";

export type CourseSource = { name: string; use: string; license: string; url: string };

export const DATA_SOURCES: CourseSource[] = [
  {
    name: "CEFR-J Wordlist 1.6",
    use: "Danh sách từ, từ loại và cấp độ. The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Retrieved from http://www.cefr-j.org/download_eng.html on 31/12/2026.",
    license: "Dùng tự do, kể cả thương mại, có ghi nguồn",
    url: "http://www.cefr-j.org/download_eng.html",
  },
  {
    name: "ipa-dict (tiếng Anh Mỹ)",
    use: "Phiên âm, đã đổi cách ký hiệu. Copyright (c) open-dict-data contributors.",
    license: "MIT",
    url: "https://github.com/open-dict-data/ipa-dict",
  },
  {
    name: "Tatoeba",
    use: "Một phần câu ví dụ và bản dịch. Người viết từng câu ghi ở danh sách bên dưới.",
    license: "CC BY 2.0 FR",
    url: "https://tatoeba.org",
  },
];

export const tatoebaSentenceUrl = (id: number): string => `https://tatoeba.org/sentences/show/${id}`;
