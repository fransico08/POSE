# Hướng dẫn deploy bản demo online POSE CRM (DEC-47)

Tài liệu này hướng dẫn từng bước triển khai bản **demo online** của POSE CRM theo [DEC-47](meetings/decision-log.md#dec-47--deploy-demo-online-vercel--render--supabase):

- **Frontend:** Vercel (Next.js App Router, `Root Directory = frontend`).
- **Backend:** Render (Web Service chạy Docker qua [`render.yaml`](../render.yaml), gói `free`, region `singapore`).
- **Database:** Supabase `pose-crm-dev` qua **Session pooler** (DEC-08).
- **Trạng thái tính năng:** Chỉ dữ liệu demo; **AI tắt** (`POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`); **Workflow worker tắt** (`POSE_WORKFLOW_WORKER_ENABLED=false`).

> [!IMPORTANT]
> Không lưu mật khẩu Supabase, `POSE_JWT_SECRET_BASE64` hay mật khẩu tài khoản demo vào Git, log, ảnh chụp hoặc chat. Chỉ nhập trực tiếp vào trang cấu hình Environment Variables của Render và Vercel.

---

## Bước 1 — Chuẩn bị Supabase (`pose-crm-dev`)

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard) và mở project `pose-crm-dev` (nếu project đang ở trạng thái tạm dừng sau 7 ngày không hoạt động, bấm **Restore project** và chờ sẵn sàng).
2. Mở **Connect** → chọn **Session pooler** (cổng `5432`, **không** dùng Transaction pooler `6543` và không dùng direct connection chỉ có IPv6):
   - Lấy host dạng `aws-0-ap-southeast-1.pooler.supabase.com` (hoặc host pooler thực tế của project).
   - Lấy user dạng `postgres.<project-ref>`.
   - Chuỗi JDBC để dán vào Render (`POSE_DATABASE_URL`):
     ```text
     jdbc:postgresql://<session-pooler-host>:5432/postgres?sslmode=require
     ```
   - `POSE_DATABASE_USERNAME`: `postgres.<project-ref>`
   - `POSE_DATABASE_PASSWORD`: mật khẩu DB của project (lấy từ password manager của Tài).
3. **Kiểm tra phiên bản Flyway trước khi trỏ backend mới lên Supabase:**
   - Trong `render.yaml`, `SPRING_FLYWAY_BASELINE_ON_MIGRATE` **không bật** (giữ mặc định `false` cho production).
   - Trước khi khởi chạy backend trên Render, kiểm tra `SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 5;` trên Supabase:
     - Nếu đã ở **V18**: không có migration mới nào sẽ chạy.
     - Nếu thấp hơn **V18**: sao lưu trước bằng `pg_dump` (ngoài repo) theo quy trình DEC-08 trong [backend/README.md](../backend/README.md#supabase-database-dùng-chung-dec-08) trước khi cho backend tự áp các migration còn thiếu lên V18.
   - `render.yaml` đã đặt sẵn `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=5` để tránh vượt giới hạn 15 kết nối của Session pooler (`EMAXCONNSESSION`).

---

## Bước 2 — Sinh khóa `POSE_JWT_SECRET_BASE64`

Sinh một khóa ngẫu nhiên mới (tối thiểu 32 byte, khuyến nghị 48 byte) ngay trên máy cục bộ và chỉ dán vào Render Dashboard:

- **Windows PowerShell:**
  ```powershell
  $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
  ```
- **Git Bash / OpenSSL:**
  ```bash
  openssl rand -base64 48 | tr -d '\n'
  ```

---

## Bước 3 — Tạo Backend Web Service trên Render

1. Đăng nhập [Render Dashboard](https://dashboard.render.com) → chọn **New +** → **Blueprint**.
2. Kết nối repository GitHub của POSE CRM và chọn nhánh **`Tài`** (trùng `branch: Tài` trong [`render.yaml`](../render.yaml); có thể đổi sang `main` sau khi gộp nhánh).
3. Render sẽ tự đọc [`render.yaml`](../render.yaml) với cấu hình:
   - Runtime: `docker`, `dockerfilePath: ./backend/Dockerfile`, `dockerContext: .`
   - Region: `singapore`, Plan: `free`
   - Tự động đặt:
     - `TZ=Asia/Ho_Chi_Minh`
     - `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=70.0 -XX:InitialRAMPercentage=30.0 -XX:+UseSerialGC` (phù hợp RAM 512 MB gói Free)
     - `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=5`
     - `POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`, `POSE_WORKFLOW_WORKER_ENABLED=false`
   - `server.port=${PORT:8080}` đã có sẵn trong `application.yml`, backend tự lắng nghe cổng `PORT` do Render cấp.
   - *Lưu ý healthcheck:* Backend chưa tích hợp Spring Actuator và bảo vệ `/actuator/health` bằng HTTP `401`; vì Render yêu cầu mã `2xx`/`3xx` cho HTTP healthcheck, `render.yaml` bỏ qua `healthCheckPath` để Render kiểm tra trạng thái cổng TCP `$PORT` (Tomcat mở cổng sau khi Spring và Flyway khởi động xong).
4. Nhập 4 biến bí mật (`sync: false`) trong giao diện Render:
   - `POSE_DATABASE_URL`
   - `POSE_DATABASE_USERNAME`
   - `POSE_DATABASE_PASSWORD`
   - `POSE_JWT_SECRET_BASE64`
5. Bấm **Apply** và chờ build Docker + khởi động (lần đầu thường mất 5–10 phút). Khi hoàn tất, ghi lại URL HTTPS của backend, ví dụ: `https://pose-crm-backend.onrender.com`.
6. Kiểm tra nhanh backend đã lên: mở `https://<render-host>/actuator/health` — nhận HTTP **`401`** (JSON lỗi chưa xác thực) là backend đã chạy bình thường.

---

## Bước 4 — Tạo Frontend Project trên Vercel

Không cần file `frontend/vercel.json`; cấu hình trực tiếp trên Vercel Dashboard:

1. Đăng nhập [Vercel Dashboard](https://vercel.com/dashboard) → **Add New…** → **Project** → import repository POSE CRM.
2. Cấu hình:
   - **Framework Preset:** Next.js (tự nhận diện).
   - **Root Directory:** bấm **Edit** và chọn **`frontend`**.
   - **Production Branch:** `Tài` (hoặc `main` sau khi gộp).
3. Thêm **Environment Variables** (chỉ phía server, không dùng tiền tố `NEXT_PUBLIC_`):
   - `BACKEND_URL`: URL HTTPS của Render ở Bước 3, ví dụ `https://pose-crm-backend.onrender.com` (không có dấu `/` ở cuối).
   - `SITE_URL`: URL HTTPS của dự án Vercel, ví dụ `https://pose-crm.vercel.app` (để `canonical`, Open Graph, `robots.txt` và `sitemap.xml` dùng đúng domain thật).
   - *Lưu ý:* Frontend gọi backend 100% qua Next.js BFF (`/api/session/*`, `/api/backend/*`), nên **không cần cấu hình CORS** trên backend. Cookie phiên (`pose_at`, `pose_rt`, `pose_session_present`) tự động dùng `HttpOnly; SameSite=Strict; Secure` khi `NODE_ENV=production`.
4. Bấm **Deploy**. Nếu ở lần deploy đầu chưa biết chính xác domain Vercel, cập nhật `SITE_URL` sau khi có URL rồi chọn **Redeploy** để build lại metadata công khai.

---

## Bước 5 — Kiểm tra sau khi deploy

1. Nếu Render đang ngủ (cold start), truy cập trước `https://<render-host>/actuator/health` cho tới khi thấy phản hồi `401` (mất khoảng 30–60 giây).
2. Mở `https://<vercel-domain>/dang-nhap`:
   - Kiểm tra trang hiển thị đúng font/giao diện, không có lỗi console.
3. Đăng nhập thử bằng 1 tài khoản demo (ví dụ tổ chức `EDU`, email `edu.mgr@example.com`, mật khẩu demo do người giữ credential cung cấp — không ghi mật khẩu vào tài liệu/ảnh chụp).
4. Kiểm tra trang **Tổng quan (`/app`)**:
   - Hiển thị tên tổ chức `POSE Academy` và các chỉ số/thẻ dữ liệu từ Supabase.
   - Mở DevTools → Application → Cookies: xác nhận `pose_at`, `pose_rt`, `pose_session_present` có cờ `HttpOnly`, `Secure`, `SameSite=Strict`.
5. Đăng xuất và xác nhận cookie bị xóa, chuyển về `/dang-nhap`.

---

## Giới hạn gói Free và vận hành

- **Render Free (512 MB RAM):**
  - Service tự ngủ sau ~15 phút không có request; lần gọi đầu tiên sau khi ngủ mất khoảng **30–60 giây** để khởi động lại (cold start).
  - Vì timeout mặc định của proxy BFF là 10 giây, lần đăng nhập đầu tiên khi Render đang ngủ có thể báo lỗi kết nối; chờ vài chục giây rồi bấm thử lại là vào được.
  - Bị giới hạn giờ chạy free theo tháng (750 giờ/tháng cho toàn bộ web service free trong tài khoản).
- **Supabase Free:**
  - Project tự tạm dừng sau **7 ngày** không hoạt động; cần vào Supabase Dashboard bấm **Restore** trước buổi demo.
  - Session pooler giới hạn 15 kết nối đồng thời (Render dùng tối đa 5 nhờ `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=5`).
- **Vercel Hobby:**
  - Giới hạn thời gian chạy Serverless Function trên gói miễn phí (đủ cho mọi API CRM thông thường; AI đang tắt).

---

## Tắt hoặc xóa bản deploy sau demo

- **Tắt tạm Backend trên Render:** vào service `pose-crm-backend` → **Settings** → **Suspend Web Service** (không tốn giờ chạy, giữ nguyên cấu hình). Để xóa hẳn: **Delete Web Service**.
- **Tắt/xóa Frontend trên Vercel:** vào Project → **Settings** → **General** → **Delete Project** (hoặc Pause/gỡ domain nếu muốn giữ lịch sử).
- **Supabase:** giữ nguyên `pose-crm-dev` theo quy ước nhóm; không xóa dữ liệu nếu thành viên khác còn dùng.

---

## Lưu ý bảo mật

- **Không công khai mật khẩu tài khoản demo** trên slide công khai, repo công khai hay ảnh chụp màn hình.
- Giữ **`POSE_AI_ENABLED=false`** và **`POSE_AI_PROVIDER=mock`** trên bản demo công khai để tránh phát sinh chi phí API ngoài kiểm soát.
- Nếu lỡ lộ `POSE_JWT_SECRET_BASE64`, sinh khóa mới theo Bước 2 và cập nhật ngay trên Render (mọi phiên đăng nhập cũ sẽ tự động hết hiệu lực).

---

## Tùy chọn — Webhook Telegram dùng URL Render (chỉ mô tả, chưa bật)

Khi cần thử nhận tin Telegram thật với backend trên Render (theo [conversation-api-v1.md](api/conversation-api-v1.md)):

1. Thêm biến `POSE_CHANNEL_TELEGRAM_WEBHOOK_SECRET` trên Render Dashboard (không commit) khớp với secret token khi đăng ký webhook.
2. Địa chỉ webhook sẽ có dạng:
   ```text
   https://<render-host>/api/v1/channels/telegram/webhook
   ```
3. Gọi Telegram Bot API `setWebhook` trỏ tới URL trên kèm `secret_token`. Lưu ý gói Render Free có thể ngủ khiến tin đầu tiên tới chậm hoặc Telegram thử lại cho đến khi backend thức dậy.
