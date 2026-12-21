import type { Section } from "@ielts/shared";
import { InlineText } from "./inline-text";
import { Mascot } from "./practice/mascot";

/** One block of lesson theory. Used by the learner page and the admin preview. */
export const SectionView = ({ section }: { section: Section }) => {
  switch (section.type) {
    case "text":
      return (
        <section className="block">
          {section.title && <h2>{section.title}</h2>}
          <p className="prose"><InlineText text={section.body} /></p>
        </section>
      );
    case "table":
      return (
        <section className="block">
          {section.title && <h2>{section.title}</h2>}
          <div className="table-scroll">
            <table>
              <thead><tr>{section.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {section.rows.map((row, i) => (
                  <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    case "example":
      return (
        <div className="example">
          <p className="en">{section.en}</p>
          <p className="vi">{section.vi}</p>
          {section.note && <p className="note">{section.note}</p>}
        </div>
      );
    case "pronunciation":
      return (
        <section className="block">
          {section.title && <h2>{section.title}</h2>}
          <div className="table-scroll">
            <table>
              <thead><tr><th>Từ</th><th>Phiên âm</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {section.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.word}</td>
                    <td lang="en-fonipa">/{item.ipa}/</td>
                    <td>{item.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    case "tip":
      return (
        <aside className={`tip tip-${section.kind}`}>
          <Mascot mood={section.kind === "warning" ? "worry" : "happy"} size={44} />
          <div>
            {section.title && <strong>{section.title}</strong>}
            <p className="prose"><InlineText text={section.body} /></p>
          </div>
        </aside>
      );
  }
};
