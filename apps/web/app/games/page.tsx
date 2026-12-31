import "../../components/games/games-hub.css";
import { AppLink } from "../../components/app-link";

export const metadata = { title: "Game từ vựng · IELTS Practice" };

const GAMES = [
  { href: "/games/memory", tone: "mint", emoji: "🃏", name: "Lật thẻ", text: "Lật từng cặp thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt." },
  { href: "/games/ghepchu", tone: "sun", emoji: "🔤", name: "Ghép chữ", text: "Đọc nghĩa, chạm các chữ cái để điền nốt những chữ còn thiếu." },
  { href: "/games/wordsearch", tone: "sky", emoji: "🔎", name: "Tìm từ", text: "Tìm các từ giấu trong bảng chữ cái." },
  { href: "/games/ban-chu", tone: "sun", emoji: "🎯", name: "Bắn chữ", text: "Bắn vào từ tiếng Anh đúng nghĩa trước khi bóng chạm vạch." },
] as const;

const GamesHub = () => (
  <section className="gh">
    <h1>Game từ vựng</h1>
    <p className="muted">Chơi vài phút để ôn từ. Mỗi ván có từ mới; hoàn thành ván được thêm XP (XP từ game có giới hạn mỗi ngày).</p>
    <ul className="gh-grid">
      {GAMES.map((g) => (
        <li key={g.href}>
          <AppLink className="gh-card" data-tone={g.tone} href={g.href}>
            <span className="gh-art" aria-hidden="true">{g.emoji}</span>
            <span className="gh-body">
              <strong>{g.name}</strong>
              <span className="muted">{g.text}</span>
            </span>
            <span className="gh-play" aria-hidden="true">Chơi</span>
          </AppLink>
        </li>
      ))}
    </ul>
  </section>
);

export default GamesHub;
