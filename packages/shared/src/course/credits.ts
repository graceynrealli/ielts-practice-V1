/** Open data behind the vocabulary course (FEAT-034 R5). Shown on the "Nguồn dữ liệu" screen of web and app. */
export { TATOEBA_CREDITS } from "./credits-data";

export type CourseSource = { name: string; use: string; license: string; url: string; licenseUrl?: string; notice?: string };

/** The MIT licence asks for its notice to travel with the data. */
const IPA_DICT_NOTICE = `The MIT License (MIT)

Copyright (c) 2016 dohliam

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

export const DATA_SOURCES: CourseSource[] = [
  {
    name: "CEFR-J Wordlist 1.6",
    use: "Danh sách từ, từ loại và cấp độ. The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Retrieved from http://www.cefr-j.org/download_eng.html on 31/12/2026.",
    license: "Dùng tự do, kể cả thương mại, có ghi nguồn",
    url: "http://www.cefr-j.org/download_eng.html",
  },
  {
    name: "ipa-dict (tiếng Anh Mỹ)",
    use: "Phiên âm, đã đổi cách ký hiệu. Copyright (c) 2016 dohliam.",
    license: "MIT",
    notice: IPA_DICT_NOTICE,
    url: "https://github.com/open-dict-data/ipa-dict",
  },
  {
    name: "Tatoeba",
    use: "Một phần câu ví dụ và bản dịch, có câu đã được sửa. Người viết từng câu ghi ở danh sách bên dưới.",
    license: "CC BY 2.0 FR",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/fr/",
    url: "https://tatoeba.org",
  },
];

export const tatoebaSentenceUrl = (id: number): string => `https://tatoeba.org/sentences/show/${id}`;
