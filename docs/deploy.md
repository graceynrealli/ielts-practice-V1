# Hướng dẫn deploy từng bước (web trên Vercel, API trên Fly.io)

Tài liệu này dành cho người không rành DevOps. Làm lần lượt từ trên xuống. Phần nào là việc của bạn (tạo tài khoản, nhập secret) được đánh dấu **[Việc của bạn]**. Claude không tự đặt secret hay deploy production thay bạn.

Tóm tắt kiến trúc: web Next.js chạy trên **Vercel**; API NestJS chạy trong container trên **Fly.io** (Singapore, một máy luôn bật); dữ liệu nằm trong **PostgreSQL** trên **Neon** (miễn phí). Mỗi PR có link xem thử (preview) cho web; production chỉ lên khi PR được merge vào `main` (web: Vercel tự deploy theo Git; API: GitHub Actions, xem `.github/workflows/deploy-api.yml`).

## Thứ tự làm và vì sao

Web cần địa chỉ API, còn API cần địa chỉ web, nên làm theo vòng này:

1. Tạo project Vercel để có địa chỉ web (Phần 1).
2. Tạo database Neon và API trên Fly.io, điền địa chỉ web vào API (Phần 2). Đang chạy trên Render thì làm thêm mục 2.7.
3. Quay lại Vercel điền địa chỉ API (Phần 3).
4. Thêm secret vào GitHub để Actions tự deploy (Phần 4).
5. Thêm địa chỉ web vào Google (Phần 5, chi tiết ở [setup-google-oauth.md](setup-google-oauth.md)).
6. Merge PR, kiểm tra (Phần 6, 7).

Dùng chung các tên sau (đổi nếu bạn đặt tên khác):
- Project Vercel: `ielts-practice` (địa chỉ web dạng `https://ielts-practice-xxxx.vercel.app`).
- App API: `ielts-practice-v1` (địa chỉ `https://ielts-practice-v1.fly.dev`). Ở mọi chỗ bên dưới, hãy thay bằng địa chỉ API thật của bạn.
- Với Fly.io, tên app là duy nhất toàn cầu; nếu bị trùng, đổi dòng `app = "..."` trong `apps/api/fly.toml` và dùng tên mới ở mọi chỗ bên dưới.

---

## Phần 1. Web trên Vercel

### 1.1 Tạo tài khoản và project **[Việc của bạn]**
1. Vào https://vercel.com, bấm **Sign Up**, chọn **Continue with GitHub** (gói Hobby miễn phí đủ cho giai đoạn này).
2. Bấm **Add New...** -> **Project**, chọn repo `graceynrealli/ielts-practice-V1` -> **Import**. (Nếu không thấy repo: bấm **Adjust GitHub App Permissions** và cho Vercel truy cập repo này.)
3. Ở màn cấu hình:
   - **Root Directory**: bấm vào ô đang hiện `./` (hoặc nút **Edit** nếu giao diện có), chọn thư mục `apps/web` rồi xác nhận. Khi đó **Application Preset** tự chuyển thành **Next.js**; nếu vẫn là `Other`, chọn Next.js bằng tay.
   - **Framework Preset**: Next.js (tự nhận).
   - Mở **Build and Output Settings**, giữ mặc định. Trong Settings -> General của project, bảo đảm bật **Include source files outside of the Root Directory in the Build Step**, vì web dùng chung code `packages/shared` ở ngoài `apps/web`.
   - Chưa cần điền biến môi trường lúc này.
4. Bấm **Deploy**. Lần đầu có thể lỗi hoặc không gọi được API vì chưa có biến; không sao. Điều quan trọng là bạn có địa chỉ `https://....vercel.app` (xem ở **Domains**). Ghi lại, gọi là `WEB_URL`.

### 1.2 Chọn cách deploy web **[Việc của bạn]**
Có hai cách, chỉ dùng **một** (dùng cả hai thì mỗi lần đẩy code sẽ deploy hai lần):

- **Cách A (đơn giản, nên dùng): để Vercel tự deploy theo Git.** Project đã nối với repo nên không cần làm gì thêm: mỗi PR có bản preview (Vercel gửi link vào bình luận của PR, bot `vercel[bot]`), merge vào `main` thì lên production. **Bỏ qua mục 1.3** và không thêm secret `VERCEL_*` ở Phần 4. Workflow `deploy-web.yml` thấy thiếu `VERCEL_TOKEN` nên tự bỏ qua. Kiểm tra: Settings -> **Git** -> **Production Branch** phải là `main`.
- **Cách B: để GitHub Actions deploy.** Project -> **Settings** -> **Git** -> **Disconnect**, rồi làm mục 1.3 và thêm 3 secret `VERCEL_*` ở Phần 4.

### 1.3 Lấy 3 giá trị cho GitHub Actions (chỉ khi dùng cách B) **[Việc của bạn]**
| Tên secret | Lấy ở đâu |
| --- | --- |
| `VERCEL_TOKEN` | https://vercel.com/account/tokens -> **Create Token** (đặt tên `github-actions`, chọn đúng team/tài khoản, đặt hạn dùng). Sao chép ngay, chỉ hiện một lần. |
| `VERCEL_PROJECT_ID` | Project -> **Settings** -> **General** -> **Project ID**. |
| `VERCEL_ORG_ID` | Với tài khoản cá nhân: **Settings** của tài khoản (avatar -> Settings) -> **General** -> **Vercel ID**. Với team: Team **Settings** -> **General** -> **Team ID**. |

Cách khác, chắc ăn hơn nếu không tìm thấy ID: trên máy bạn chạy `npx vercel link` trong thư mục repo, chọn đúng project; mở file `.vercel/project.json` sẽ thấy `orgId` và `projectId`. Đừng commit thư mục `.vercel` (đã nằm trong `.gitignore`).

Chưa đưa vào GitHub vội; làm ở Phần 4 cùng các secret khác.

---

## Phần 2. API trên Fly.io, database trên Neon

Thông tin giá lấy từ https://fly.io/docs/about/free-plan và https://fly.io/docs/about/pricing (đọc ngày 2026-12-31); hãy xem lại trước khi dùng.

Cần biết trước khi làm:
- Gói **Free** của Fly cho **5 USD sử dụng mỗi tháng** khi đã gắn thẻ. Không gắn thẻ thì chỉ có 1 USD trong 7 ngày và máy bị tắt sau 5 phút.
- Một máy `shared-cpu-1x` 512MB chạy liên tục ở Singapore ước tính khoảng **4 đến 5 USD/tháng**, rất sát mức miễn phí. **Vượt 5 USD thì Fly chuyển sang gói Developer và tính tiền cả tháng**, không chỉ phần vượt (khoảng 5 đến 6 USD). Xem trang **Billing** thỉnh thoảng.
- Chỉ chạy **một máy**. Đừng `fly scale count 2`: tốn gấp đôi và hai người đấu có thể vào hai máy khác nhau.
- Đừng tạo Fly Managed Postgres (`fly mpg`): riêng nó 4 USD/tháng. Dùng Neon.

### 2.1 Database trên Neon **[Việc của bạn]**
Đang chạy trên Render thì **dùng lại chuỗi Neon hiện có**, bỏ qua mục này.
1. Vào https://neon.com, đăng ký, tạo project `ielts`, chọn region **Singapore**.
2. Nút **Connect**: **tắt** **Connection pooling** để lấy chuỗi trực tiếp (host **không** có chữ `-pooler`), dạng `postgresql://...neon.tech/...?sslmode=require`. Chuỗi này là bí mật, không gửi vào chat hay commit.

### 2.2 Cài flyctl, đăng ký, gắn thẻ **[Việc của bạn]**
- macOS: `brew install flyctl`. Linux/WSL: `curl -L https://fly.io/install.sh | sh`. Windows (PowerShell): `iwr https://fly.io/install.ps1 -useb | iex`.
- `fly auth signup` (hoặc `fly auth login`), rồi gắn thẻ ở trang **Billing**. Gắn thẻ vẫn giữ gói Free.

Mọi lệnh `fly` dưới đây chạy ở thư mục gốc của repo.

### 2.3 Tạo app **[Việc của bạn]**
```bash
fly apps create ielts-practice-v1
```
Tạo trong tổ chức cá nhân (personal), vì chỉ tổ chức này có gói Free. Nếu tên đã tồn tại, chọn tên khác, sửa `app = "..."` trong `apps/api/fly.toml` và dùng tên đó ở mọi chỗ bên dưới.

### 2.4 Đặt biến cho API **[Việc của bạn]**
Đang chạy trên Render: mở service -> **Environment** và **sao chép đúng các giá trị đang có** (kể cả `JWT_SECRET`). Cài mới: tạo `JWT_SECRET` bằng `openssl rand -base64 48`.

```bash
fly secrets set --stage -a ielts-practice-v1 \
  DATABASE_URL="<chuỗi Neon trực tiếp>" \
  JWT_SECRET="<ít nhất 32 ký tự>" \
  GOOGLE_CLIENT_ID="<web-client-id>,<android-client-id>,<ios-client-id>" \
  WEB_ORIGIN="https://<WEB_URL, không có dấu / ở cuối>"
```
Cũng có thể nhập ở dashboard Fly -> app -> **Secrets**.

| Biến | Ý nghĩa | Ghi chú |
| --- | --- | --- |
| `DATABASE_URL` | Chuỗi kết nối Neon | Dùng chuỗi trực tiếp, không qua pooler, để migrate chạy được. |
| `JWT_SECRET` | Khóa ký token đăng nhập | Bí mật, >= 32 ký tự. Đổi khóa sẽ đăng xuất mọi người. |
| `GOOGLE_CLIENT_ID` | Client id Google, cách nhau dấu phẩy | Xem [setup-google-oauth.md](setup-google-oauth.md). |
| `WEB_ORIGIN` | Địa chỉ web được phép gọi API (CORS) | Địa chỉ production. |
| `ADMIN_EMAILS` | Email Google tự thành Quản trị khi đăng nhập | Tùy chọn. Để vào `/admin` soạn bài (FEAT-013). |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | Tên đăng nhập và **mã băm** mật khẩu Quản trị (FEAT-016) | Tùy chọn, đặt cả hai hoặc không. Tạo mã băm: `pnpm --filter @ielts/api build && pnpm --filter @ielts/api admin:hash`. |
| `DUEL_ENABLED`, `DUEL_MEMORY_ENABLED`, `DUEL_WORDSEARCH_ENABLED` | Công tắc game đấu | Tùy chọn, xem Phần 8. |

`NODE_ENV=production` và `PORT=3001` đã có trong `apps/api/fly.toml`. **Không đặt `AUTH_MOCK`** (API từ chối khởi động, đó là chủ ý).

### 2.5 Lấy token cho GitHub Actions **[Việc của bạn]**
```bash
fly tokens create deploy -a ielts-practice-v1
```
Sao chép toàn bộ kết quả (bắt đầu bằng `FlyV1 ...`, gồm cả chữ `FlyV1`) làm secret `FLY_API_TOKEN` (Phần 4).

### 2.6 Các file cấu hình
- `apps/api/Dockerfile`: đóng gói API, kèm `content/lessons` và `content/vocab`.
- `apps/api/fly.toml`: region Singapore, một máy luôn bật, kiểm tra `/health`. `release_command` chạy migration **trước khi** bản mới nhận traffic; `docker-start.sh` đồng bộ bài và từ vựng rồi khởi động API.
- `.github/workflows/deploy-api.yml`: test rồi deploy khi merge vào `main`.

### 2.7 Chuyển từ Render sang Fly **[Việc của bạn]**
Làm theo thứ tự, Render vẫn chạy cho đến bước cuối:
1. Làm mục 2.2 đến 2.5 và thêm `FLY_API_TOKEN`.
2. Merge PR chuyển sang Fly. Nếu đã merge trước khi có token: tab **Actions** -> `Deploy API (Fly.io)` -> **Re-run all jobs**.
3. `curl https://ielts-practice-v1.fly.dev/health` và `/roadmap?track=grammar` trả dữ liệu.
4. Vercel: đổi `API_URL` và `NEXT_PUBLIC_API_URL` (Phần 3) rồi deploy lại web. Thử đăng nhập, lưu tiến độ, đấu một trận.
5. EAS: đổi `EXPO_PUBLIC_API_URL` của môi trường production, build và phát hành app mới. **Bản app đã cài vẫn gọi địa chỉ Render**, nên đừng tắt Render khi người dùng chưa cập nhật.
6. Khi đã ổn: Render -> service -> **Settings** -> **Suspend**; tắt cron-job.org đang ping Render; xóa workflow `keepalive.yml` và `render.yaml` bằng một PR riêng.

Trong lúc hai API cùng chạy, chúng dùng chung database, nhưng người dùng app cũ (Render) và người dùng web (Fly) **không đấu được với nhau**. Mỗi lần một bên khởi động lại, người đang đấu ở bên kia cũng bị ngắt và phải kết nối lại, nên rút ngắn giai đoạn chạy song song.

Quay lại Render: đổi các địa chỉ ở bước 4 về `onrender.com` rồi deploy lại web.

---

## Phần 3. Điền địa chỉ API vào Vercel **[Việc của bạn]**

Vercel -> project -> **Settings** -> **Environment Variables**. Thêm từng biến, tích **Production** và **Preview**:

| Biến | Giá trị | Ghi chú |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://ielts-practice-v1.fly.dev` | Công khai, được nhúng vào web lúc build. Đổi giá trị thì phải deploy lại. |
| `API_URL` | `https://ielts-practice-v1.fly.dev` | Địa chỉ API mà server của web gọi (đăng nhập, tiến độ). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID **Web** của Google | Công khai. Phải nằm trong `GOOGLE_CLIENT_ID` của API. |

Không thêm các biến sau trên Vercel:
- `AUTH_MOCK` / `NEXT_PUBLIC_AUTH_MOCK`: chỉ dùng khi chạy local. Không đặt ở production.
- `WEB_ORIGIN`: web tự dùng địa chỉ của chính nó để chống giả mạo yêu cầu (CSRF). Nếu đặt, bản preview (có địa chỉ khác) sẽ bị 403 khi đăng nhập hoặc lưu tiến độ.

---

## Phần 4. Secret cho GitHub Actions **[Việc của bạn]**

GitHub -> repo -> **Settings** -> **Secrets and variables** -> **Actions** -> **New repository secret**. `FLY_API_TOKEN` luôn cần; `VERCEL_*` chỉ cần khi dùng cách B ở mục 1.2. Các secret:

| Tên | Giá trị |
| --- | --- |
| `VERCEL_TOKEN` | Mục 1.3 (cách B) |
| `VERCEL_ORG_ID` | Mục 1.3 (cách B) |
| `VERCEL_PROJECT_ID` | Mục 1.3 (cách B) |
| `FLY_API_TOKEN` | Mục 2.5 |

Tùy chọn nhưng nên làm: **Settings** -> **Environments** -> **production** -> bật **Required reviewers** và chọn chính bạn, để API production chỉ deploy sau khi bạn bấm duyệt.

Workflow tự bỏ qua bước deploy khi thiếu token, nên chưa điền cũng không làm CI đỏ.

Từ đây:
- **Mỗi PR** có bản preview web. Cách A: link nằm trong bình luận của `vercel[bot]` trên PR. Cách B: link nằm trong log của job **Deploy web (Vercel)** (bước "Preview (PR)", dòng cuối là địa chỉ `https://...vercel.app`). Preview web dùng API production.
- **Merge vào `main`** thì web production được deploy (bởi Vercel với cách A, hoặc bởi GitHub Actions với cách B). API production deploy bằng Actions khi thay đổi đụng tới API, nội dung bài/từ vựng hoặc thư viện. API chưa có bản preview riêng.

---

## Phần 5. Google đăng nhập **[Việc của bạn]**

Làm theo [setup-google-oauth.md](setup-google-oauth.md), riêng với production nhớ:
- Thêm `https://<WEB_URL>` vào **Authorized JavaScript origins** của client Web.
- Bản preview có địa chỉ ngẫu nhiên nên nút Google không dùng được trên preview (Google không cho ký tự đại diện). Muốn thử đăng nhập thì thử trên production, hoặc thêm đúng địa chỉ preview đó vào danh sách.
- Khi app còn ở trạng thái **Testing**, chỉ email trong **Test users** đăng nhập được.

---

## Phần 6. Deploy lần đầu và kiểm tra

1. Bảo đảm đã xong Phần 1 đến 5.
2. API:
   Merge vào `main`, Actions chạy `Deploy API (Fly.io)`: test, chạy migration (release command), rồi lên bản mới. Theo dõi ở tab **Actions**; nếu đã bật Required reviewers thì bấm **Review deployments** -> **Approve**.
3. Web production deploy ngay khi push lên `main` (job `Deploy web (Vercel)`). Nếu web deploy trước khi API sẵn sàng, chờ API xong rồi vào Actions -> chạy lại (**Re-run all jobs**) job web để web lấy đúng biến.
4. Kiểm tra API:
   ```bash
   curl https://ielts-practice-v1.fly.dev/health                   # {"status":"ok"}
   curl "https://ielts-practice-v1.fly.dev/roadmap?track=grammar"  # JSON danh sách bài
   fly status -a ielts-practice-v1                                 # một máy, trạng thái started
   fly logs -a ielts-practice-v1                                   # không có lỗi đỏ
   ```
   Thay địa chỉ bằng địa chỉ API thật của bạn. Lần gọi đầu có thể chậm thêm một chút vì Neon tự ngủ khi rảnh.
5. Kiểm tra web (mở `WEB_URL` trong trình duyệt):
   - Màn Lộ trình hiện danh sách bài (nghĩa là web gọi được API).
   - Mở một bài, làm vài câu, xem màn kết quả.
   - Bấm **Đăng nhập với Google** bằng email trong Test users: đăng nhập được, vào trang "Của tôi" thấy tiến độ.
   - Tải lại trang vẫn còn đăng nhập; bấm đăng xuất hoạt động.
6. Xác nhận database có bảng. Neon: mở project -> **SQL Editor** -> chạy `select table_name from information_schema.tables where table_schema = 'public';`. Phải thấy các bảng `users`, `progress`, `attempts`, `refresh_tokens` và `_prisma_migrations`.

## Phần 7. Lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Job `Deploy API` hiện "Bỏ qua: chưa có fly.toml hoặc FLY_API_TOKEN" | Chưa thêm secret `FLY_API_TOKEN` | Làm mục 2.5 và Phần 4, rồi **Re-run** job. |
| Job Vercel hiện "Bỏ qua... chưa cấu hình VERCEL_TOKEN" | Thiếu secret Vercel | Bình thường nếu bạn dùng cách A (Vercel tự deploy theo Git). Chỉ cần làm mục 1.3 và Phần 4 khi dùng cách B. |
| Vercel build lỗi `Cannot find module '@ielts/shared'` hoặc không thấy `packages/shared` | Chưa bật "Include source files outside of the Root Directory" | Settings -> General, bật tùy chọn đó rồi deploy lại. |
| Vercel build lỗi "No Next.js version detected" | Root Directory chưa là `apps/web` | Settings -> General -> Root Directory = `apps/web`. |
| Web hiện lỗi hoặc trống ở màn Lộ trình | `NEXT_PUBLIC_API_URL`/`API_URL` sai hoặc thiếu; hoặc đã đổi biến mà chưa deploy lại | Sửa biến ở Vercel, rồi deploy lại (re-run job web; biến `NEXT_PUBLIC_*` chỉ có hiệu lực sau lần build mới). |
| API log: `Missing required environment variable JWT_SECRET` hoặc `GOOGLE_CLIENT_ID` | Chưa đặt secret trên Fly | `fly secrets set ...` (mục 2.4), rồi `fly secrets deploy -a ielts-practice-v1` hoặc deploy lại. |
| API log: `JWT_SECRET must be at least 32 characters` | Khóa quá ngắn | Tạo lại bằng `openssl rand -base64 48`. |
| API log: `AUTH_MOCK=true is only allowed...` | Lỡ đặt `AUTH_MOCK` trên Fly | `fly secrets unset AUTH_MOCK -a ielts-practice-v1`. |
| Release command thất bại / `Can't reach database server` / `P1001` | `DATABASE_URL` sai | Đặt lại chuỗi Neon trực tiếp, có `?sslmode=require` (mục 2.4). |
| Migration treo hoặc báo lỗi `advisory lock` | Đang kết nối qua pooler | Dùng chuỗi trực tiếp, không có `-pooler` (mục 2.1). |
| `Error 400: origin_mismatch` khi bấm Google | Địa chỉ web chưa nằm trong Authorized JavaScript origins | Mục Phần 5; đúng cả `https`, không có `/` cuối. |
| Đăng nhập báo 401 "Invalid Google token" | `GOOGLE_CLIENT_ID` của API khác client id dùng ở web | Hai bên phải cùng client id Web (API có thể chứa thêm Android/iOS). |
| "Access blocked: app has not completed verification" | Email chưa ở danh sách Test users | Thêm email trong Google Cloud Console. |
| Đăng nhập/lưu tiến độ trả 403 trên preview | Có đặt `WEB_ORIGIN` trên Vercel | Xóa biến `WEB_ORIGIN` trong Vercel. |
| Gọi API từ trình duyệt bị chặn CORS | `WEB_ORIGIN` trên Fly không khớp địa chỉ web | Đặt lại đúng địa chỉ production, không có `/` cuối. |
| Request đầu tiên chậm | Database Neon đang ngủ | Bình thường vài giây. |
| Deploy API xong nhưng `/health` không phản hồi | App lỗi lúc khởi động hoặc hết RAM | `fly logs -a ielts-practice-v1` xem lỗi đầu tiên; lỗi biến môi trường hay `Out of memory` nằm ở đây. |

## Quay lại bản trước (rollback)

- **Web**: Vercel -> **Deployments** -> chọn bản tốt trước đó -> **...** -> **Promote to Production** (hoặc **Instant Rollback**).
- **API trên Fly**: `fly releases --image -a ielts-practice-v1` xem danh sách bản; lấy image của bản tốt rồi `fly deploy --image <image> --ha=false --config apps/api/fly.toml`. Rollback production cần bạn duyệt.
- **Database**: migration chỉ nên theo kiểu thêm (expand/contract), nên quay lại API bản cũ vẫn chạy được với schema mới. Đừng xóa cột/bảng trong cùng bản với code đang dùng chúng.

## Chạy migration bằng tay (khi cần)

Bình thường migration tự chạy mỗi lần deploy API. Nếu cần chạy tay từ máy bạn, ở thư mục gốc repo:
```bash
DATABASE_URL="<chuỗi Neon trực tiếp>" pnpm --filter @ielts/api db:migrate
```

## Bảo mật nhắc lại
- Không dán secret vào chat, issue, PR hay file trong repo. Nếu lỡ lộ: tạo lại token/khóa (Vercel token, `fly tokens`, `JWT_SECRET`, mật khẩu DB) và cập nhật các nơi dùng.
- Chỉ `.env.example` được commit; `.env` nằm trong `.gitignore`.

## Phần 7. Cập nhật bài học đã có trong database **[Việc của bạn]**

### Tự động khi deploy (không cần làm tay)

Từ khi `apps/api/docker-start.sh` có bước đồng bộ bài, mỗi lần deploy, API tự chạy hai bước sau trước khi khởi động:
1. `content seed`: thêm bài có id mới (bài đã có thì bỏ qua).
2. `content update`: publish file có `version` cao hơn bản trong DB. Bài đã sửa tay trong /admin được bỏ qua; không bao giờ dùng `--force`.

Nếu một bước lỗi, log ghi `content ... failed (ignored)` và API vẫn khởi động bình thường. Muốn tắt: `fly secrets set CONTENT_SYNC=off -a ielts-practice-v1`. Muốn đè bài đã sửa tay vẫn phải chạy tay với `--force` như dưới đây.

Chỉ chạy tay khi cần `--force`.

Khi file trong `content/lessons` có `version` mới hơn bản đang chạy, lệnh `content update` publish nội dung file thành phiên bản mới. Bài bạn đã sửa tay trong /admin được bỏ qua (thêm `--force` để đè).

Chạy trên máy bạn (cần Node 20 và pnpm), từ thư mục `apps/api` sau khi `git pull` bản main mới, với chuỗi kết nối Neon của bạn. Không gửi chuỗi này cho ai và không commit nó.

```
pnpm install
pnpm --filter @ielts/api build
cd apps/api
DATABASE_URL="<chuỗi kết nối Neon>" node dist/cli/content.js update --dry-run   # xem trước
DATABASE_URL="<chuỗi kết nối Neon>" node dist/cli/content.js update             # chạy thật
```

API tự nạp lại bài đã publish sau khoảng 30 giây, không cần deploy lại.

## Phần 8. Đấu Ghép chữ online (FEAT-024) **[Việc của bạn]**

Tính năng **mở sẵn**, không cần thêm biến nào. Chỉ đặt biến khi muốn tắt.

### Biến môi trường

| Nơi | Biến | Giá trị | Ghi chú |
| --- | --- | --- | --- |
| Fly (API) | `DUEL_ENABLED` | `false` để tắt | Không đặt là mở. Đặt `false` để tắt ngay; chơi một mình không bị ảnh hưởng. Là công tắc tổng cho mọi game đấu. |
| Fly (API) | `DUEL_MEMORY_ENABLED` | `false` để tắt Lật thẻ đấu | Không đặt là mở (FEAT-029). Cần cả `DUEL_ENABLED`. Trận đang chạy chơi nốt khi tắt. |
| Fly (API) | `DUEL_WORDSEARCH_ENABLED` | `false` để tắt Tìm từ đấu | Không đặt là mở (FEAT-030). Như trên. |
| Fly (API) | `WEB_ORIGIN` | Địa chỉ web production | Đã có sẵn. Kết nối thời gian thực từ trang web khác địa chỉ này bị từ chối, nên **bản preview của Vercel không đấu được**. |
| Vercel (web) | `NEXT_PUBLIC_REALTIME_URL` | Để trống | Chỉ điền khi máy chủ thời gian thực khác `NEXT_PUBLIC_API_URL`. |
| EAS (app) | `EXPO_PUBLIC_WEB_URL` | Địa chỉ web production | Để tạo link mời. Để trống thì lời mời chỉ có mã phòng. |

Migration `0011_duel` và `0012_duel_game` tự chạy khi API khởi động.

Trước khi rollback API về bản chỉ có Ghép chữ: đặt `DUEL_MEMORY_ENABLED=false`, `DUEL_WORDSEARCH_ENABLED=false` rồi chờ phòng của hai game đó hết hạn (10 phút), vì bản cũ coi mọi phòng là Ghép chữ. Cột `duel_matches.game` để nguyên, bản cũ không đọc nó.

### Lưu ý khi chạy
- Chỉ chạy **một instance** API: vé kết nối, giới hạn tần suất và danh sách kết nối đang nằm trong bộ nhớ.
- Khi deploy, Fly bật máy mới rồi mới tắt máy cũ (blue-green). Người đang đấu được chuyển sang bản mới trong vài giây và chơi tiếp; ai không vào lại được trong 30 giây thì trận bị hủy, không ai thua. Chưa thử trên Fly thật, nên vẫn tránh deploy giờ đông.

### Xem báo cáo
Neon -> **SQL Editor**:
```sql
select created_at, reporter_id, reported_id, match_id, reason from duel_reports order by created_at desc;
```

### Khi người dùng yêu cầu xóa tài khoản
Biệt danh, chặn và báo cáo tự xóa cùng tài khoản. **Phòng và lịch sử trận thì không**, hãy xóa trước khi xóa tài khoản (thay `<USER_ID>` bằng `id` trong bảng `users`):
```sql
delete from duel_rooms where player_a = '<USER_ID>' or player_b = '<USER_ID>';
delete from duel_matches where player_a = '<USER_ID>' or player_b = '<USER_ID>';
```
Phòng mà người đó đã rời vẫn có thể còn dữ liệu của họ trong cột `state`; tìm bằng `select id from duel_rooms where state::text like '%<USER_ID>%';` rồi xóa các dòng đó.
