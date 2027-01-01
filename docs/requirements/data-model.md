# Mô hình dữ liệu

Phiên bản 1.1, 02/01/2027. `main` tại PR #224. Nguồn sự thật: `apps/api/prisma/schema.prisma` và các migration trong `apps/api/prisma/migrations` (`0001_init` đến `0018_topics`; có hai thư mục cùng số 0012: `0012_duel_game`, `0012_vocab_course`). PostgreSQL, truy cập qua Prisma. Tên bảng và cột dưới đây là tên trong DB (snake_case). `[TBD]` là điều mã nguồn không định nghĩa.

## 0. Quy ước chung
- **Mã thực thể** `ENT-01`..`ENT-09` khớp [srs.md](srs.md) mục 7.1. Có 36 model.
- **Enum:** Prisma và DB **không khai báo kiểu enum nào**. Giá trị hợp lệ là cột `text`, ràng buộc bằng `CHECK` (nếu có) và zod ở `packages/shared`.
- **Khóa:** id kiểu `text`. Giá trị UUID do Prisma sinh (hoặc `gen_random_uuid()::text` ở `program_groups`, `program_units`); không có cột kiểu `uuid` của Postgres.
- **Thời gian:** `timestamp(3)` không múi giờ, ghi theo UTC. "Ngày Việt Nam" (UTC+7) dùng cho thưởng ván đầu ngày.
- **Khóa ngoại:** mọi khóa ngoại đều `ON UPDATE CASCADE`; hành vi xóa ghi ở từng bảng. "Liên kết logic" là cột trỏ tới bảng khác nhưng **không có khóa ngoại** (nét đứt trong sơ đồ).
- **Khóa lạc quan:** cột `row_version`; ghi có điều kiện `WHERE row_version = <bản đã đọc>`, sai thì API trả 409 (mục 3.2).

### Bảng tra thực thể
| ENT | Nhóm | Bảng |
|---|---|---|
| ENT-01 | Tài khoản, RBAC | `users`, `password_credentials`, `refresh_tokens`, `roles`, `user_roles` |
| ENT-02 | Bài ngữ pháp | `lessons`, `lesson_versions` |
| ENT-03 | Tiến độ, lượt làm, XP bài | `progress`, `attempts`, `level_progress` |
| ENT-04 | Cấu hình XP, game | `xp_config`, `game_xp_config`, `game_config` |
| ENT-05 | Từ vựng | `vocab_items`, `vocab_item_programs`, `topics`, `topic_list` |
| ENT-06 | Bộ thẻ | `course_decks`, `course_lessons`, `course_progress` (thẻ nằm trong jsonb) |
| ENT-07 | Khóa, nhóm, thang cấp | `programs`, `program_groups`, `program_units`, `level_scales`, `levels` |
| ENT-08 | Game | `game_rounds`, `game_word_seen`, `game_hint_wallets`, `game_topic_stars`, `game_words_learned`, `duel_rooms`, `duel_matches`, `duel_profiles`, `duel_blocks`, `duel_reports` |
| ENT-09 | Nhật ký | `audit_logs` |

## 1. Sơ đồ quan hệ
Tổng quan. Sơ đồ chi tiết nằm ở từng nhóm trong mục 2.

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : grants
    users ||--o{ progress : learns
    lessons ||--o{ lesson_versions : has
    lessons |o..o{ progress : "no FK"
    users ||--o{ course_progress : passes
    course_decks ||--o{ course_lessons : has
    programs ||--o{ program_groups : has
    program_groups ||--o{ program_units : holds
    lessons ||--o{ program_units : placed
    course_lessons ||--o{ program_units : placed
    programs ||--o{ vocab_item_programs : tags
    vocab_items ||--o{ vocab_item_programs : tagged
    users ||--o{ game_rounds : plays
```

## 2. Bảng

### 2.1. Tài khoản và phân quyền (ENT-01)
```mermaid
erDiagram
    users ||--o| password_credentials : has
    users ||--o{ refresh_tokens : has
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : grants
```

#### users
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | uuid |
| google_sub | text unique | mã người dùng Google. Tài khoản quản trị bằng mật khẩu dùng `local:<username>`; đăng nhập giả lập (dev) dùng `mock-demo-user` |
| email, name | text | cập nhật lại mỗi lần đăng nhập Google. Tài khoản mật khẩu: email là username (nếu có `@`) hoặc `<username>@admin.local`, name "Quản trị viên" |
| created_at | timestamp | mặc định now |

#### password_credentials
`user_id` PK, FK `users` (cascade); `username` unique; `password_hash`; `failed_count` int mặc định 0; `locked_until`; `updated_at`. Chỉ tạo từ biến `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` khi API khởi động (đổi hash thì đặt lại mật khẩu). Sai 5 lần liên tiếp thì khóa 15 phút; đăng nhập đúng đặt lại bộ đếm.

#### refresh_tokens
`id` PK; `user_id` FK `users` (cascade); `token_hash` unique (SHA-256, không lưu token thô); `expires_at` (30 ngày); `revoked_at`. Vòng đời: phát hành, rồi dùng một lần (xoay vòng: đặt `revoked_at` và phát token mới) hoặc thu hồi khi đăng xuất. Dòng đã thu hồi hoặc hết hạn **không được xóa**. Access token là JWT sống 15 phút, không lưu DB.

#### roles, user_roles
- `roles`: `id` PK; `key` text unique, null được; `name` unique (1..60 ký tự); `permissions text[]`.
- `user_roles`: PK (`user_id`, `role_id`); cascade từ cả `users` và `roles`.
- Quyền (zod `permissionSchema`): `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `lesson.publish`, `lesson.archive`, `user.manage`, `role.manage`, `audit.read`, `xp.manage`, `game.manage`, `vocab.read`, `vocab.edit`, `vocab.publish`, `program.manage`.
- Vai trò mặc định: `admin` "Quản trị" (mọi quyền, đặt lại đủ quyền mỗi lần khởi động), `editor` "Biên tập" (`lesson.read_draft`, `lesson.edit`, `lesson.submit`, `vocab.read`, `vocab.edit`), `reviewer` "Duyệt bài" (`lesson.read_draft`, `lesson.publish`, `vocab.read`, `vocab.publish`).
- Quy tắc ứng dụng: luôn còn ít nhất một người giữ vai trò Quản trị.

### 2.2. Bài ngữ pháp và phiên bản (ENT-02)
```mermaid
erDiagram
    lessons ||--o{ lesson_versions : "cascade"
    lessons ||--o{ program_units : "cascade"
```

#### lessons
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | kebab-case, ví dụ `a1-12-hien-tai-don`; không đổi |
| slug | text unique | dùng trong URL |
| level | text | A1..C2; kiểm bằng zod, DB không CHECK |
| order | int | số dương |
| tracks | text[] | `grammar`, `cefr`, `ielts` |
| published_number | int? | số phiên bản đang xuất bản; null nếu chưa |
| archived_at | timestamp? | khác null thì người học không thấy |
| created_at | timestamp | |

Chỗ hiển thị của bài do `program_units` quyết định (ADR 0007). `level`, `order`, `tracks` vẫn được ghi theo nội dung bản xuất bản.

#### lesson_versions
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | |
| lesson_id | text FK `lessons` (cascade) | |
| number | int | unique (`lesson_id`, `number`) |
| status | text | `draft`, `in_review`, `published`, `superseded`; DB không CHECK |
| content | jsonb | theo `lessonSchema` (mục 5) |
| row_version | int, mặc định 0 | khóa lạc quan |
| author_id | text? | liên kết logic tới `users`; null khi nhập từ file |
| created_at, updated_at, published_at | timestamp | |

Vòng đời:
```mermaid
stateDiagram-v2
    [*] --> draft : tạo, nhập, tạo bản nháp mới
    draft --> draft : lưu
    draft --> in_review : gửi duyệt
    in_review --> draft : lưu lại nội dung
    in_review --> published : xuất bản
    published --> superseded : bản khác được xuất bản
    superseded --> [*]
```
- Bản `draft` không xuất bản trực tiếp được (phải gửi duyệt). API không kiểm người duyệt khác người viết.
- Quay lại bản cũ (`superseded`): sao chép nội dung thành phiên bản mới rồi xuất bản; dòng cũ giữ nguyên.
- Đang có bản `draft` hoặc `in_review` thì không tạo thêm bản nháp.
- Đồng bộ file (`content:seed`, `content:update`) tạo và xuất bản thẳng, không qua duyệt.
- Lưu trữ đặt `archived_at`. API hiện không có thao tác bỏ lưu trữ. API không có thao tác xóa bài hay phiên bản.

### 2.3. Tiến độ, lượt làm và XP bài (ENT-03)
```mermaid
erDiagram
    users ||--o{ progress : "cascade"
    users ||--o{ attempts : "cascade"
    users ||--o{ level_progress : "cascade"
    lessons |o..o{ progress : "no FK"
    lessons |o..o{ attempts : "no FK"
    lessons |o..o{ level_progress : "no FK"
```
`lesson_id` của ba bảng không có khóa ngoại tới `lessons`, nên lịch sử còn lại dù bài đổi hoặc mất.

#### progress
PK (`user_id`, `lesson_id`). `status` (`in_progress`, `completed`); `score` int? (0..100, kiểm ở API); `highest_difficulty` text? (`easy`, `medium`, `hard`; null với bài hoàn thành trước FEAT-014); `updated_at`. Chỉ đi lên: `completed` không về `in_progress`, `score` giữ giá trị cao nhất, `highest_difficulty` không hạ.

#### attempts
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | |
| user_id | text FK `users` (cascade) | |
| lesson_id | text | |
| answers | jsonb | tối đa 64 KB khi gửi |
| score | int | 0..100 (API) |
| client_attempt_id | text? | uuid từ client, không bắt buộc; unique (`user_id`, `client_attempt_id`) để idempotent |
| difficulty | text? | null với client cũ |
| mode | text? | null = làm đầy đủ; `retry` = làm lại câu sai, không đổi mức, không cộng XP |
| passed | bool? | null với bản ghi cũ hoặc không gửi `difficulty` |
| xp_awarded | int, mặc định 0 | |
| first_pass | bool, mặc định false | |
| created_at | timestamp | |

Chỉ mục: (`user_id`, `lesson_id`), (`user_id`, `created_at`). Chỉ thêm; lần duy nhất được sửa là ghi `xp_awarded`, `first_pass` trong cùng giao dịch tạo.

#### level_progress
PK (`user_id`, `lesson_id`, `difficulty`). `status`; `best_score` int?; `xp_awarded` int mặc định 0; `passed_at`; `updated_at`. Chỉ mục (`user_id`).
- `CHECK difficulty IN ('easy','medium','hard')`, `CHECK status IN ('attempted','passed')`.
- `attempted` chỉ chuyển một chiều sang `passed`. XP trao đúng một lần bằng `UPDATE ... WHERE status <> 'passed'`.
- Migration 0005 điền sẵn: bài đã `completed` trước đó được coi là `passed` cả ba mức với XP 0.

### 2.4. Cấu hình XP và game (ENT-04)
Ba bảng độc lập, không có khóa ngoại. `updated_by` là liên kết logic tới `users`.
```mermaid
erDiagram
    xp_config {
        int id PK "CHECK id = 1"
        int easy_xp
        int medium_xp
        int hard_xp
        int row_version
    }
    game_xp_config {
        int id PK "CHECK id = 1"
        jsonb config
        int row_version
    }
    game_config {
        text game PK
        text style
    }
```

#### xp_config
Một dòng. `easy_xp`, `medium_xp`, `hard_xp` int, `CHECK BETWEEN 0 AND 1000`; `row_version` mặc định 0; `updated_by`, `updated_at`. Migration 0005 tạo sẵn 10/20/30. XP đã trao không đổi khi cấu hình đổi.

#### game_xp_config
Không có dòng cho đến khi admin lưu lần đầu (dùng mặc định trong `packages/shared`). `config` jsonb theo `gameXpConfigSchema`; `row_version` (không có mặc định; lần lưu đầu là 1); `updated_by`, `updated_at`.
- `dailyCap`: trần XP game mỗi người mỗi ngày.
- `firstWin`: `{ xp, countsTowardCap }`, mặc định `{ 5, false }`.
- `games`: `ghepchu`, `memory`, `wordsearch` (mỗi game có `solo`, `duel`), `banchu` (`solo`).
- Mỗi giá trị XP là số nguyên 0..1000 (zod).

#### game_config
Một dòng mỗi game (`game` PK): `style`, `updated_by`, `updated_at`. Hiện API chỉ dùng cho kiểu bàn của Lật thẻ. Không có dòng thì dùng kiểu mặc định. Không có `row_version`.

### 2.5. Từ vựng (ENT-05)
```mermaid
erDiagram
    vocab_items ||--o{ vocab_item_programs : "cascade"
    programs ||--o{ vocab_item_programs : "cascade"
    topics |o..o{ vocab_items : "no FK"
```

#### vocab_items
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | |
| word | text unique | DB: `CHECK word ~ '^[a-z]+$'` (xem lưu ý dưới) |
| pos | text? | `n`, `v`, `adj`, `adv`, `pron`, `prep`, `conj`, `phrase` (zod) |
| meaning_vi | text | bắt buộc; form admin tối đa 80 ký tự |
| level | text? | `CHECK` trong A1..C2 |
| topic_key | text? | liên kết logic tới `topics.key` |
| example_en | text, mặc định '' | |
| ipa | text, mặc định '' | |
| word_length | int | tính khi tạo |
| status | text, mặc định `draft` | `CHECK` trong `draft`, `in_review`, `published` |
| source | text, mặc định `self-written` | |
| reviewed_by | text? | liên kết logic tới `users` |
| row_version | int, mặc định 1 | |
| created_at, updated_at | timestamp | |

- `CHECK vocab_items_published_check`: `status = 'draft'` hoặc (`pos`, `level`, `topic_key` đều khác null).
- Chỉ mục: (`status`, `level`, `word_length`), (`topic_key`).
- Vòng đời: `draft` → `in_review` (gửi) → `published` (xuất bản; được đi thẳng từ `draft`). "Ẩn" đưa `published` về `draft` (không có trạng thái `hidden`). Sửa từ `draft`/`in_review` đưa về `draft` và xóa `reviewed_by`; sửa từ đang `published` giữ trạng thái.
- Chỉ từ `published` được đưa vào game. Không có thao tác xóa từ.
- Nhập từ seed: lần nạp đầu vào bảng trống (`--publish`) thành `published`, sau đó thành `draft`; không ghi đè từ đã có.

> **Lưu ý lệch mã và DB:** zod của admin (`vocabNewWordSchema`) cho phép cụm từ có dấu cách, gạch nối, dấu nháy (tối đa 40 ký tự), nhưng `vocab_items_word_check` của migration 0007 chưa bị migration nào gỡ. Theo SQL, ghi một cụm từ vào DB thật sẽ bị từ chối. Cần xác nhận và sửa. Schema của seed/game (`vocabWordSchema`) là `^[a-z]{3,12}$`.

#### vocab_item_programs
PK (`vocab_id`, `program_id`), cascade từ cả hai phía; chỉ mục (`program_id`). Từ có trước FEAT-038 được gắn khóa `ielts`.

#### topics, topic_list
- `topics`: `key` PK (1..30 chữ a-z), `name` (1..40 ký tự), `sort_order`. Migration 0018 tạo sẵn 15 chủ đề (cộng các mã đã dùng mà chưa có tên).
- `topic_list`: một dòng (`CHECK id = 1`), `row_version` mặc định 1 cho cả danh sách.
- Lưu danh sách = xóa hết `topics` rồi tạo lại trong một giao dịch. Ứng dụng không cho bỏ chủ đề đang có từ.

### 2.6. Bộ thẻ từ vựng (ENT-06)
```mermaid
erDiagram
    course_decks ||--o{ course_lessons : "cascade"
    course_decks |o--o{ program_groups : "set null"
    users ||--o{ course_progress : "cascade"
    course_lessons |o..o{ course_progress : "no FK"
    course_lessons ||--o{ program_units : "cascade"
```

#### course_decks
`id` PK; `level` text? (null: bộ của khóa không có cấp CEFR, người học không thấy); `title`; `order` int. Không có `row_version`. API không có thao tác xóa bộ.

#### course_lessons
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | ghép từ id bộ và số thứ tự (`courseLessonId`) |
| deck_id | text FK `course_decks` (cascade) | unique (`deck_id`, `order`) |
| order | int | |
| draft, published | jsonb? | `{ title, cards[] }` |
| draft_title, draft_cards, published_title, published_cards | text? / int? | để liệt kê mà không đọc thẻ |
| hidden | bool, mặc định false | |
| review_status | text? | `CHECK = 'in_review'` |
| version | int, mặc định 0 | +1 mỗi lần xuất bản |
| row_version | int, mặc định 1 | |
| updated_at | timestamp | |

**Thẻ** không phải bảng: `{ word (≤40), pos, ipa (≤80), meaningVi (≤120), noteVi? (≤400), examples[{ en, vi }] }`; không trùng cặp (từ, từ loại) trong một bài.

Trạng thái suy ra: `hidden`; chưa có `published` thì `draft` hoặc `in_review`; đã có `published` thì `published`, `published_with_draft` hoặc `in_review`. Xuất bản chép `draft` sang `published`, xóa `draft`, bỏ `hidden`. Nhập file ghi `draft` và xóa `review_status`.

#### course_progress
PK (`user_id`, `lesson_id`, `mode`). `mode`: `cards`, `easy`, `medium`, `hard` (DB không CHECK); `xp_awarded` int mặc định 0 (theo `xp_config`, `cards` dùng `easy_xp`); `passed_at`. Khóa chính bảo đảm XP trao một lần. `lesson_id` không có khóa ngoại.

### 2.7. Khóa học, nhóm, vị trí, thang cấp (ENT-07, ADR 0007)
```mermaid
erDiagram
    level_scales ||--o{ levels : "cascade"
    level_scales |o--o{ programs : "restrict"
    programs ||--o{ program_groups : "cascade"
    course_decks |o--o{ program_groups : "set null"
    program_groups ||--o{ program_units : "restrict"
    lessons |o--o{ program_units : "cascade"
    course_lessons |o--o{ program_units : "cascade"
```

| Bảng | Cột | Ràng buộc |
|---|---|---|
| `level_scales` | `id` PK, `name`, `row_version` (1) | không có thao tác xóa ở API |
| `levels` | `scale_id`, `code`, `name`, `sort_order` | PK (`scale_id`, `code`); cascade từ thang |
| `programs` | `id` PK, `name`, `description` (''), `level_scale_id`?, `sort_order`, `status` ('draft'), `system` (false), `row_version` (1) | `CHECK status IN ('draft','open','hidden')`; FK thang `RESTRICT`; chỉ mục (`level_scale_id`) |
| `program_groups` | `id` PK, `program_id`, `code`, `name`, `description` (''), `sort_order`, `deck_id`? | FK khóa cascade; FK bộ thẻ `SET NULL`; unique (`program_id`,`code`), (`program_id`,`id`); chỉ mục (`deck_id`) |
| `program_units` | `id` PK, `program_id`, `group_id`, `lesson_id`?, `card_lesson_id`?, `level_code`?, `position` | `CHECK num_nonnulls(lesson_id, card_lesson_id) = 1`; FK (`program_id`,`group_id`) `RESTRICT`; FK bài và bài thẻ cascade; unique (`program_id`,`lesson_id`), (`program_id`,`card_lesson_id`) |

- `program_units` chỉ mục: (`program_id`,`group_id`,`position`), (`lesson_id`), (`card_lesson_id`).
- `level_code` là liên kết logic tới `levels` của thang thuộc khóa (ứng dụng kiểm).
- Khóa hệ thống tạo sẵn: `grammar`, `cefr`, `ielts` (`open`, `system = true`), cùng dùng thang `cefr` (A1..C2). Khóa `ielts` có nhóm `listening`, `reading`, `writing`, `speaking`, `chung`.
- Quy tắc ứng dụng: không xóa khóa hệ thống; không xóa khóa hoặc nhóm còn bài; mã nhóm không đổi; không bỏ mức đang có bài; không đổi thang khi khóa còn bài xếp theo mức; bài thẻ không rời nhóm gốc (nhóm giữ bộ thẻ của nó).
- `programs.row_version` cũng tăng khi lưu danh sách nhóm. Đổi thứ tự hoặc vị trí bài không kiểm `row_version`.

### 2.8. Game một người (ENT-08)
```mermaid
erDiagram
    users ||--o{ game_rounds : "cascade"
    users ||--o{ game_word_seen : "cascade"
    users ||--o| game_hint_wallets : "cascade"
    users ||--o{ game_topic_stars : "cascade"
    users ||--o{ game_words_learned : "cascade"
    vocab_items |o..o{ game_word_seen : "no FK"
    vocab_items |o..o{ game_words_learned : "no FK"
    topics |o..o{ game_topic_stars : "no FK"
```
Các khóa ngoại tới `users` có trong SQL migration nhưng **không khai báo relation trong `schema.prisma`** (mục 3.5).

#### game_rounds
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | text PK | ván đấu dùng `<matchId>:<userId>` |
| user_id | text FK `users` (cascade) | |
| game | text | `memory`, `ghepchu`, `wordsearch`, `banchu`, `ghepchu-duel`, `memory-duel`, `wordsearch-duel` |
| word_ids | jsonb | mảng id từ theo thứ tự chia |
| seed | int | 0 với ván ghi thẳng khi đã xong |
| status | text, mặc định `started` | `started` → `completed` (một chiều; gửi lại trả kết quả cũ) |
| words_done | int, 0 | |
| moves, duration_ms | int? | |
| xp_earned | int, 0 | XP tính từ kết quả, trước trần ngày |
| xp_awarded | int, 0 | XP thực cộng |
| xp_bonus | int, 0 | thưởng ván đầu ngày |
| bonus_in_cap | bool, false | thưởng có tính vào trần không |
| bonus_day | text? | ngày Việt Nam đã dùng thưởng |
| reason | text? | |
| created_at, completed_at | timestamp | |
| state | jsonb? | trạng thái từng từ của Ghép chữ |

Chỉ mục (`user_id`, `completed_at`). Unique một phần (`user_id`, `bonus_day`) `WHERE bonus_day IS NOT NULL`. Trần ngày được giữ bằng khóa dòng `users ... FOR UPDATE`.

#### Các bảng phụ
| Bảng | PK | Cột khác |
|---|---|---|
| `game_word_seen` | (`user_id`,`word_id`) | `seen_at`; chỉ mục (`user_id`,`seen_at`) |
| `game_hint_wallets` | `user_id` | `balance` int mặc định 5, `CHECK balance >= 0`; `last_gift_at`; `last_gift_day` int? |
| `game_topic_stars` | (`user_id`,`topic_key`) | `stars` int; chỉ tăng |
| `game_words_learned` | (`user_id`,`word_id`) | không có |

**Tổng XP** không lưu sẵn: = tổng `level_progress.xp_awarded` + `course_progress.xp_awarded` + `game_rounds.xp_awarded` + `game_rounds.xp_bonus`.

### 2.9. Đấu online (ENT-08, ADR 0006)
```mermaid
erDiagram
    users ||--o| duel_profiles : "cascade"
    users ||--o{ duel_blocks : "blocker, blocked (cascade)"
    users ||--o{ duel_reports : "reporter, reported (cascade)"
    users |o..o{ duel_rooms : "player_a/b, no FK"
    users |o..o{ duel_matches : "player_a/b, no FK"
    duel_rooms |o..o{ duel_matches : "room_id, no FK"
    duel_matches |o..o{ duel_reports : "match_id, no FK"
```

| Bảng | Cột | Ràng buộc |
|---|---|---|
| `duel_rooms` | `id` PK, `code`, `status`, `player_a`?, `player_b`?, `state` jsonb, `created_at`, `updated_at` | unique một phần `code` `WHERE status NOT IN ('closed','expired')`; chỉ mục `player_a`, `player_b` |
| `duel_matches` | `match_id` PK, `game` ('ghepchu'), `room_id`, `player_a`, `player_b`, `winner_seat`? , `end_reason`, `words` jsonb, `started_at`, `ended_at` | chỉ mục `player_a`, `player_b` |
| `duel_profiles` | `user_id` PK, `nickname` | tạo tự động dạng `Mầm NNNN`, không unique |
| `duel_blocks` | (`blocker_id`,`blocked_id`), `created_at` | chỉ mục `blocked_id` |
| `duel_reports` | `id` PK, `reporter_id`, `reported_id`, `match_id`, `reason`?, `created_at` | `reason`: `nickname`, `cheating`, `other` (zod); chỉ mục `reporter_id`, `reported_id` |

- `duel_rooms.state` chứa toàn bộ phòng (người chơi, biệt danh, cài đặt, trận, `version`, hạn). Trạng thái: `waiting`, `ready`, `in_match`, `closed`, `expired` (DB không CHECK). Phòng chờ hết hạn sau 10 phút; dòng không bị xóa.
- Không dùng `row_version`: mỗi thay đổi khóa dòng phòng (`SELECT ... FOR UPDATE`).
- `end_reason`: `finished`, `left`, `disconnect_timeout`, `cancelled`. Mỗi trận ghi một lần (upsert không cập nhật).
- Không có bảng lưu từng thao tác. Vé kết nối socket (60 giây) chỉ nằm trong bộ nhớ API.

### 2.10. Nhật ký (ENT-09)
#### audit_logs
`id` PK; `actor_id` text? (liên kết logic tới `users`); `action`; `entity`; `entity_id`; `detail` jsonb?; `created_at` (có chỉ mục). Chỉ thêm; ứng dụng không sửa, không xóa.

| `action` | `detail` |
|---|---|
| `lesson.create`, `lesson.draft`, `lesson.save`, `lesson.submit`, `lesson.publish`, `lesson.rollback`, `lesson.archive`, `lesson.import`, `lesson.export` | không |
| `role.create`, `role.update`, `user.roles` | không |
| `program.create`, `program.update`, `program.delete`, `program.groups`, `level_scale.create`, `level_scale.update` | không |
| `program.order`, `program.placements` | nhóm hoặc danh sách vị trí |
| `vocab.create`, `vocab.update`, `vocab.submit`, `vocab.publish`, `vocab.hide`, `vocab.review` | `before`, `after` |
| `topic.save` | danh sách mã |
| `course.import`, `course.submit`, `course.publish`, `course.hide` | mã bài khi nhập, còn lại rỗng |
| `xp.config.update`, `game_xp.config.update`, `game.config.update` | `old`, `new` |

Một số hành động ghi log trong cùng giao dịch với thay đổi (từ vựng, bộ thẻ, cấu hình); hành động bài, vai trò, khóa ghi sau khi thay đổi xong.

## 3. Quy tắc toàn vẹn

### 3.1. Chỉ trao một lần, chỉ đi lên
1. Một dòng `level_progress` cho mỗi (người, bài, mức); XP trao khi chuyển sang `passed` lần đầu.
2. `highest_difficulty`, `level_progress.status = passed`, `progress.score`, `game_topic_stars.stars` không hạ.
3. `course_progress`: XP một lần mỗi (người, bài thẻ, chế độ).
4. `attempts` idempotent theo `client_attempt_id`; ván đấu idempotent theo `game_rounds.id`.
5. Thưởng ván đầu ngày: một lần mỗi người mỗi ngày Việt Nam.
6. Tối đa một phiên bản `published` mỗi bài (do ứng dụng giữ trong giao dịch; DB không có ràng buộc).
7. `content` bài qua zod và kiểm quy tắc nội dung trước khi lưu.

### 3.2. Khóa lạc quan
| Bảng | Bắt đầu | Ghi chú |
|---|---|---|
| `lesson_versions` | 0 | lưu, gửi duyệt, xuất bản; bản bị thay cũng +1 |
| `xp_config` | 0 | |
| `game_xp_config` | 1 (lần lưu đầu; API coi "chưa có dòng" là 0) | |
| `vocab_items` | 1 | |
| `topic_list` | 1 | một phiên bản cho cả danh sách chủ đề |
| `course_lessons` | 1 | |
| `programs` | 1 | gồm cả lưu nhóm |
| `level_scales` | 1 | lưu thang thay toàn bộ `levels` |

`roles`, `user_roles`, `game_config`, `course_decks`, `lessons`, `program_units` không có khóa lạc quan.

### 3.3. Hành vi xóa khi xóa `users`
| Bị xóa theo (cascade) | Còn lại (không khóa ngoại) |
|---|---|
| `password_credentials`, `refresh_tokens`, `user_roles`, `progress`, `attempts`, `level_progress`, `course_progress`, `game_rounds`, `game_word_seen`, `game_hint_wallets`, `game_topic_stars`, `game_words_learned`, `duel_profiles`, `duel_blocks`, `duel_reports` | `duel_rooms` (`player_a/b`, id và biệt danh trong `state`), `duel_matches` (`player_a/b`), `audit_logs.actor_id`, `author_id`, `reviewed_by`, `updated_by` |

API không có thao tác xóa tài khoản. Trang `/privacy` hứa xóa theo yêu cầu qua email (địa chỉ còn để trống); xóa dòng `users` thủ công **không** xóa phòng và lịch sử trận, cần dọn thêm.

### 3.4. Thời hạn lưu
Mã nguồn không có tác vụ dọn dữ liệu nào.

| Dữ liệu | Thời hạn |
|---|---|
| Tài khoản, tiến độ, lượt làm, XP, ván game | `[TBD]` (hiện giữ vô hạn) |
| `refresh_tokens` đã thu hồi hoặc hết hạn | `[TBD]` (không xóa) |
| `duel_rooms` đã đóng hoặc hết hạn, `duel_matches`, `duel_reports`, `duel_blocks` | `[TBD]` |
| `audit_logs` | `[TBD]` |
| Phiên bản bài cũ | giữ (không có thao tác xóa) |

### 3.5. Khác biệt giữa `schema.prisma` và SQL migration
- Các ràng buộc `CHECK` và hai chỉ mục unique một phần (`duel_rooms.code`, `game_rounds.bonus_day`) chỉ có trong SQL.
- Khóa ngoại tới `users` của `game_rounds`, `game_word_seen`, `game_hint_wallets`, `game_topic_stars`, `game_words_learned`, `duel_profiles`, `duel_blocks`, `duel_reports` chỉ có trong SQL. Khi chạy `prisma migrate dev` cần đọc kỹ SQL sinh ra để không xóa nhầm các khóa này.

## 4. Dữ liệu trên máy khách

### 4.1. Web (`apps/web/lib`)
Cookie (do BFF của Next đặt; đều `httpOnly`, `sameSite=lax`, `secure` ở production):

| Cookie | Path | Hạn | Nội dung |
|---|---|---|---|
| `ielts_at` | `/api` | theo access token (15 phút) | access token |
| `ielts_rt` | `/api` | 30 ngày | refresh token |
| `ielts_s` | `/` | 30 ngày | `1`, cho middleware biết đã đăng nhập |

localStorage:

| Khóa | Nội dung | Xóa khi đăng xuất |
|---|---|---|
| `ielts-guest-v1` | tiến độ, lượt làm (tối đa 100), mức và XP của khách | có |
| `ielts-sync-queue-v1` | kết quả chờ gửi của người đã đăng nhập | có |
| `ielts-sync-owner-v1` | id tài khoản sở hữu hàng đợi | có |
| `ielts-xp-total-v1` | tổng XP lưu đệm | có |
| `ielts-signed-in-hint-v1` | đánh dấu từng đăng nhập (không bí mật) | có |
| `ielts-xp-config-v1` | cấu hình XP lần tải cuối | không |
| `ielts-settings-v1` | cài đặt âm thanh, âm lượng, chuyển động (theo máy) | không |
| `ielts-vibration-v1` | bật/tắt rung | không |
| `ielts-duel-room` | mã phòng đấu gần nhất | không |
| `banChu.best` | kỷ lục Bắn chữ | không |

Khách trên web không thấy có nơi lưu tiến độ bộ thẻ.

### 4.2. Mobile (`apps/mobile/lib`)
`token-store.ts` dùng `expo-secure-store` (Keychain/Keystore):

| Khóa | Nội dung |
|---|---|
| `ielts-auth-tokens-v1` | access và refresh token |
| `ielts-auth-me-v1` | hồ sơ người dùng lưu đệm |

`storage.ts` dùng AsyncStorage:

| Khóa | Nội dung | Xóa khi đăng xuất |
|---|---|---|
| `ielts-guest-v1` | tiến độ khách (`local-store.ts`) | có |
| `ielts-sync-queue-v1` | hàng đợi kết quả (`sync-queue.ts`) | có |
| `ielts-sync-owner-v1` | chủ hàng đợi | có |
| `ielts-xp-last-v1` | XP lưu đệm kèm `userId` | có |
| `ielts-xp-config-v1` | cấu hình XP | không |
| `ielts.course.v1` | tiến độ bộ thẻ của khách (không có XP) | không |
| `ielts-duel-room-v1` | `userId` và phòng đấu đang ngồi | không |
| `banChu.best` | kỷ lục Bắn chữ | không |

### 4.3. Hàng đợi đồng bộ
Mỗi việc gồm `clientAttemptId`, `attempt`, `progress` (null khi làm lại câu sai). Gửi lần lượt, cũ trước; lỗi mạng, 5xx, 401, 408, 429 thì giữ lại thử sau; lỗi 4xx khác thì bỏ. Hàng đợi của tài khoản khác bị xóa khi người mới đăng nhập.

## 5. Cấu trúc nội dung bài (jsonb)
Xem `docs/content-schema.md`. Tóm tắt:
- Trường bắt buộc: `id`, `slug`, `title`, `level`, `order`, `version`, `sections`, `exercises`. `tracks` mặc định `["grammar","cefr"]`.
- `sections`: `text`, `table`, `example`, `tip`.
- `exercises[]`: mỗi phần tử là một cấp gồm `type`, `title`, `instruction`, `items`, `difficulty`. Bảy loại: `choice`, `fill`, `fix`, `order`, `tap`, `translate`, `open`.
- Nội dung gốc nằm trong `content/lessons/`; bài đang chạy soạn ở `/admin`.

## 6. Di chuyển dữ liệu và sao lưu
- Migration: `pnpm --filter @ielts/api db:migrate`; `apps/api/docker-start.sh` chạy khi container khởi động.
- Đồng bộ nội dung khi khởi động (trừ khi `CONTENT_SYNC=off`): `content seed` thêm bài có id mới, `content update` xuất bản file có `version` cao hơn và bỏ qua bài đã sửa ở `/admin`.
- Đồng bộ từ vựng (trừ khi `VOCAB_SYNC=off`): chỉ thêm từ chưa có.
- Sao lưu nội dung bài: `content:export <thư mục>`. Sao lưu toàn DB, thời gian khôi phục và thời hạn giữ bản sao lưu: `[TBD]` (phụ thuộc nhà cung cấp, ngoài mã nguồn).
