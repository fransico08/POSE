# Hướng dẫn deploy bản demo online POSE CRM (DEC-47)

Tài liệu này hướng dẫn từng bước triển khai bản **demo online** của POSE CRM theo [DEC-47](meetings/decision-log.md#dec-47--deploy-demo-online-vercel--render--render-postgres):

- **Frontend:** Vercel (Next.js App Router, `Root Directory = frontend`).
- **Backend:** Render Web Service chạy Docker qua [`render.yaml`](../render.yaml) (gói `free`, region `singapore`).
- **Database:** **Render Postgres gói `free`** (`pose-crm-db`, PostgreSQL 18, region `singapore`, tự động nối với backend qua `fromDatabase`).
  - *Lý do dùng Render Postgres thay cho Supabase trên bản online:* đã kiểm chứng từ Render Free, mọi kết nối tới Supabase pooler (`aws-0-ap-southeast-1`, cả cổng `5432` và `6543`, `sslmode=require`) đều lỗi `SSL error: Remote host terminated the handshake`. Supabase `pose-crm-dev` vẫn được giữ nguyên cho nhóm theo DEC-08.
- **Trạng thái tính năng:** Chỉ dữ liệu demo nạp từ gói V2; **AI tắt** (`POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`); **Workflow worker tắt** (`POSE_WORKFLOW_WORKER_ENABLED=false`).

> [!IMPORTANT]
> Không lưu External Database URL, mật khẩu DB, `POSE_JWT_SECRET_BASE64` hay mật khẩu tài khoản demo vào Git, log, ảnh chụp hoặc chat.

---

## Bước 1 — Sinh khóa `POSE_JWT_SECRET_BASE64`

Sinh một khóa ngẫu nhiên mới (48 byte Base64) ngay trên máy cục bộ để dán vào Render:

- **Windows PowerShell:**
  ```powershell
  $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
  ```
- **Git Bash / OpenSSL:**
  ```bash
  openssl rand -base64 48 | tr -d '\n'
  ```

---

## Bước 2 — Tạo Render Postgres + Backend bằng Blueprint (`render.yaml`)

1. Đẩy nhánh `Tài` lên GitHub (nếu chưa đẩy).
2. Đăng nhập [Render Dashboard](https://dashboard.render.com) → chọn **New +** → **Blueprint**.
3. Kết nối repository POSE CRM và chọn nhánh **`Tài`** (trùng `branch: Tài` trong [`render.yaml`](../render.yaml); có thể đổi sang `main` sau khi gộp nhánh).
4. Render sẽ tạo đồng thời 2 tài nguyên:
   - **`pose-crm-db`** (Render Postgres `free`, PostgreSQL 18, region `singapore`, `ipAllowList` tạm mở `0.0.0.0/0` để nạp seed).
   - **`pose-crm-backend`** (Docker `./backend/Dockerfile`, region `singapore`, gói `free`):
     - `POSE_DB_HOST`, `POSE_DB_PORT`, `POSE_DB_NAME`, `POSE_DATABASE_USERNAME`, `POSE_DATABASE_PASSWORD` được nối tự động từ `pose-crm-db` qua `fromDatabase`; `/app/entrypoint.sh` tự dựng `POSE_DATABASE_URL` dạng JDBC nên **không cần nhập tay thông tin DB**.
     - `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=70.0 -XX:InitialRAMPercentage=30.0 -XX:+UseSerialGC` (phù hợp RAM 512 MB gói Free).
     - `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=5`, `SPRING_FLYWAY_BASELINE_ON_MIGRATE=true`, `SPRING_FLYWAY_BASELINE_VERSION=1`.
     - `POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`, `POSE_WORKFLOW_WORKER_ENABLED=false`.
     - *Lưu ý healthcheck:* backend chưa cài Spring Actuator và trả `401` tại `/actuator/health`, nên `render.yaml` bỏ `healthCheckPath` để Render kiểm tra cổng TCP `$PORT`.
5. Nhập **1 biến bí mật duy nhất** (`sync: false`) trong giao diện Blueprint:
   - `POSE_JWT_SECRET_BASE64`: dán khóa vừa sinh ở Bước 1.
6. Bấm **Apply** và chờ `pose-crm-db` sẵn sàng + `pose-crm-backend` build xong (lần đầu ~5–10 phút). Ghi lại URL HTTPS của backend, ví dụ `https://pose-crm-backend.onrender.com`.

---

## Bước 3 — Nạp gói dữ liệu V2 từ máy Tài (`seed-render.ps1`)

Gói V2 (`POSE_CRM_DB_v2_FINAL.backup`, 6 tổ chức, 36 tài khoản demo) nằm ngoài repo tại `D:\POSE-data\POSE_CRM_DATA_V2_FINAL`.

1. Trong Render Dashboard, mở **`pose-crm-db`** → mục **Connect** → **External** → sao chép **External Database URL** (dạng `postgresql://...@<host>.render.com/...`).
2. Từ thư mục gốc `D:\POSE` trên Windows PowerShell 5.1, chạy:
   ```powershell
   powershell.exe -NoProfile -File .\deploy\scripts\seed-render.ps1
   ```
   - Script yêu cầu nhập **External Database URL** qua ô ẩn (`Read-Host -AsSecureString`, không hiện ra màn hình và không lưu vào lịch sử lệnh).
   - Script tự kiểm **SHA-256** gói V2, **chỉ chấp nhận host `*.render.com`** (chặn localhost, cổng 5432 cục bộ và Supabase), từ chối ghi đè nếu `organizations` đã có dữ liệu, reset schema `public` rỗng (nếu backend vừa khởi động trước đó), chạy `pg_restore --no-owner --no-privileges --exit-on-error`, rồi chạy `verify_v2.sql` và `database/verify-foundation-v2.sql`.
3. **Thu hẹp `ipAllowList` ngay sau khi nạp xong (khuyến nghị bảo mật):**
   - Trong Render Dashboard → **`pose-crm-db`** → **Networking** → **Access Control**, xóa dòng `0.0.0.0/0` (hoặc thu hẹp về IP của Tài). Kết nối nội bộ từ `pose-crm-backend` tới `pose-crm-db` vẫn hoạt động bình thường khi danh sách IP ngoài rỗng.

---

## Bước 4 — Khởi động lại Backend và xác nhận Flyway V18

1. Trong Render Dashboard → **`pose-crm-backend`** → **Manual Deploy** → **Restart** (hoặc **Restart service**).
2. Mở tab **Logs** của `pose-crm-backend` và xác nhận Flyway tự baseline version `1` rồi áp đủ migration lên **`V18`**:
   - Tìm dòng `Successfully applied ... migrations to schema "public", now at version v18` và `Started PoseBackendApplication`.
3. Kiểm tra nhanh bằng trình duyệt: mở `https://<render-host>/actuator/health` → nhận HTTP **`401`** là backend đã lên bình thường.

---

## Bước 5 — Tạo Frontend Project trên Vercel

Không cần `frontend/vercel.json`; cấu hình trực tiếp trên Vercel Dashboard:

1. Đăng nhập [Vercel Dashboard](https://vercel.com/dashboard) → **Add New…** → **Project** → import repository POSE CRM.
2. Cấu hình:
   - **Framework Preset:** Next.js.
   - **Root Directory:** bấm **Edit** → chọn **`frontend`**.
   - **Production Branch:** `Tài` (hoặc `main` sau khi gộp).
3. Thêm **Environment Variables** (chỉ phía server, không dùng `NEXT_PUBLIC_`):
   - `BACKEND_URL`: URL HTTPS của Render ở Bước 2 (ví dụ `https://pose-crm-backend.onrender.com`, không có `/` cuối).
   - `SITE_URL`: URL HTTPS của Vercel (ví dụ `https://pose-crm.vercel.app`).
   - *Không cần CORS trên backend:* frontend gọi backend hoàn toàn qua Next.js BFF (`/api/session/*`, `/api/backend/*`). Cookie phiên (`pose_at`, `pose_rt`, `pose_session_present`) tự bật `HttpOnly; SameSite=Strict; Secure` trên HTTPS production.
4. Bấm **Deploy**. Nếu ở lần đầu chưa biết domain Vercel, cập nhật `SITE_URL` sau khi có URL rồi chọn **Redeploy**.

---

## Bước 6 — Kiểm tra sau deploy

1. Nếu Render đang ngủ, gọi trước `https://<render-host>/actuator/health` cho tới khi thấy `401` (~30–60 giây cold start).
2. Mở `https://<vercel-domain>/dang-nhap`.
3. Đăng nhập thử bằng 1 tài khoản demo (ví dụ `EDU` / `edu.mgr@example.com`, mật khẩu demo do người giữ credential cung cấp).
4. Kiểm tra trang **Tổng quan (`/app`)**: hiển thị `POSE Academy` và các số liệu; kiểm DevTools → Application → Cookies thấy đủ cờ `HttpOnly`, `Secure`, `SameSite=Strict`.
5. Đăng xuất và xác nhận phiên bị xóa.

---

## Giới hạn gói Free, dữ liệu và cách xóa

- **Hạn 30 ngày của Render Postgres Free:** database `pose-crm-db` gói Free tự hết hạn và bị xóa sau **30 ngày** kể từ lúc tạo (đủ tới mốc nghiệm thu W18). Không dùng làm nơi lưu dữ liệu lâu dài; Supabase `pose-crm-dev` vẫn là DB dùng chung của nhóm theo DEC-08.
- **Render Web Service Free (512 MB RAM):** tự ngủ sau ~15 phút không có request; cold start mất ~30–60 giây (lần đăng nhập đầu có thể gặp lỗi kết nối do proxy BFF timeout 10 giây — chờ vài chục giây rồi thử lại).
- **Dữ liệu hội thoại AI-05:** gói backup V2 chỉ chứa dữ liệu nền tảng 6 tổ chức và 36 tài khoản demo; **bản online không có dữ liệu hội thoại demo AI-05 (`database/data/seed/w13_ai05`)**.
- **Tắt/xóa sau khi demo xong:**
  - Render: vào `pose-crm-backend` → **Settings** → **Suspend Web Service** (hoặc **Delete Web Service**); vào `pose-crm-db` → **Delete Database** (hoặc xóa toàn bộ Blueprint).
  - Vercel: vào Project → **Settings** → **General** → **Delete Project**.

---

## Lưu ý bảo mật

- Thu hẹp hoặc xóa `0.0.0.0/0` trong `ipAllowList` của `pose-crm-db` ngay sau Bước 3.
- **Không công khai mật khẩu tài khoản demo** trên slide công khai, repo công khai hay ảnh chụp màn hình.
- Giữ **`POSE_AI_ENABLED=false`** và **`POSE_AI_PROVIDER=mock`** trên bản online công khai.
- Nếu lộ `POSE_JWT_SECRET_BASE64`, sinh khóa mới theo Bước 1 và cập nhật trên Render để vô hiệu hóa toàn bộ phiên cũ.

---

## Tùy chọn — Webhook Telegram dùng URL Render (chỉ mô tả, chưa bật)

Khi cần thử nhận tin Telegram thật với backend trên Render (theo [conversation-api-v1.md](api/conversation-api-v1.md)):

1. Thêm biến `POSE_CHANNEL_TELEGRAM_WEBHOOK_SECRET` trên Render Dashboard (không commit) khớp với `secret_token` khi gọi `setWebhook`.
2. URL webhook: `https://<render-host>/api/v1/channels/telegram/webhook`. Lưu ý Render Free có thể ngủ khiến tin đầu tiên tới chậm hoặc Telegram thử lại cho đến khi backend thức dậy.
