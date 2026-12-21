import "../../components/games/games.css";

export const metadata = { title: "Game từ vựng · IELTS Practice" };

const GAMES = [
  { href: "/games/memory", emoji: "🃏", name: "Lật thẻ", text: "Lật từng cặp thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt." },
  { href: "/games/ghepchu", emoji: "🔤", name: "Ghép chữ", text: "Đọc nghĩa, chạm các chữ cái để điền nốt những chữ còn thiếu." },
  { href: "/games/wordsearch", emoji: "🔎", name: "Tìm từ", text: "Tìm các từ giấu trong bảng chữ cái." },
] as const;

const GamesHub = () => (
  <section className="gm">
    <h1>Game từ vựng</h1>
    <p>Chơi vài phút để ôn từ. Mỗi ván có từ mới; hoàn thành ván được thêm XP (tối đa 20 XP mỗi ngày từ game).</p>
    <div className="gm-hub">
      {GAMES.map((g) => (
        <a key={g.href} className="gm-card" href={g.href}>
          <span className="gm-emoji" aria-hidden="true">{g.emoji}</span>
          <strong>{g.name}</strong>
          <span>{g.text}</span>
        </a>
      ))}
    </div>
  </section>
);

export default GamesHub;
