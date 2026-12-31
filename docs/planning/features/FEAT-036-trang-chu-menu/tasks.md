# FEAT-036 Trang chủ và menu mới: kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Thêm Trang chủ và menu 4 mục cho web và app.

**Architecture:** Không đổi API. Cả hai nơi dùng `continueItems` của `@ielts/shared` để chọn mục "Học tiếp". Web dùng lại `ContinueCard` và `fetchMeContent`; app có thẻ riêng cho Trang chủ.

**Tech Stack:** Next.js + vitest (`apps/web`), Expo Router + jest (`apps/mobile`).

**Spec:** `docs/planning/features/FEAT-036-trang-chu-menu/spec.md` (bản vẽ: xem link trong spec).

## Global Constraints

- TypeScript strict, không `any`; không thêm dependency; không sửa `apps/api`, `packages/shared`.
- Menu: "Trang chủ", "Lộ trình", "Game", "Của tôi" (đúng thứ tự), có icon và chữ, mỗi mục cao từ 44px, chữ không xuống dòng ở 320px.
- Thứ tự lộ trình đưa vào `continueItems`: `grammar`, `cefr`, `ielts`.
- Không hiện số XP thưởng. Chuỗi ngày 0 thì ẩn. Không đổi trang Lộ trình, Game, Của tôi.
- Mỗi việc một nhánh một PR từ `main`, theo thứ tự T1 đến T4. Commit theo skill `commit`, không nhắc tới Claude.

## Review Focus

1. Không tải được lộ trình nào: thẻ phải báo lỗi, không được nói "đã học hết" (`continueItems` trả `[]` khi không có lộ trình). Test ở T1, T3.
2. Không tải được tiến độ: báo lỗi, không hiện "Bắt đầu học". Test ở T1, T3.
3. Không tải được khóa từ vựng: chỉ thiếu mục từ vựng. Test ở T1, T3.
4. Đã đăng nhập nhưng tên chưa về: không được hiện "Chào bạn mới". Test ở T1, T3.
5. Cỡ chữ hệ thống lớn, tên bài dài, màn 320px: không cắt chữ menu, không tràn ngang. Test ở T4, đo ở T5.

---

### Task 1: Trang chủ web

**Files:**
- Create: `apps/web/components/home/continue-state.ts`, `home-view.tsx`, `home.css`, `home.test.tsx`
- Modify: `apps/web/app/page.tsx`, `apps/web/lib/gate.ts`, `apps/web/lib/gate.test.ts`, `apps/web/components/games/duel/framework.test.ts`

**Interfaces:**
- Consumes: `fetchMeContent(): Promise<MeContent>`, `useMeData()`, `useCourseProgress(source)` (từ `components/me/`), `useSessionUser()`, `ContinueCard({ items })`, `Mascot`.
- Produces:
  - `homeContinueState(input: { roadmaps: readonly Roadmap[]; decks: readonly CourseDeck[]; progress: Block<ProgressEntry[]>; course: CourseProgress[] | null }): Block<ContinueItem[]>`
  - `HomeContent(props: { name: string | null; state: Block<ContinueItem[]>; onRetry: () => void })` (hiển thị thuần, để test)
  - `HomeView(props: MeContent)`; `HOME_PATH = "/"`

- [ ] **Step 1: Viết test (`home.test.tsx`)**

```tsx
it("errors instead of saying finished when no roadmap loaded", () => {
  expect(homeContinueState({ roadmaps: [], decks: [], progress: { status: "ready", data: [] }, course: [] })).toEqual({ status: "error" });
});
it("errors when progress failed", () => {
  expect(homeContinueState({ roadmaps: [grammar], decks: [], progress: { status: "error" }, course: [] }).status).toBe("error");
});
it("waits for course progress", () => {
  expect(homeContinueState({ roadmaps: [grammar], decks: [], progress: { status: "ready", data: [] }, course: null }).status).toBe("loading");
});
it("still offers the lesson without vocabulary decks", () => {
  const state = homeContinueState({ roadmaps: [grammar], decks: [], progress: { status: "ready", data: [] }, course: [] });
  expect(state).toMatchObject({ status: "ready", data: [{ kind: "path", started: false }] });
});
it("greets by name, and never calls a signed-in learner new", () => {
  expect(render({ name: "Lan" })).toContain("Chào, Lan");
  expect(render({ name: null })).toContain("Chào bạn");
  expect(render({ name: null })).not.toContain("Chào bạn mới");
});
it("shows the practice tiles", () => {
  expect(render({ name: null })).toContain('href="/phat-am"');
  expect(render({ name: null })).toContain('href="/games"');
});
```
Trong `gate.test.ts` và `framework.test.ts`, đổi các kỳ vọng `"/roadmap"` của `returnPath` thành `"/"`.

- [ ] **Step 2: Chạy `pnpm --filter @ielts/web test`, phải FAIL** (chưa có module, `returnPath` còn trả `/roadmap`).
- [ ] **Step 3: Viết code.**
  - `app/page.tsx`: `dynamic = "force-dynamic"`, trả `<HomeView {...await fetchMeContent()} />`.
  - Thứ tự khối: lời chào, khung Mầm (`mood="happy"`), `ContinueCard`, "Luyện thêm" (Phát âm "Nghe mẫu từng âm", Game "Chơi để nhớ từ"). Từ 640px khung Mầm và thẻ chia hai cột.
  - XP và chuỗi ngày đã có ở header (`HeaderStats`), không vẽ lại trong trang.
  - Lỗi: `BlockError`; nếu `roadmaps` rỗng thì `router.refresh()`, ngược lại `reload()` (như `me-view.tsx`).
- [ ] **Step 4: Chạy `pnpm --filter @ielts/web test && pnpm --filter @ielts/web typecheck`, phải PASS.**
- [ ] **Step 5: Commit** `feat(web): add the home page`

### Task 2: Menu web

**Files:**
- Modify: `apps/web/components/main-nav.tsx`, `apps/web/components/icons.tsx`, `apps/web/app/globals.css`, `apps/web/components/admin/admin-link.tsx` (chỉ khi cần class)
- Test: `apps/web/components/main-nav.test.tsx` (mới)

**Interfaces:**
- Consumes: route `/` của Task 1.
- Produces: `isDockPath(path: string): boolean`; `<nav className="site-nav site-nav-dock">` khi `isDockPath`.

- [ ] **Step 1: Viết test**

```tsx
it.each(["/", "/roadmap", "/games", "/me", "/me/xp"])("docks on %s", (p) => expect(isDockPath(p)).toBe(true));
it.each(["/lessons/a1", "/lessons/a1/practice", "/games/memory", "/course/x", "/phat-am", "/settings", "/admin"])(
  "does not dock on %s", (p) => expect(isDockPath(p)).toBe(false));
// render với usePathname giả, AdminLink giả
it("lists the four items in order", () => expect(labels(html("/"))).toEqual(["Trang chủ", "Lộ trình", "Game", "Của tôi"]));
it.each([["/", "Trang chủ"], ["/roadmap", "Lộ trình"], ["/lessons/a1", "Lộ trình"], ["/games/memory", "Game"], ["/me/xp", "Của tôi"]])(
  "marks %s", (p, label) => expect(current(html(p))).toEqual([label]));
```

- [ ] **Step 2: Chạy `pnpm --filter @ielts/web test`, phải FAIL.**
- [ ] **Step 3: Viết code.** Mỗi mục có icon `aria-hidden` và chữ; mục chọn nền `var(--mint-soft)`, chữ `var(--green-ink)`.
  - Từ 640px: viên thuốc ở header, icon cạnh chữ.
  - Dưới 640px: `.site-nav` ẩn; `.site-nav-dock` là thanh `position: fixed` cách mép 14px, bo 30px, icon trên chữ, cộng `env(safe-area-inset-bottom)`. `body:has(.site-nav-dock)` thêm `padding-bottom` đủ để footer không bị che. Bỏ các luật `.site-nav`/`.pillnav` cũ ở hai media query không còn dùng.
- [ ] **Step 4: Chạy test và typecheck, phải PASS.**
- [ ] **Step 5: Commit** `feat(web): redesign the main menu`

### Task 3: Trang chủ app

**Files:**
- Create: `apps/mobile/lib/home-data.ts`, `apps/mobile/components/home/home-screen.tsx`, `apps/mobile/components/home/continue-card.tsx`, `apps/mobile/tests/home.test.tsx`

**Interfaces:**
- Consumes: `api.getRoadmap`, `api.getCourseDecks`, `api.getCourseDeck`, `useProgressBlock`, `useStreakBlock`, `useXpBlock`, `useCourseProgress` (trả `{ progress, failed }`), `useSession`, `StreakChip`, `XpChip`, `Mascot`, `GameCard`, `GameButton`.
- Produces:
  - `loadHomeContent(api): Promise<{ roadmaps: Roadmap[]; decks: CourseDeck[] }>`
  - `HomeContinueCard({ items }: { items: readonly ContinueItem[] })`
  - `HomeScreen()`

- [ ] **Step 1: Viết test (`home.test.tsx`)**, mock `../lib/api`, `../lib/session`, `expo-router` như `tabs.test.tsx`
  - `loadHomeContent`: trả lộ trình theo thứ tự grammar, cefr, ielts; một lộ trình lỗi thì bỏ; cả ba lỗi thì `rejects.toThrow()`; `getCourseDecks` lỗi thì `decks: []`.
  - Khách: thấy "Chào bạn mới", "Đăng nhập để lưu tiến độ", nút "Bắt đầu học"; bấm nút gọi `push({ pathname: "/lessons/[slug]", params: { slug } })`.
  - Người đăng nhập tên "Lan": "Chào, Lan", không có "Chào bạn mới"; tên rỗng: "Chào bạn".
  - Hai mục: một nút "Học tiếp" và một dòng "Cũng đang học"; bấm mục từ vựng gọi `push({ pathname: "/course/lessons/[lessonId]", params: { lessonId } })`.
  - `getProgress` lỗi hoặc cả ba lộ trình lỗi: thấy "Thử lại", không thấy "Bạn đã học hết" và "Bắt đầu học".
  - `items` rỗng: "Bạn đã học hết các bài hiện có!".
- [ ] **Step 2: Chạy `pnpm --filter @ielts/mobile test -- home`, phải FAIL.**
- [ ] **Step 3: Viết code.**
  - Không dùng `TRACK_ORDER` của `lib/roadmap` (thứ tự ielts, cefr, grammar); khai hằng `CONTINUE_TRACKS` trong `home-data.ts`.
  - Thứ tự khối: tên app + lời chào + `StreakChip`; khung Mầm (`size` khoảng 168) kèm `XpChip`; `HomeContinueCard`; "Luyện thêm" với Phát âm (`/phat-am`) và Game (`/games`). Chữ giống web (`apps/web/components/me/continue-card.tsx`).
  - Tự chừa vùng an toàn phía trên vì tab này không có header.
- [ ] **Step 4: Chạy `pnpm --filter @ielts/mobile test && pnpm --filter @ielts/mobile typecheck`, phải PASS.**
- [ ] **Step 5: Commit** `feat(mobile): add the home screen`

### Task 4: Menu app

**Files:**
- Move: `apps/mobile/app/(tabs)/index.tsx` thành `app/(tabs)/roadmap.tsx`
- Create: `apps/mobile/app/(tabs)/index.tsx` (chỉ xuất `HomeScreen`)
- Modify: `app/(tabs)/_layout.tsx`, `components/game/tab-icon.tsx`, `components/game/icons.tsx`, `app/lessons/[slug].tsx`, `app/lessons/[slug]/practice/index.tsx`, `app/lessons/[slug]/practice/[difficulty].tsx`
- Test: `tests/tabs.test.tsx`, `tests/tab-icon.test.tsx`, `tests/lesson-stepper.test.tsx`, `tests/practice-route.test.tsx`

**Interfaces:**
- Consumes: `HomeScreen` (Task 3).
- Produces: tab `index` "Trang chủ" (`headerShown: false`), `roadmap` "Lộ trình", `games` "Game", `me` "Của tôi"; `TabIcon` thêm `name="path"` (`PathIcon`).

- [ ] **Step 1: Sửa test trước.** `tabs.test.tsx` import `RoadmapScreen` từ `../app/(tabs)/roadmap`; `lesson-stepper` và `practice-route` kỳ vọng `"/roadmap"` thay `"/"`; thêm `"path"` và `"cards"` vào `it.each` của `tab-icon`.
- [ ] **Step 2: Chạy `pnpm --filter @ielts/mobile test`, phải FAIL.**
- [ ] **Step 3: Viết code.** `dismissTo("/")` và `replace("/")` sau bài học đổi thành `"/roadmap"`. Thanh tab nổi bằng `tabBarStyle`: cách hai bên 14, cách đáy `bottom + 8`, bo 30, viền 2; giữ trong luồng bố cục (không `position: "absolute"`) để không che nội dung; vùng quanh thanh cùng màu `game.bg`. Mục chọn có nền `game.mintSoft`. Chiều cao vẫn tăng theo `fontScale`. Giữ đĩa icon hiện có nếu nền mục đã đủ rõ.
- [ ] **Step 4: Chạy test và typecheck, phải PASS.**
- [ ] **Step 5: Commit** `feat(mobile): add the home tab and a floating menu`

### Task 5: Nghiệm thu

- [ ] Chạy web với API và DB ở máy, kiểm AC1-AC5, AC8 ở 1280, 440, 390, 360, 320px; chụp ảnh Trang chủ và menu.
- [ ] App trên simulator hoặc điện thoại: AC1-AC7, thêm cỡ chữ hệ thống lớn nhất. Không có thiết bị thì ghi rõ là chưa kiểm.
- [ ] Ghi kết quả vào cuối file này; chạy skill `pre-pr-check` trước mỗi PR.

## Nghiệm thu (31/12/2026)

- Test: shared 1193, api 391 (66 bỏ qua), web 676, mobile 473, đều qua. Đóng gói Android (`expo export`) thành công. ESLint sạch trên các file đã sửa (`pnpm lint` toàn repo còn lỗi sẵn có).
- Web (Chrome headless, API và Postgres tạm ở máy): AC2 đạt; AC4, AC5, AC8 đạt khi đo ở 1280, 440, 390, 360, 320px; chưa đăng nhập vào `/` thì sang `/welcome`; bài học, ván game, Cài đặt không có thanh đáy.
- **Chưa xem ảnh chụp bằng mắt** (công cụ đọc ảnh lỗi kết nối), nên bố cục và màu chưa được kiểm.
- **Chưa chạy app trên thiết bị hay simulator**: thanh tab nổi, cỡ chữ lớn, quay về Lộ trình sau bài học mới chỉ kiểm bằng test.

### Sau review toàn nhánh

- Đã sửa: thiếu lộ trình ngữ pháp thì báo lỗi (không nói đã học hết); "Thử lại" đọc lại cả tiến độ từ vựng; app đọc lại phần bị thiếu khi quay về tab; header desktop một dòng từ 1280px (78px, đo được; 640-1279px menu xuống dòng riêng, 130px); tên đăng nhập chỉ còn cho trình đọc màn hình; vùng quanh thanh tab app cùng màu nền; chữ menu web không đè nhau khi phóng to chữ.
- Để sau: thẻ Trang chủ app nháy "Đang tải" mỗi lần quay lại tab; nút "Về lộ trình" cuối bài trên app dùng `replace` (nên là `dismissTo`); chưa có test điều hướng thật bằng `expo-router/testing-library`; header admin ở 640px cao 178px (trước 170px).
- Review lần hai: đã sửa chip streak trên Trang chủ app dính mép phải.
- Để sau (review lần hai): thiếu lộ trình khác ngữ pháp mà danh sách rỗng thì vẫn có thể nói đã học hết; app đọc lại khi quay về tab thì xóa thẻ đang hiện (nên đọc nền và giữ dữ liệu cũ); thông báo gộp tài khoản che menu web ở 640-1279px; "Thử lại" trên web có thể đổi nút chính khi từ vựng về sau; nhãn quay lại trên iOS vẫn ghi "Lộ trình" khi mở bài từ Trang chủ; từ 1280px header web (1240px) rộng hơn nội dung (1080px).
