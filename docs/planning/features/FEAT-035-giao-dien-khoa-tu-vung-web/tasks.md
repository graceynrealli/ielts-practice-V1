# Giao diện khoá từ vựng CEFR (web): kế hoạch thực thi

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans hoặc superpowers:subagent-driven-development. Đánh dấu `- [ ]` khi xong.

**Goal:** Web có trọn luồng học từ vựng theo thiết kế đã duyệt, với một bộ A1 duy nhất.

**Architecture:** Chỉ đổi `apps/web`, hàm dùng chung trong `packages/shared/src/course` và script dựng nội dung. API giữ nguyên. Bảng chọn chế độ là một component dùng ở trang đường học và trang bài.

**Tech Stack:** Next.js 15, React 19, CSS thuần theo token trong `globals.css`, vitest (+ jsdom, Testing Library), `node --test` cho script.

**Spec:** `./spec.md`. Thiết kế: https://claude.ai/artifact/5Gpok8Ewvj2CfxPEdkd6fg

## Global Constraints
- Không đổi API, schema database, `COURSE_PASS_PERCENT` (80), `COURSE_MAX_STARS` (4).
- Không thêm thư viện. Mascot dùng `components/practice/mascot.tsx`, icon thêm vào `components/icons.tsx`.
- Chữ trên màn hình tiếng Việt; code, commit tiếng Anh; không `any`.
- Màn hẹp 360px không cuộn ngang; vùng bấm tối thiểu 48px (`--min-tap`); máy tính từ 860px.
- Mỗi việc: một nhánh từ `main`, một PR, test viết trước, chạy `pre-pr-check`. Commit và PR không nhắc Claude/Anthropic.
- Kiểm tra chung trước mỗi PR: `pnpm -r typecheck && pnpm -r lint && pnpm -r test`.

## Review Focus
1. Thẻ có ghi chú dài và 3 ví dụ trên màn 360px: thẻ cao lên hoặc cuộn được, không che nút (test ở T4).
2. Mở thẳng đường dẫn bài chưa mở: không học được, có đường về (T4).
3. Tải tiến độ lỗi hoặc hết phiên: đường học không kẹt "Đang tải", có "Thử lại" (T3).
4. 92 ô: trang tự cuộn tới bài đang học, không cuộn khi người dùng đã cuộn (T3).
5. Lưu bài tập thất bại rồi "Thử lại", hoặc bấm "Xem lại" rồi quay về: không gửi lại lần hai ngoài ý muốn (T5).

---

### T1: Một bộ A1 duy nhất
Nhánh `feat/feat-035-t1-a1-one-deck`. Kèm ba file kế hoạch này trong commit đầu.

**Files:**
- Modify: `scripts/course-cards/{lib.mjs,lib.test.mjs,build.mjs,prepare.mjs}`
- Create: `scripts/course-cards/first-lesson.A1.json` (chuyển bài viết tay từ `content/courses/cefr-a1-basic.json`; tên bài "Chào hỏi")
- Regenerate: `content/courses/cefr-a1-basic.json`; xoá 16 file `cefr-a1-<chủ đề>.json`
- Test: `scripts/course-cards/lib.test.mjs`, `apps/api/src/course/course-content.test.ts`

**Interfaces:** Produces `buildDeck(items, { deck: {id, level, title, order}, firstLesson?: {title, cards} })` trả về `{ deck, lessons }` (thay `buildDecks`). Mã bài vẫn là `<deck.id>-<order>`.

- [ ] Viết test (thay test `a1-basics` cũ):
  - `firstLesson` là bài order 1, bài chủ đề đánh số tiếp từ 2 liền nhau;
  - thứ tự bài theo thứ tự khoá của `TOPICS`, tên bài bằng `TOPICS[topic]`;
  - chủ đề dưới 4 từ vẫn dồn vào `basics`;
  - content test: chỉ có một file `cefr-a1-*`, `lessons.length === 92`, tổng thẻ `=== 1092`, không trùng `word|pos` trong cả bộ.
- [ ] Chạy `node --test scripts/course-cards/lib.test.mjs` và `pnpm --filter @ielts/api test course-content`: phải đỏ.
- [ ] Viết `buildDeck`, sửa `build.mjs` (xoá mọi file `cefr-a1-*` rồi ghi một file) và `prepare.mjs` (từ đã dùng = bài viết tay + mọi file trừ `cefr-<cấp>-basic.json`).
- [ ] `node scripts/course-cards/build.mjs A1` (cần `.cache/course-cards/A1`; **không** chạy lại `prepare.mjs` vì số thứ tự từ phải giữ nguyên).
- [ ] So tập thẻ trước và sau (sắp theo `word|pos`): giống hệt. `git diff` của `credits-data.ts`, `credits.A1.json`: rỗng.
- [ ] Test xanh, commit `feat(content): merge the A1 decks into one`.

### T2: Tab CEFR
Nhánh `feat/feat-035-t2-cefr-tab`.

**Files:**
- Create: `apps/web/components/course/course-home.tsx`, `use-course-progress-state.ts`, `course-home.test.tsx`
- Modify: `components/roadmap-view.tsx` (+ test), `components/course/course.css`; Delete: `deck-list.tsx`
- Modify: `packages/shared/src/course/progress.ts` (+ `course.test.ts`)

**Interfaces:**
- Produces `deckPercentDone(deck: {id: string; lessonCount: number}, progress: readonly CourseProgress[]): number`
- Produces `useCourseProgressState(): { loaded: Saved<CourseProgress[]> | null; progress: CourseProgress[]; reload: () => void }` (tách từ `course-path.tsx`)
- Produces `CourseHome({ decks }: { decks: readonly CourseDeckSummary[] })`

- [ ] Test `deckPercentDone`: 2/92 → 2; 0 bài → 0; tiến độ của `cefr-a1-basic-extra-1` không tính cho `cefr-a1-basic`; `cardsDone: false` không tính.
- [ ] Test `CourseHome`: có khung "TỪ VỰNG" + "CEFR" và "1 cấp đã mở · 1.092 thẻ" (số theo `vi-VN`); dòng A1 là link `/course/cefr-a1-basic` với "92 bài · đã học 2%"; A2, B1, B2 là "Sắp có", không phải link; hai bộ cùng cấp hiện hai dòng; bộ C1 đã đăng vẫn hiện.
- [ ] Test `RoadmapView`: có bộ → `CourseHome`, "Phát âm" nằm sau danh sách cấp; không bộ → như cũ.
- [ ] Chạy đỏ → viết code → xanh → commit `feat(course): CEFR tab with level rows`.

### T3: Đường học và bảng chọn bài
Nhánh `feat/feat-035-t3-deck-path`.

**Files:**
- Create: `components/course/{lesson-panel.tsx,lesson-sheet.tsx,deck-path.test.tsx,lesson-panel.test.tsx,path-state.ts,path-state.test.ts}`
- Modify: `components/course/{course-path.tsx,course.css}`, `components/site-header.tsx`, `components/icons.tsx`, `lib/scroll-to-current.ts` (chỉ nếu cần)

**Interfaces:**
- Produces `lessonPathStates(lessons: readonly {id: string}[], progress): Map<string, "done" | "current" | "open" | "locked">`
- Produces `LessonPanel({ lesson: {id, order, title, cardCount}, deckTitle: string, progress: CourseProgress | undefined })`
  - "Học thẻ" → `/course/lessons/{id}?mode=cards`, chọn Nghĩa → Từ thì thêm `&dir=reverse`
  - "Bài tập" → `/course/lessons/{id}?mode=quiz`
- Produces `LessonSheet({ children, onClose })`: hộp thoại dưới đáy (`role="dialog"`, `aria-modal`, Esc và bấm nền để đóng, trả focus về ô đã bấm)

- [ ] Test `lessonPathStates`: chưa học gì → bài 1 `current`, còn lại `locked`; xong bài 1 → 1 `done`, 2 `current`; xong hết → không có `current`.
- [ ] Test `LessonPanel`: chưa học thẻ thì "Bài tập" bị khoá, có "Xem hết thẻ để mở Bài tập"; đã học thì là link; chọn Nghĩa → Từ đổi `href`; "Nghe viết", "Luyện nói" là "Sắp có".
- [ ] Test `CoursePath`: ô chưa mở không bấm được; ô đang học có `data-state="current"`; tiến độ lỗi hiện "Không tải được tiến độ" + "Thử lại"; bấm ô đã mở thì hiện bảng, Esc đóng.
- [ ] Viết code: đường vẽ theo từng đoạn giữa hai ô (cách của `lesson-row.tsx`), so le trái/phải; cuộn bằng `scrollToCurrentNode` sau khi tiến độ về; từ 860px bảng là cột phải dính, mặc định bài `current` (hết thì bài cuối).
- [ ] `SiteHeader`: đường dẫn `/course/` thêm class `site-header-focus`, CSS ẩn dưới 860px; test class chỉ có ở `/course/*`.
- [ ] Xanh → commit `feat(course): winding lesson path with the lesson sheet`.

### T4: Học thẻ và màn hoàn thành
Nhánh `feat/feat-035-t4-card-study`, sau T3.

**Files:**
- Create: `components/course/{cards-screen.tsx,cards-done.tsx,quiz-screen.tsx,study-top-bar.tsx,save-line.tsx,course-lesson.test.tsx}`
- Modify: `components/course/{course-lesson.tsx,course.css}`, `app/course/lessons/[lessonId]/page.tsx`
- `quiz-screen.tsx` chỉ tách ra, giữ nguyên hành vi cũ (T5 mới đổi giao diện).

**Interfaces:**
- Consumes `LessonPanel`, `useCourseProgressState`, `openCourseLessons`
- Produces `CourseLessonScreen({ lesson, deck }: { lesson: CourseLesson; deck: CourseDeck })` (trang lấy thêm `fetchCourseDeck(lesson.deckId)`); đọc `?mode=cards|quiz&dir=reverse` bằng `useSearchParams` trong `Suspense` để trang vẫn ISR
- Produces `StudyTopBar({ title, onClose, help? })`, `SaveLine` (chuyển nguyên từ file cũ)

- [ ] Test: không có `mode` → `LessonPanel`; `mode=cards&dir=reverse` → mặt trước là nghĩa tiếng Việt; `mode=quiz` chưa học thẻ → `LessonPanel`; bài 2 khi chưa xong bài 1 → "Chưa mở" + link `/course/{deckId}`.
- [ ] Test: lật đủ thẻ mới có "Hoàn tất bài"; bấm → gọi `saveCourseCards` một lần, màn xong hiện "+10 XP" và "Luyện tập", "Về lộ trình", "Xem lại thẻ"; kết quả `failed` hiện "Thử lại".
- [ ] Test: thẻ có `noteVi` 400 ký tự và 3 ví dụ vẫn hiện đủ (không đặt chiều cao cố định cho mặt sau).
- [ ] Viết code theo màn 4-6 của thiết kế (thẻ xếp chồng, mascot `cheer` để `overflow: visible`, "?" mở hướng dẫn "Bấm Lật thẻ để xem nghĩa. Lật hết các thẻ để hoàn tất bài.").
- [ ] Xanh → commit `feat(course): card study and lesson done screens`.

### T5: Bài tập, kết quả, xem lại
Nhánh `feat/feat-035-t5-quiz`, sau T4.

**Files:**
- Create: `components/course/{difficulty-picker.tsx,quiz-result.tsx,quiz-review.tsx,quiz-screen.test.tsx}`
- Modify: `components/course/{quiz-screen.tsx,cards-done.tsx,course.css}`, `packages/shared/src/course/quiz.ts` (+ `course.test.ts`)

**Interfaces:**
- Produces `courseAnswerText(question: CourseQuestion, answer: CourseAnswer): string`
- Produces `QuizReview({ questions, answers, onBack })`, `DifficultyPicker({ passed: readonly Difficulty[], onStart(d: Difficulty) })`

- [ ] Test `courseAnswerText`: true_false → "Đúng"/"Sai"; choose_* → chữ của lựa chọn; type_word → chữ đã gõ; `null` → "Chưa trả lời".
- [ ] Test luồng: "Luyện tập" mở chọn độ khó (mặc định Dễ) → "Bắt đầu bài tập" → câu có nhãn A/B, thanh tiến độ, "Đúng rồi!" hoặc đáp án đúng → "Tiếp".
- [ ] Test kết quả: đạt hiện %, "x/y câu đúng", XP; không đạt hiện "Chưa đạt, thử lại nhé"; "Xem lại bài làm" liệt kê ✓/✗ với "Bạn chọn … · Đáp án …"; quay lại kết quả thì `saveCourseQuiz` vẫn chỉ được gọi một lần.
- [ ] Viết code theo màn 7-10 của thiết kế (giữ ô gõ từ cho `type_word`).
- [ ] Xanh → commit `feat(course): quiz, result and review screens`.

### T6: Nghiệm thu (không phải PR)
- [ ] Chạy bản thử cục bộ, nhập và đăng `cefr-a1-basic.json`, ghi thời gian nhập và đăng 92 bài (quá 30 giây thì báo).
- [ ] Đi trọn luồng (AC3, AC4); chụp 390px và 1280px đặt cạnh bản thiết kế (AC2).
- [ ] Kiểm tra app mobile vẫn mở được bộ 92 bài.
- [ ] Giao ảnh và kết quả cho grace; grace đồng ý mới merge, sau đó mới nhập A1 lên production.
