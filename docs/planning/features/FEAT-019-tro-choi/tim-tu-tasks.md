# Việc: Tìm từ bản mới

Một nhánh `feature/feat-019-timtu`, mỗi việc một commit, làm theo TDD. Spec: `tim-tu-spec.md`, hợp đồng: `tim-tu-api-contract.yaml`, giao diện: `mock/tim-tu.html`.

**Thứ tự:** TT01 làm ngay (chỉ file trong `games/wordsearch/`). TT02 đến TT04 làm sau khi nhánh `feature/feat-019-latthe-stages` vào main (cùng sửa `classic-api.ts`, `games.service.ts`, `games.css`, tab Game và client API trên mobile), rồi rebase.

## TT01 shared (`packages/shared/src/games/wordsearch/`)
- `levels.ts`: `type WordSearchLevel = "easy"|"mid"|"hard"`; `wordSearchLevelSchema`; `WORD_SEARCH_LEVELS[level] = {size, count, directions}` theo AC1; `clueFor(level, word): string` (easy `knee`, mid `k _ _ _`, hard `_ _ _ _`); `wordSearchStars(hints): 1|2|3`.
- `words.ts`: `dropOverlapping(words: GameWord[]): GameWord[]` giữ thứ tự, bỏ từ chứa hoặc nằm trong từ đã giữ, xuôi hoặc ngược.
- `grid.ts`: `buildWordSearch(words, size, rng, directions)`; chữ lấp lấy từ chữ của các từ ẩn cộng `aeiounrst`; `snapSelection(start, end, size): [number, number][]`.
- `topics.ts`: `VOCAB_TOPIC_LABELS: Record<string, string>` (15 chủ đề như trong mock).
- `rude.ts`: `findRude(cells, placements)`; `buildWordSearch` đổi chữ lấp hoặc dựng lại bảng khi trúng (AC10).
- Test: mỗi mức chỉ đặt theo hướng của mức; `dropOverlapping(["ear","bear","cat","tac"])` còn `["ear","cat"]`; `snapSelection([0,0],[1,5],8)` là 6 ô trên hàng 0; điểm cuối ngoài bảng bị cắt ở mép; `wordSearchStars(0,2,3)` là 3, 2, 1. Cập nhật snapshot Tìm từ trong `games-seed.test.ts`.

## TT02 api
- `classic-api.ts`: `roundStartSchema` thêm `level`, `topic` tùy chọn; `WordSearchRound` theo hợp đồng (giữ `words: string[]`, thêm `level`, `entries`); `topicsResultSchema`.
- `GameWord` thêm `topic?`, `exampleEn?`; hai store trả về.
- `games.service.ts`: lọc pool theo topic và độ dài <= size, `pickWords` lấy đúng `count` (lấy 3x rồi cắt làm mất ưu tiên từ mới), `dropOverlapping`; thiếu thì `pickWords` bù từ phần pool còn lại không chồng lấn; dưới 3 từ trả 409; dựng bảng thử lại tối đa 60 lần. `topics()` và `GET /games/topics`.
- e2e: mỗi mức đúng size và số từ; topic chỉ có A2 với người học A1 vẫn chia được; topic lạ trả 409; body cũ chơi mức Dễ và `grid.words` vẫn là chuỗi; gửi từ trùng trong `foundWords` chỉ đếm một; `/games/topics` cần đăng nhập.

## TT03 web
- `apps/web/components/games/wordsearch-game.tsx` cùng các màn chọn, chơi, kết quả theo mock; CSS tách `wordsearch.css`; logic chọn ô ở `lib/games/wordsearch-state.ts`.
- `round-runner.tsx` nhận tham số `{level, topic}` khi chia ván và cho game tự vẽ phần ôn ở màn kết quả.
- Test state: đọc ngược tính; từ đã tìm không tính lại; gợi ý trỏ vào từ chưa tìm.

## TT04 mobile
- Màn Tìm từ trong tab Game, cùng luồng với web; kéo bằng `PanResponder`, vệt vẽ bằng `View` xoay (không thêm thư viện vẽ); `expo-speech` để đọc; client API thêm `level`, `topic`, `getGameTopics()`.
- Test jest: chạm hai đầu tìm được từ; đủ từ gọi `complete` một lần với đúng `foundWords`; chưa đăng nhập thấy lời mời đăng nhập.
