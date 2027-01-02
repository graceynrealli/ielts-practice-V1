import { DATA_SOURCES, TATOEBA_CREDITS, tatoebaSentenceUrl } from "@ielts/shared";
import Link from "next/link";

export const metadata = { title: "Nguồn dữ liệu · IELTS Practice" };

const DataSourcesPage = () => (
  <article className="card prose2">
    <Link href="/settings" className="btn btn-secondary btn-small">← Cài đặt</Link>
    <h1>Nguồn dữ liệu</h1>
    <p>Khoá từ vựng dùng các nguồn mở dưới đây. Nghĩa tiếng Việt, ghi chú và các câu ví dụ còn lại do AI soạn và được người quản trị duyệt trước khi đăng.</p>
    {DATA_SOURCES.map((source) => (
      <section key={source.name}>
        <h2><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a></h2>
        <p>{source.use}</p>
        <p>Giấy phép: {source.licenseUrl ? <a href={source.licenseUrl} target="_blank" rel="noreferrer">{source.license}</a> : source.license}.</p>
        {source.notice ? (
          <details>
            <summary>Nguyên văn giấy phép</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{source.notice}</p>
          </details>
        ) : null}
      </section>
    ))}
    {TATOEBA_CREDITS.length ? (
      <section>
        <h2>Người viết câu trên Tatoeba</h2>
        <ul>
          {TATOEBA_CREDITS.map(({ author, ids }) => (
            <li key={author}>
              <details>
                <summary>{author} ({ids.length} câu)</summary>
                {ids.map((id) => (
                  <span key={id}><a href={tatoebaSentenceUrl(id)} target="_blank" rel="noreferrer">#{id}</a>{" "}</span>
                ))}
              </details>
            </li>
          ))}
        </ul>
      </section>
    ) : null}
  </article>
);

export default DataSourcesPage;
