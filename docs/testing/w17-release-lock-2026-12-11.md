# Biên bản tổng kiểm khóa phiên bản W17 (11/12/2026)

- **Ngày kiểm chứng:** 11/12/2026 (23:06–23:23 +07)
- **Nhánh & mốc mã nguồn:** `Tài` tại commit `c542b20` (đã đồng bộ đầy đủ `origin/Thắng` và `origin/Nhi`, bao gồm lõi CRM, CRM.AI V1–V18, CI DEC-45, Docker Compose DEC-46, Deploy Online DEC-47, 5 màn quản trị DEC-48, UI-03 và UI-04).
- **Phạm vi an toàn:** Toàn bộ kiểm thử chạy trên H2 và cụm PostgreSQL cô lập `127.0.0.1:54329`; **không** chạm cổng `5432`, **không** kết nối Supabase hay Render, **không** gọi AI/Telegram/Messenger thật (`POSE_AI_PROVIDER=mock`).

## 1. Bảng kết quả tổng kiểm

| Hạng mục | Lệnh chạy | Kết quả thực tế | Trạng thái |
|---|---|---|---|
| Frontend Typecheck | `npm run typecheck` (`next typegen && tsc --noEmit`) | 0 lỗi | **Đạt** |
| Frontend Lint | `npm run lint` (`eslint . --max-warnings=0`) | 0 lỗi, 0 cảnh báo | **Đạt** |
| Frontend Build | `npm run build` (`next build`) | 35/35 route build thành công | **Đạt** |
| Frontend Vitest | `npm run test` (`vitest run`) | **460/460** đạt (46/46 file) | **Đạt** |
| Backend `workflow-core` | `mvn -B -pl backend -am test` | **1/1** đạt (`WorkflowWorkerTest: PASS`) | **Đạt** |
| Backend H2 | `mvn -B -pl backend -am test` | **506** test: **472** đạt, **34** bỏ qua (PostgreSQL-only), 0 lỗi | **Đạt** |
| Backend PostgreSQL 54329 | `backend/scripts/test-postgres-v2.ps1 -DataPackagePath "D:\POSE-data\POSE_CRM_DATA_V2_FINAL"` | **`Verified.`** (`TASK 5 PASS`, `Foundation DB v2 assertions passed`, 36 users & credentials unchanged; DB `pose_v2_review_20261211231256027`) | **Đạt** |
| Playwright E2E mặc định | `scripts/e2e-env.ps1 -KeepFailureLogs -Build` | **50/50** đạt (7 bỏ qua `ui02-evidence` opt-in) | **Đạt** |
| Playwright E2E WorkflowWorker | `scripts/e2e-env.ps1 -KeepFailureLogs -WorkflowWorker` | **1/1** đạt (`demo-workflow.spec.ts`, `@workflow`) | **Đạt** |

## 2. Trạng thái môi trường & dữ liệu bàn giao

- **Các cổng cục bộ sau kiểm thử:** `8080`, `8081`, `3010`, `3011`, `54329` đều đã dừng sạch.
- **Triển khai online (DEC-47):** Frontend tại `https://pose-crm.vercel.app`, Backend tại `https://pose-crm-backend.onrender.com`, DB Render Postgres Free (gói V2 + Flyway V18).
- **Bộ ảnh báo cáo:** 34 ảnh `1440×900` (`@2x`) lưu ngoài repo tại `D:\POSE-data\report-shots\POSE_CRM_REPORT\` và đã đồng bộ lên Google Drive `POSE_CRM_REPORT`.

## 3. Giới hạn đã ghi nhận

- Không chạy gọi provider AI thật (Claude/Gemini) hay kênh Telegram/Messenger thật trong lượt tổng kiểm tự động này (các chứng cứ kênh thật và đánh giá AI-10 giữ theo biên bản riêng trong `docs/testing/`).
- Việc `merge Tài -> main`, gắn tag phiên bản nộp (`v1.0-tlcn`) và đẩy lên `origin` do Tài trực tiếp xác nhận và thực hiện.
