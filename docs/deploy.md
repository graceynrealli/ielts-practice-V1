# Hướng dẫn deploy từng bước (web trên Vercel, API trên Fly.io)

Tài liệu này dành cho người không rành DevOps. Làm lần lượt từ trên xuống. Phần nào là việc của bạn (tạo tài khoản, nhập secret) được đánh dấu **[Việc của bạn]**. Claude không tự đặt secret hay deploy production thay bạn.

Tóm tắt kiến trúc: web Next.js chạy trên **Vercel**; API NestJS chạy trong container trên **Fly.io**; dữ liệu nằm trong **PostgreSQL**. Mỗi PR có link xem thử (preview) cho web; production chỉ lên khi PR được merge vào `main` (GitHub Actions, xem `.github/workflows/deploy-web.yml` và `deploy-api.yml`).

## Thứ tự làm và vì sao

Web cần địa chỉ API, còn API cần địa chỉ web, nên làm theo vòng này:

1. Tạo project Vercel để có địa chỉ web (Phần 1).
2. Tạo API + database trên Fly.io, điền địa chỉ web vào API (Phần 2).
3. Quay lại Vercel điền địa chỉ API (Phần 3).
4. Thêm secret vào GitHub để Actions tự deploy (Phần 4).
5. Thêm địa chỉ web vào Google (Phần 5, chi tiết ở [setup-google-oauth.md](setup-google-oauth.md)).
6. Merge PR, kiểm tra (Phần 6, 7).

Dùng chung các tên sau (đổi nếu bạn đặt tên khác):
- Project Vercel: `ielts-practice` (địa chỉ web dạng `https://ielts-practice-xxxx.vercel.app`).
- App Fly.io: `ielts-api` (địa chỉ API `https://ielts-api.fly.dev`). Tên app Fly là duy nhất toàn cầu; nếu bị trùng, đổi dòng `app = "..."` trong `apps/api/fly.toml` và dùng tên mới ở mọi chỗ bên dưới.

---

## Phần 1. Web trên Vercel

### 1.1 Tạo tài khoản và project **[Việc của bạn]**
1. Vào https://vercel.com, bấm **Sign Up**, chọn **Continue with GitHub** (gói Hobby miễn phí đủ cho giai đoạn này).
2. Bấm **Add New...** -> **Project**, chọn repo `graceynrealli/ielts-practice-V1` -> **Import**. (Nếu không thấy repo: bấm **Adjust GitHub App Permissions** và cho Vercel truy cập repo này.)
3. Ở màn cấu hình:
   - **Root Directory**: bấm **Edit**, chọn `apps/web`.
   - **Framework Preset**: Next.js (tự nhận).
   - Mở **Build and Output Settings**, giữ mặc định. Trong **Root Directory** (hoặc Settings -> General sau này) bảo đảm bật **Include source files outside of the Root Directory in the Build Step**, vì web dùng chung code `packages/shared` ở ngoài `apps/web`.
   - Chưa cần điền biến môi trường lúc này.
4. Bấm **Deploy**. Lần đầu có thể lỗi hoặc không gọi được API vì chưa có biến; không sao. Điều quan trọng là bạn có địa chỉ `https://....vercel.app` (xem ở **Domains**). Ghi lại, gọi là `WEB_URL`.

### 1.2 Tắt deploy tự động của Vercel (tránh deploy trùng) **[Việc của bạn]**
Repo đã có GitHub Actions deploy web. Nếu để Vercel tự deploy theo Git nữa thì mỗi lần đẩy code sẽ deploy hai lần.
- Project -> **Settings** -> **Git** -> **Disconnect** (project và biến môi trường vẫn giữ nguyên; từ giờ chỉ Actions deploy).

### 1.3 Lấy 3 giá trị cho GitHub Actions **[Việc của bạn]**
| Tên secret | Lấy ở đâu |
| --- | --- |
| `VERCEL_TOKEN` | https://vercel.com/account/tokens -> **Create Token** (đặt tên `github-actions`, chọn đúng team/tài khoản, đặt hạn dùng). Sao chép ngay, chỉ hiện một lần. |
| `VERCEL_PROJECT_ID` | Project -> **Settings** -> **General** -> **Project ID**. |
| `VERCEL_ORG_ID` | Với tài khoản cá nhân: **Settings** của tài khoản (avatar -> Settings) -> **General** -> **Vercel ID**. Với team: Team **Settings** -> **General** -> **Team ID**. |

Cách khác, chắc ăn hơn nếu không tìm thấy ID: trên máy bạn chạy `npx vercel link` trong thư mục repo, chọn đúng project; mở file `.vercel/project.json` sẽ thấy `orgId` và `projectId`. Đừng commit thư mục `.vercel` (đã nằm trong `.gitignore`).

Chưa đưa vào GitHub vội; làm ở Phần 4 cùng các secret khác.

---

## Phần 2. API và database trên Fly.io

### 2.1 Cài flyctl và đăng nhập **[Việc của bạn]**
- macOS: `brew install flyctl`. Linux/WSL: `curl -L https://fly.io/install.sh | sh`. Windows (PowerShell): `iwr https://fly.io/install.ps1 -useb | iex`.
- `fly auth signup` (hoặc `fly auth login` nếu đã có tài khoản). Fly yêu cầu thẻ thanh toán dù dùng ít.
- Chi phí tham khảo (kiểm tra lại ở https://fly.io/pricing): API 1 máy `shared-cpu-1x` 512MB vài đô một tháng, tự tắt khi không có truy cập; Postgres gói **Developer** khoảng 4 USD/tháng.

Mọi lệnh `fly` dưới đây chạy ở thư mục gốc của repo.

### 2.2 Tạo app **[Việc của bạn]**
```bash
fly apps create ielts-api
```
Nếu báo tên đã tồn tại, chọn tên khác, sửa `app = "..."` trong `apps/api/fly.toml` rồi dùng tên đó thay `ielts-api` ở mọi lệnh sau.

### 2.3 Tạo PostgreSQL **[Việc của bạn]**
Cách đề xuất (một nhà cung cấp, ít cấu hình): **Fly Managed Postgres**.
```bash
fly mpg create
```
Lệnh hỏi tên cluster (vd `ielts-db`), region (chọn `sin` Singapore nếu có, nếu không chọn nơi gần nhất và đổi `primary_region` trong `fly.toml` cho cùng khu vực), và gói. Chọn **Developer** cho giai đoạn đầu. Ghi lại **cluster ID** hiện ra (hoặc xem bằng `fly mpg list`).

Gắn database vào app, Fly sẽ tự tạo secret `DATABASE_URL`:
```bash
fly mpg attach <CLUSTER_ID> -a ielts-api
fly secrets list -a ielts-api        # phải thấy DATABASE_URL
```
Nếu `attach` báo lỗi vì app chưa có bản deploy nào, hoặc `DATABASE_URL` không xuất hiện: vào dashboard Fly -> cluster -> **Connect**, sao chép connection string rồi chạy:
```bash
fly secrets set --stage DATABASE_URL="postgres://..." -a ielts-api
```

Lưu ý: các gói cao hơn Developer có connection pooling (PgBouncer). Nếu bước migrate bị treo hoặc báo lỗi khóa (advisory lock), dùng địa chỉ kết nối trực tiếp (`direct.<CLUSTER_ID>.flympg.net`, xem phần **Connect** của cluster) cho `DATABASE_URL`.

Muốn dùng nhà cung cấp khác (Neon, Supabase...)? Được: API chỉ cần một chuỗi `postgresql://...` đặt vào `DATABASE_URL`, và với Supabase/Neon nên dùng chuỗi kết nối trực tiếp (không qua pooler) để migrate chạy được.

### 2.4 Đặt biến cho API **[Việc của bạn]**
Tạo chuỗi bí mật cho `JWT_SECRET` (ít nhất 32 ký tự, API từ chối khởi động nếu ngắn hơn):
```bash
openssl rand -base64 48
```
Rồi đặt (thay giá trị thật; `--stage` nghĩa là lưu lại, chưa deploy):
```bash
fly secrets set --stage -a ielts-api \
  JWT_SECRET="<chuỗi vừa tạo>" \
  GOOGLE_CLIENT_ID="<web-client-id>,<android-client-id>,<ios-client-id>" \
  WEB_ORIGIN="https://<WEB_URL, không có dấu / ở cuối>"
```

| Biến | Ý nghĩa | Ghi chú |
| --- | --- | --- |
| `DATABASE_URL` | Chuỗi kết nối Postgres | Do `fly mpg attach` đặt. |
| `JWT_SECRET` | Khóa ký token đăng nhập | Bí mật, >= 32 ký tự. Đổi khóa sẽ đăng xuất mọi người. |
| `GOOGLE_CLIENT_ID` | Danh sách client id Google, cách nhau dấu phẩy | Web, Android, iOS. Chưa tạo mobile thì chỉ điền id Web. Cách tạo: [setup-google-oauth.md](setup-google-oauth.md). Không phải bí mật nhưng phải khớp với client dùng ở web/mobile. |
| `WEB_ORIGIN` | Địa chỉ web được phép gọi API (CORS) | Địa chỉ production, ví dụ `https://ielts-practice-xxxx.vercel.app`. |
| `ADMIN_EMAILS` | Email Google (cách nhau dấu phẩy) tự thành Quản trị khi đăng nhập | Để vào trang `/admin` soạn bài (FEAT-013). Đặt email của bạn. Lần khởi động đầu với database trống, API tự nhập 14 bài từ `content/lessons`. |

`NODE_ENV=production` và `PORT=3001` đã nằm sẵn trong `apps/api/fly.toml`. **Không đặt `AUTH_MOCK`** (API từ chối khởi động nếu `AUTH_MOCK=true` ở production, đó là chủ ý).

### 2.5 Hai file Claude đã tạo sẵn trong PR này
- `apps/api/Dockerfile`: đóng gói API (build `packages/shared` rồi `apps/api`, kèm `content/lessons`). Build từ thư mục gốc repo vì đây là monorepo.
- `apps/api/fly.toml`: cấu hình Fly: region Singapore, cổng 3001, kiểm tra sức khỏe tại `/health`, và `release_command` chạy **migration Prisma trước khi bản mới nhận traffic** (nếu migration lỗi thì bản mới không lên, bản cũ vẫn chạy).

### 2.6 Lấy token cho GitHub Actions **[Việc của bạn]**
```bash
fly tokens create deploy -a ielts-api
```
Sao chép toàn bộ kết quả (bắt đầu bằng `FlyV1 ...`, gồm cả chữ `FlyV1`) làm `FLY_API_TOKEN`.

---

## Phần 3. Điền địa chỉ API vào Vercel **[Việc của bạn]**

Vercel -> project -> **Settings** -> **Environment Variables**. Thêm từng biến, tích **Production** và **Preview**:

| Biến | Giá trị | Ghi chú |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://ielts-api.fly.dev` | Công khai, được nhúng vào web lúc build. Đổi giá trị thì phải deploy lại. |
| `API_URL` | `https://ielts-api.fly.dev` | Địa chỉ API mà server của web gọi (đăng nhập, tiến độ). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID **Web** của Google | Công khai. Phải nằm trong `GOOGLE_CLIENT_ID` của API. |

Không thêm các biến sau trên Vercel:
- `AUTH_MOCK` / `NEXT_PUBLIC_AUTH_MOCK`: chỉ dùng khi chạy local. Không đặt ở production.
- `WEB_ORIGIN`: web tự dùng địa chỉ của chính nó để chống giả mạo yêu cầu (CSRF). Nếu đặt, bản preview (có địa chỉ khác) sẽ bị 403 khi đăng nhập hoặc lưu tiến độ.

---

## Phần 4. Secret cho GitHub Actions **[Việc của bạn]**

GitHub -> repo -> **Settings** -> **Secrets and variables** -> **Actions** -> **New repository secret**. Thêm 4 secret:

| Tên | Giá trị |
| --- | --- |
| `VERCEL_TOKEN` | Mục 1.3 |
| `VERCEL_ORG_ID` | Mục 1.3 |
| `VERCEL_PROJECT_ID` | Mục 1.3 |
| `FLY_API_TOKEN` | Mục 2.6 |

Tùy chọn nhưng nên làm: **Settings** -> **Environments** -> **production** -> bật **Required reviewers** và chọn chính bạn, để API production chỉ deploy sau khi bạn bấm duyệt.

Workflow tự bỏ qua bước deploy khi thiếu token, nên chưa điền cũng không làm CI đỏ.

Từ đây:
- **Mỗi PR đụng vào `apps/web` hoặc `packages/shared`** có bản preview web; link nằm trong log của job **Deploy web (Vercel)** (bước "Preview (PR)", dòng cuối là địa chỉ `https://...vercel.app`). Preview web dùng API production.
- **Merge vào `main`** thì web production và API production được deploy. API chưa có bản preview riêng.

---

## Phần 5. Google đăng nhập **[Việc của bạn]**

Làm theo [setup-google-oauth.md](setup-google-oauth.md), riêng với production nhớ:
- Thêm `https://<WEB_URL>` vào **Authorized JavaScript origins** của client Web.
- Bản preview có địa chỉ ngẫu nhiên nên nút Google không dùng được trên preview (Google không cho ký tự đại diện). Muốn thử đăng nhập thì thử trên production, hoặc thêm đúng địa chỉ preview đó vào danh sách.
- Khi app còn ở trạng thái **Testing**, chỉ email trong **Test users** đăng nhập được.

---

## Phần 6. Deploy lần đầu và kiểm tra

1. Bảo đảm đã xong Phần 1 đến 5.
2. Merge PR này vào `main`. Actions sẽ chạy `Deploy API (Fly.io)`: test, chạy migration (release command), rồi lên bản mới. Theo dõi ở tab **Actions**; nếu đã bật Required reviewers thì bấm **Review deployments** -> **Approve**.
3. Web production deploy ngay khi push lên `main` (job `Deploy web (Vercel)`). Nếu web deploy trước khi API sẵn sàng, chờ API xong rồi vào Actions -> chạy lại (**Re-run all jobs**) job web để web lấy đúng biến.
4. Kiểm tra API:
   ```bash
   curl https://ielts-api.fly.dev/health                   # {"status":"ok"}
   curl "https://ielts-api.fly.dev/roadmap?track=grammar"  # JSON danh sách bài
   fly status -a ielts-api                                 # máy ở trạng thái started
   fly logs -a ielts-api                                   # không có lỗi đỏ
   ```
   Lần gọi đầu có thể chậm vài giây vì máy tự tắt khi rảnh và đang bật lại.
5. Kiểm tra web (mở `WEB_URL` trong trình duyệt):
   - Màn Lộ trình hiện danh sách bài (nghĩa là web gọi được API).
   - Mở một bài, làm vài câu, xem màn kết quả.
   - Bấm **Đăng nhập với Google** bằng email trong Test users: đăng nhập được, vào trang "Của tôi" thấy tiến độ.
   - Tải lại trang vẫn còn đăng nhập; bấm đăng xuất hoạt động.
6. Xác nhận database có bảng:
   ```bash
   fly mpg connect <CLUSTER_ID> -c '\dt'
   ```
   Phải thấy các bảng `users`, `progress`, `attempts`, `refresh_tokens` và `_prisma_migrations`.

## Phần 7. Lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Job `Deploy API` hiện "Bỏ qua: chưa có fly.toml hoặc FLY_API_TOKEN" | Chưa thêm secret `FLY_API_TOKEN` | Làm mục 2.6 và Phần 4, rồi **Re-run** job. |
| Job Vercel hiện "Bỏ qua... chưa cấu hình VERCEL_TOKEN" | Thiếu secret Vercel | Làm mục 1.3 và Phần 4. |
| Vercel build lỗi `Cannot find module '@ielts/shared'` hoặc không thấy `packages/shared` | Chưa bật "Include source files outside of the Root Directory" | Settings -> General, bật tùy chọn đó rồi deploy lại. |
| Vercel build lỗi "No Next.js version detected" | Root Directory chưa là `apps/web` | Settings -> General -> Root Directory = `apps/web`. |
| Web hiện lỗi hoặc trống ở màn Lộ trình | `NEXT_PUBLIC_API_URL`/`API_URL` sai hoặc thiếu; hoặc đã đổi biến mà chưa deploy lại | Sửa biến ở Vercel, rồi deploy lại (re-run job web; biến `NEXT_PUBLIC_*` chỉ có hiệu lực sau lần build mới). |
| API log: `Missing required environment variable JWT_SECRET` hoặc `GOOGLE_CLIENT_ID` | Chưa đặt secret trên Fly | `fly secrets set ...` (mục 2.4), rồi `fly secrets deploy -a ielts-api` hoặc deploy lại. |
| API log: `JWT_SECRET must be at least 32 characters` | Khóa quá ngắn | Tạo lại bằng `openssl rand -base64 48`. |
| API log: `AUTH_MOCK=true is only allowed...` | Lỡ đặt `AUTH_MOCK` trên Fly | `fly secrets unset AUTH_MOCK -a ielts-api`. |
| Release command thất bại / `Can't reach database server` / `P1001` | `DATABASE_URL` sai hoặc chưa attach | `fly secrets list -a ielts-api`; làm lại mục 2.3. |
| Migration treo hoặc báo lỗi `advisory lock` | Đang kết nối qua pooler | Dùng địa chỉ kết nối trực tiếp (mục 2.3). |
| `Error 400: origin_mismatch` khi bấm Google | Địa chỉ web chưa nằm trong Authorized JavaScript origins | Mục Phần 5; đúng cả `https`, không có `/` cuối. |
| Đăng nhập báo 401 "Invalid Google token" | `GOOGLE_CLIENT_ID` của API khác client id dùng ở web | Hai bên phải cùng client id Web (API có thể chứa thêm Android/iOS). |
| "Access blocked: app has not completed verification" | Email chưa ở danh sách Test users | Thêm email trong Google Cloud Console. |
| Đăng nhập/lưu tiến độ trả 403 trên preview | Có đặt `WEB_ORIGIN` trên Vercel | Xóa biến `WEB_ORIGIN` trong Vercel. |
| Gọi API từ trình duyệt bị chặn CORS | `WEB_ORIGIN` trên Fly không khớp địa chỉ web | Đặt lại đúng địa chỉ production, không có `/` cuối. |
| Request đầu tiên chậm hoặc timeout | Máy API đang tắt (auto stop) | Bình thường vài giây. Muốn luôn bật: đổi `min_machines_running = 1` trong `fly.toml` (tốn thêm chút phí). |
| Deploy API xong nhưng `/health` không phản hồi | App lỗi lúc khởi động | `fly logs -a ielts-api` xem lỗi đầu tiên; lỗi biến môi trường thường nằm ở đây. |

## Quay lại bản trước (rollback)

- **Web**: Vercel -> **Deployments** -> chọn bản tốt trước đó -> **...** -> **Promote to Production** (hoặc **Instant Rollback**).
- **API**: `fly releases -a ielts-api` xem danh sách bản; lấy image của bản tốt rồi `fly deploy --image <image> -a ielts-api`. Rollback production cần bạn duyệt.
- **Database**: migration chỉ nên theo kiểu thêm (expand/contract), nên quay lại API bản cũ vẫn chạy được với schema mới. Đừng xóa cột/bảng trong cùng bản với code đang dùng chúng.

## Chạy migration bằng tay (khi cần)

Bình thường migration tự chạy mỗi lần deploy API. Nếu cần chạy tay từ máy bạn:
```bash
fly mpg proxy                      # giữ cửa sổ này mở; in ra connection string localhost:16380
# cửa sổ khác, ở thư mục gốc repo:
DATABASE_URL="postgres://...@localhost:16380/..." pnpm --filter @ielts/api db:migrate
```

## Bảo mật nhắc lại
- Không dán secret vào chat, issue, PR hay file trong repo. Nếu lỡ lộ: tạo lại token/khóa (Vercel token, `fly tokens`, `JWT_SECRET`, mật khẩu DB) và cập nhật các nơi dùng.
- Chỉ `.env.example` được commit; `.env` nằm trong `.gitignore`.
