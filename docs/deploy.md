# Hướng dẫn deploy từng bước (web trên Vercel, API trên Render hoặc Fly.io)

Tài liệu này dành cho người không rành DevOps. Làm lần lượt từ trên xuống. Phần nào là việc của bạn (tạo tài khoản, nhập secret) được đánh dấu **[Việc của bạn]**. Claude không tự đặt secret hay deploy production thay bạn.

Tóm tắt kiến trúc: web Next.js chạy trên **Vercel**; API NestJS chạy trong container trên **Render** (miễn phí, để thử) hoặc **Fly.io** (trả phí, ổn định hơn); dữ liệu nằm trong **PostgreSQL** (Neon miễn phí, hoặc Fly Managed Postgres). Mỗi PR có link xem thử (preview) cho web; production chỉ lên khi PR được merge vào `main` (Vercel/Render tự deploy theo Git, hoặc GitHub Actions: xem `.github/workflows/deploy-web.yml` và `deploy-api.yml`).

## Thứ tự làm và vì sao

Web cần địa chỉ API, còn API cần địa chỉ web, nên làm theo vòng này:

1. Tạo project Vercel để có địa chỉ web (Phần 1).
2. Tạo API + database, điền địa chỉ web vào API: phương án miễn phí **Render + Neon** (Phần 2A) hoặc **Fly.io** (Phần 2B). Chọn một trong hai.
3. Quay lại Vercel điền địa chỉ API (Phần 3).
4. Thêm secret vào GitHub để Actions tự deploy (Phần 4).
5. Thêm địa chỉ web vào Google (Phần 5, chi tiết ở [setup-google-oauth.md](setup-google-oauth.md)).
6. Merge PR, kiểm tra (Phần 6, 7).

Dùng chung các tên sau (đổi nếu bạn đặt tên khác):
- Project Vercel: `ielts-practice` (địa chỉ web dạng `https://ielts-practice-xxxx.vercel.app`).
- App API: `ielts-api` (Render cho địa chỉ dạng `https://ielts-api-xxxx.onrender.com`; Fly.io cho `https://ielts-api.fly.dev`). Ở mọi chỗ bên dưới ghi `https://ielts-api.fly.dev`, hãy thay bằng địa chỉ API thật của bạn.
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

## Phần 2A. API miễn phí: Render + Neon

Dùng để chạy thử, chưa có người dùng thật. Thông tin dưới đây lấy từ trang https://render.com/docs/free (đọc ngày 2026-12-12); chính sách gói miễn phí hay đổi, hãy xem lại trước khi dùng.

Đánh đổi cần biết:
- API Render miễn phí **tự tắt sau 15 phút không có truy cập**; lần gọi đầu sau đó mất khoảng **1 phút** để bật lại, trang web có thể báo lỗi ở lần đó. Mỗi tháng có 750 giờ miễn phí, đủ chạy một service cả tháng.
- **Đừng dùng Postgres miễn phí của Render**: nó bị khóa sau 30 ngày và bị xóa dữ liệu sau thêm 14 ngày, không có backup. Dùng Postgres của **Neon** thay thế.
- Render nói rõ gói miễn phí không dành cho production. Khi có người dùng thật, chuyển sang Phần 2B.

### 2A.1 Postgres miễn phí trên Neon **[Việc của bạn]**
1. Vào https://neon.com, đăng ký (có thể dùng GitHub hoặc email thật; nếu GitHub của bạn dùng email ẩn của Apple và không nhận được mã, dùng email thật).
2. Tạo project, đặt tên `ielts`, chọn region gần nhất (Singapore nếu có).
3. Ở màn **Connection details** (nút **Connect**), **tắt** công tắc **Connection pooling** để lấy chuỗi kết nối trực tiếp (host **không** có chữ `-pooler`), rồi sao chép chuỗi dạng `postgresql://...neon.tech/...?sslmode=require`. Chuỗi này là bí mật, chỉ dán vào Render, không gửi vào chat hay commit.
4. Neon tự "ngủ" khi rảnh và tự bật lại khi có kết nối, nên lần gọi đầu có thể chậm thêm một chút.

### 2A.2 Tạo API trên Render **[Việc của bạn]**
1. Vào https://render.com, đăng ký bằng GitHub. Gói **Free** thường không cần thẻ, nhưng hãy xem màn đăng ký của Render.
2. Chuẩn bị `GOOGLE_CLIENT_ID` (xem [setup-google-oauth.md](setup-google-oauth.md)). API **từ chối khởi động nếu thiếu biến này**. Nếu chưa tạo xong Google client, tạm điền chữ `chua-co` để API chạy được (nút Google sẽ chưa đăng nhập được, các bài học và luyện tập vẫn dùng bình thường), rồi sửa lại sau.
3. Trên Render: **New** -> **Blueprint** -> chọn repo `graceynrealli/ielts-practice-V1`, nhánh `main`. Render đọc file `render.yaml` ở thư mục gốc repo (đã có sẵn) và hỏi giá trị cho các biến:

| Biến | Giá trị |
| --- | --- |
| `DATABASE_URL` | Chuỗi kết nối Neon (mục 2A.1) |
| `GOOGLE_CLIENT_ID` | Client id Web (cách nhau dấu phẩy nếu có thêm Android/iOS) hoặc `chua-co` tạm thời |
| `WEB_ORIGIN` | Địa chỉ web Vercel, không có `/` cuối. Chưa có thì tạm điền `https://example.com`, sửa lại sau khi có |
| `ADMIN_EMAILS` | Email Google (cách nhau dấu phẩy) tự thành Quản trị khi đăng nhập | Để vào trang `/admin` soạn bài (FEAT-013). Đặt email của bạn. Lần khởi động đầu với database trống, API tự nhập 14 bài từ `content/lessons`. |
| `ADMIN_USERNAME` và `ADMIN_PASSWORD_HASH` | Tên đăng nhập và **mã băm** mật khẩu của tài khoản Quản trị (FEAT-016) | Tùy chọn, đặt cả hai hoặc không đặt. Tạo mã băm ở máy bạn: `pnpm --filter @ielts/api build && pnpm --filter @ielts/api admin:hash` (gõ mật khẩu, tối thiểu 12 ký tự, lệnh in ra chuỗi `scrypt$...`). Dán chuỗi đó vào Render, không dán mật khẩu. Mỗi lần khởi động API đồng bộ tài khoản theo hai biến này; muốn đổi mật khẩu thì tạo mã băm mới và đổi biến. Sai mật khẩu 5 lần thì tài khoản bị khóa 15 phút. |

   `JWT_SECRET` do Render tự tạo (đủ dài), `NODE_ENV=production` đã có sẵn trong `render.yaml`. **Không đặt `AUTH_MOCK`.**
4. Bấm **Apply**/**Create**. Render build image từ `apps/api/Dockerfile` (vài phút), chạy migration Prisma rồi khởi động API. Lần đầu có thể mất 5 đến 10 phút.
5. Khi xong, copy địa chỉ API hiện trên trang service (dạng `https://ielts-api-xxxx.onrender.com`; nếu tên bị trùng Render sẽ thêm hậu tố). Dùng địa chỉ này cho `API_URL` và `NEXT_PUBLIC_API_URL` ở Phần 3.
6. Sửa biến sau này ở service -> **Environment**; lưu xong Render tự deploy lại.

Sau đó, mỗi lần merge vào `main` Render tự build và deploy API (không qua GitHub Actions). Bạn **không cần** `FLY_API_TOKEN`.

Migration chạy mỗi lần API khởi động (không làm gì nếu schema đã mới), nên lần bật lại sau khi ngủ chậm hơn vài giây. Muốn kiểm tra bằng tay: xem **Logs** của service, phải thấy dòng `Nest application successfully started`.

---

## Phần 2B. API và database trên Fly.io (trả phí, ổn định hơn)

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

GitHub -> repo -> **Settings** -> **Secrets and variables** -> **Actions** -> **New repository secret**. Chỉ cần khi dùng cách B ở mục 1.2 (web deploy bằng Actions) hoặc Fly ở Phần 2B. Nếu dùng cách A cho web và Render cho API thì **bỏ qua cả Phần này**. Các secret:

| Tên | Giá trị |
| --- | --- |
| `VERCEL_TOKEN` | Mục 1.3 (cách B) |
| `VERCEL_ORG_ID` | Mục 1.3 (cách B) |
| `VERCEL_PROJECT_ID` | Mục 1.3 (cách B) |
| `FLY_API_TOKEN` | Mục 2.6 (chỉ khi dùng Fly) |

Tùy chọn nhưng nên làm: **Settings** -> **Environments** -> **production** -> bật **Required reviewers** và chọn chính bạn, để API production chỉ deploy sau khi bạn bấm duyệt.

Workflow tự bỏ qua bước deploy khi thiếu token, nên chưa điền cũng không làm CI đỏ.

Từ đây:
- **Mỗi PR** có bản preview web. Cách A: link nằm trong bình luận của `vercel[bot]` trên PR. Cách B: link nằm trong log của job **Deploy web (Vercel)** (bước "Preview (PR)", dòng cuối là địa chỉ `https://...vercel.app`). Preview web dùng API production.
- **Merge vào `main`** thì web production được deploy (bởi Vercel với cách A, hoặc bởi GitHub Actions với cách B). API production tự deploy bằng Render (Phần 2A) hoặc bằng Actions nếu dùng Fly (Phần 2B). API chưa có bản preview riêng.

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
   - **Render (Phần 2A)**: API đã chạy từ lúc tạo Blueprint; các lần sau Render tự deploy khi có commit vào `main`. Theo dõi ở **Logs** của service.
   - **Fly.io (Phần 2B)**: merge vào `main`, Actions chạy `Deploy API (Fly.io)`: test, chạy migration (release command), rồi lên bản mới. Theo dõi ở tab **Actions**; nếu đã bật Required reviewers thì bấm **Review deployments** -> **Approve**.
3. Web production deploy ngay khi push lên `main` (job `Deploy web (Vercel)`). Nếu web deploy trước khi API sẵn sàng, chờ API xong rồi vào Actions -> chạy lại (**Re-run all jobs**) job web để web lấy đúng biến.
4. Kiểm tra API:
   ```bash
   curl https://ielts-api.fly.dev/health                   # {"status":"ok"}
   curl "https://ielts-api.fly.dev/roadmap?track=grammar"  # JSON danh sách bài
   fly status -a ielts-api                                 # (chỉ Fly) máy ở trạng thái started
   fly logs -a ielts-api                                   # (chỉ Fly) không có lỗi đỏ
   ```
   Thay địa chỉ bằng địa chỉ API thật của bạn. Lần gọi đầu có thể chậm vì máy tự tắt khi rảnh: vài giây trên Fly, khoảng 1 phút trên Render Free.
5. Kiểm tra web (mở `WEB_URL` trong trình duyệt):
   - Màn Lộ trình hiện danh sách bài (nghĩa là web gọi được API).
   - Mở một bài, làm vài câu, xem màn kết quả.
   - Bấm **Đăng nhập với Google** bằng email trong Test users: đăng nhập được, vào trang "Của tôi" thấy tiến độ.
   - Tải lại trang vẫn còn đăng nhập; bấm đăng xuất hoạt động.
6. Xác nhận database có bảng. Fly: `fly mpg connect <CLUSTER_ID> -c '\dt'`. Neon: mở project -> **SQL Editor** -> chạy `select table_name from information_schema.tables where table_schema = 'public';`. Phải thấy các bảng `users`, `progress`, `attempts`, `refresh_tokens` và `_prisma_migrations`.

## Phần 7. Lỗi thường gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Job `Deploy API` hiện "Bỏ qua: chưa có fly.toml hoặc FLY_API_TOKEN" | Chưa thêm secret `FLY_API_TOKEN` | Làm mục 2.6 và Phần 4, rồi **Re-run** job. |
| Job Vercel hiện "Bỏ qua... chưa cấu hình VERCEL_TOKEN" | Thiếu secret Vercel | Bình thường nếu bạn dùng cách A (Vercel tự deploy theo Git). Chỉ cần làm mục 1.3 và Phần 4 khi dùng cách B. |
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
| Render: API báo `Missing required environment variable GOOGLE_CLIENT_ID` hoặc `DATABASE_URL` | Chưa điền biến khi tạo Blueprint | Service -> **Environment**, điền biến, lưu (Render tự deploy lại). |
| Render: migration lỗi `P1001`/không kết nối được Neon | Chuỗi Neon sai hoặc dùng chuỗi `-pooler` | Dùng chuỗi trực tiếp, có `?sslmode=require`; kiểm tra project Neon còn hoạt động. |
| Render: lần gọi đầu rất chậm hoặc web báo lỗi | API đang "ngủ" (Free) | Chờ khoảng 1 phút rồi tải lại. Muốn bớt: dùng dịch vụ ping miễn phí gọi `/health` mỗi 10 phút, hoặc chuyển sang Fly (Phần 2B). |
| Render: build lỗi không thấy `packages/shared` | `dockerContext` sai | `render.yaml` phải có `dockerContext: .` và `dockerfilePath: ./apps/api/Dockerfile` (đã đúng sẵn; đừng sửa Root Directory trong Render). |
| Request đầu tiên chậm hoặc timeout | Máy API đang tắt (auto stop) | Bình thường vài giây. Muốn luôn bật: đổi `min_machines_running = 1` trong `fly.toml` (tốn thêm chút phí). |
| Deploy API xong nhưng `/health` không phản hồi | App lỗi lúc khởi động | `fly logs -a ielts-api` xem lỗi đầu tiên; lỗi biến môi trường thường nằm ở đây. |

## Quay lại bản trước (rollback)

- **Web**: Vercel -> **Deployments** -> chọn bản tốt trước đó -> **...** -> **Promote to Production** (hoặc **Instant Rollback**).
- **API trên Render**: service -> **Events** hoặc **Deploys** -> chọn bản tốt trước đó -> **Rollback** (Free chỉ quay lại được 2 bản gần nhất).
- **API trên Fly**: `fly releases -a ielts-api` xem danh sách bản; lấy image của bản tốt rồi `fly deploy --image <image> -a ielts-api`. Rollback production cần bạn duyệt.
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

## Phần 7. Cập nhật bài học đã có trong database **[Việc của bạn]**

### Tự động trên Render (không cần làm tay)

Từ khi `apps/api/docker-start.sh` có bước đồng bộ bài, mỗi lần Render deploy (mỗi lần merge vào `main`), API tự chạy trước khi khởi động:
1. `content seed`: thêm bài có id mới (bài đã có thì bỏ qua).
2. `content update`: publish file có `version` cao hơn bản trong DB. Bài đã sửa tay trong /admin được bỏ qua; không bao giờ dùng `--force`.

Nếu một bước lỗi, log ghi `content ... failed (ignored)` và API vẫn khởi động bình thường. Muốn tắt: đặt biến `CONTENT_SYNC=off` trên Render. Muốn đè bài đã sửa tay vẫn phải chạy tay với `--force` như dưới đây.

Chỉ chạy tay khi cần `--force`, hoặc khi dùng Fly.io (Fly không dùng `docker-start.sh`).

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
| Render (API) | `DUEL_ENABLED` | `false` để tắt | Không đặt là mở. Đặt `false` để tắt ngay; chơi một mình không bị ảnh hưởng. Là công tắc tổng cho mọi game đấu. |
| Render (API) | `DUEL_MEMORY_ENABLED` | `false` để tắt Lật thẻ đấu | Không đặt là mở (FEAT-029). Cần cả `DUEL_ENABLED`. Trận đang chạy chơi nốt khi tắt. |
| Render (API) | `DUEL_WORDSEARCH_ENABLED` | `false` để tắt Tìm từ đấu | Không đặt là mở (FEAT-030). Như trên. |
| Render (API) | `WEB_ORIGIN` | Địa chỉ web production | Đã có sẵn. Kết nối thời gian thực từ trang web khác địa chỉ này bị từ chối, nên **bản preview của Vercel không đấu được**. |
| Vercel (web) | `NEXT_PUBLIC_REALTIME_URL` | Để trống | Chỉ điền khi máy chủ thời gian thực khác `NEXT_PUBLIC_API_URL`. |
| EAS (app) | `EXPO_PUBLIC_WEB_URL` | Địa chỉ web production | Để tạo link mời. Để trống thì lời mời chỉ có mã phòng. |

Migration `0011_duel` và `0012_duel_game` tự chạy khi API khởi động.

Trước khi rollback API về bản chỉ có Ghép chữ: đặt `DUEL_MEMORY_ENABLED=false`, `DUEL_WORDSEARCH_ENABLED=false` rồi chờ phòng của hai game đó hết hạn (10 phút), vì bản cũ coi mọi phòng là Ghép chữ. Cột `duel_matches.game` để nguyên, bản cũ không đọc nó.

### Lưu ý khi chạy
- Chỉ chạy **một instance** API: vé kết nối, giới hạn tần suất và danh sách kết nối đang nằm trong bộ nhớ.
- Khi deploy, Render chạy bản mới song song bản cũ. Người đang đấu được chuyển sang bản mới trong vài giây và chơi tiếp; ai không vào lại được trong 30 giây thì trận bị hủy, không ai thua. Chưa thử trên Render thật, nên vẫn tránh deploy giờ đông.
- API Render Free ngủ khi rảnh: người mở phòng đầu tiên phải chờ, trừ khi có việc ping `/health` đều đặn.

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
