# POSE CRM

## Giới thiệu dự án

POSE CRM là hệ thống quản lý quan hệ khách hàng dành cho doanh nghiệp đa ngành, phát triển theo định hướng **CRM.AI — biến mỗi tương tác thành tài sản khách hàng**.

Bài toán gốc là **rò rỉ giá trị khách hàng**: lead không được theo dõi kịp thời, tri thức về khách hàng nằm trong đầu từng nhân viên sale, và doanh nghiệp không biết nên dồn sức vào khách hàng nào. POSE giải bài toán bằng vòng khép kín:

> Tiếp nhận đa kênh → hiểu khách hàng → định lượng giá trị → đề xuất hành động → thực thi và đo kết quả → học lại

Hệ thống gồm:

- **Lõi CRM (đã triển khai):** Offering đa ngành, phân công Sale có kiểm soát phạm vi, Lead, Customer, Opportunity, Interaction, CRM Task, Customer 360, Dashboard 16 KPI, Audit Log và workflow theo quy tắc có outbox/idempotency.
- **Lớp CRM.AI (đang triển khai):** hộp thư hội thoại (Telegram, Zalo mô phỏng, Messenger), AI Copilot có kiểm soát (tóm tắt, hồ sơ bàn giao, bản nháp trả lời), tín hiệu khách hàng có người duyệt và chỉ số rò rỉ giá trị.

AI trong POSE chỉ đề xuất: tôn trọng phạm vi dữ liệu của từng vai trò, che dữ liệu định danh, ghi nhật ký mọi lần gọi và không tự gửi tin hay thay đổi dữ liệu.

Đây là sản phẩm Tiểu luận Chuyên ngành của nhóm POSE tại Trường Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh; phần phân tích và dự đoán (RFM, Predictive CLV, DISC, Next Best Action) thuộc Khóa luận tốt nghiệp.

## Các giai đoạn dự án

| Giai đoạn | Thời gian | Nội dung |
|---|---|---|
| Lõi CRM (W01–W11) | 11/09–08/11/2026 | Phân tích, kiến trúc, Auth/RBAC, Offering, Assignment, Customer/Lead, Opportunity, Interaction/Task/Audit, Customer 360, workflow, Dashboard, hardening |
| **Thay đổi phạm vi và tầm nhìn** | **07/11/2026** | Chuyển định hướng sang CRM.AI xoay quanh bài toán rò rỉ giá trị khách hàng — [DEC-18](docs/meetings/decision-log.md#dec-18--chuyển-hướng-phạm-vi-và-tầm-nhìn-crmai), [SRS 2.0](docs/SRS-POSE-v2-CRM-AI.md), [Kiến trúc CRM.AI v1](docs/api/architecture-crm-ai-v1.md) |
| W12 — Chuyển hướng | 09–15/11/2026 | Chốt kiến trúc, Telegram bot, khóa API và cấu hình AI; khép QA lõi CRM |
| W13 | 16–22/11/2026 | Kênh hội thoại Telegram và Zalo mô phỏng, AI Gateway, bộ hội thoại có nhãn |
| W14 | 23–29/11/2026 | Giao diện hộp thư, Copilot, nhãn vòng 2, QA AI-06/07 |
| W15 | 30/11–04/12/2026 | Messenger, KPI rò rỉ giá trị, đánh giá AI, E2E CRM.AI; đóng băng tính năng 04/12 |
| W16 — Báo cáo | 05–11/12/2026 | Báo cáo docx, báo cáo kiểm thử, diagram; nộp GVHD 11/12 |
| W17 — Chấm GVHD | 12–19/12/2026 | Acceptance test, minh chứng trình bày |
| W18 — Phản biện | 20–27/12/2026 | Technical review, diễn tập demo, khóa phiên bản; GVPB chấm trước 28/12 |

## Đọc tài liệu theo quy trình

Đọc theo thứ tự này trước khi thiết kế, tạo migration hoặc viết code:

1. [SRS 2.0 — POSE CRM.AI](docs/SRS-POSE-v2-CRM-AI.md) — bài toán, phạm vi, yêu cầu và kế hoạch hiện hành. [SRS 1.0](<docs/SRS POSE.docx>) chỉ còn giá trị lịch sử.
2. [Kiến trúc CRM.AI v1](docs/api/architecture-crm-ai-v1.md) — tầng kênh, AI Gateway, Copilot, Signal, quyền và dữ liệu mới.
3. [Decision Log](docs/meetings/decision-log.md) — quyết định đã chốt; từ DEC-18 là giai đoạn CRM.AI.
4. [Business Rules v1](docs/analysis/business-rules-v1.md) — luồng nghiệp vụ và rule triển khai.
5. [Roles and Authorization v1](docs/analysis/roles-authorization-v1.md) — role, permission và scope kiểm tra ở Backend.
6. [Domain Class Diagram v1](docs/design/domain-class-diagram-v1.md) ([mở bản draw.io](docs/design/domain-class-diagram-v1.drawio)) — lớp đối tượng, quan hệ nghiệp vụ và ranh giới Backend.
7. [Architecture v1](docs/api/architecture-v1.md) — module, ranh giới dịch vụ và luồng tích hợp.
8. [API Contract Foundation v1](docs/api/api-contract-foundation-v1.md) — endpoint và authorization cho Auth/RBAC/Organization/Team.
9. [Docs README](docs/README.md) — ownership tài liệu và các artefact sẽ bổ sung.
10. [Hướng dẫn chạy local](docs/huong-dan-chay-local.md) — hướng dẫn thiết lập môi trường, database (Supabase dùng chung hoặc PostgreSQL local từ gói V2), chạy Backend + Frontend và kiểm thử.

Không dùng artifact E-Commerce cũ làm yêu cầu triển khai POSE CRM.

Agent tiếp quản đọc [AGENTS.md](AGENTS.md) để chọn skill đúng nhiệm vụ. Bộ UI/UX local nằm trong `.agents/skills/`; cách dùng ở [Frontend README](frontend/README.md#skill-hỗ-trợ-uiux), không thay thế nghiệp vụ hoặc API Contract.

## Trạng thái hiện tại (07/11/2026)

- Lõi CRM đã triển khai trên nhánh `Tài`: 20 API nền tảng Auth/RBAC/Organization/Team/User, Offering, Sales Assignment, Customer/Lead, Opportunity nhiều dòng, Interaction/Task/Audit, Customer 360, workflow `LEAD_QUALIFIED`, Dashboard KPI và giao diện tương ứng. Migration V1 baseline và V2–V11.
- Kiểm thử gần nhất: Vitest 300/300; E2E Playwright 28/28; backend H2 233 test (208 pass, 25 skip) và PostgreSQL cô lập 233 test (220 pass, 13 skip). Dashboard đã đối soát với SQL độc lập của nhóm dữ liệu.
- Đang kiểm thử: Sales Assignment, workflow W08, E2E đa vai trò W10, vertical slice và regression W11.
- Lớp CRM.AI: đã chốt SRS 2.0, kiến trúc CRM.AI v1 và DEC-18; chưa có code AI. Thứ tự triển khai theo bảng giai đoạn ở trên.
- Dữ liệu demo: gói V2 của nhóm dữ liệu (6 tổ chức, 36 người dùng); Supabase là PostgreSQL dùng chung (DEC-08). Không ghi mật khẩu demo hay credential vào repo.

## Kiến trúc và công nghệ

Modular Monolith cho nghiệp vụ giao dịch, chia sáu tầng: tiếp nhận kênh, lõi CRM, event backbone, Intelligence, Governance và trải nghiệm. Chi tiết: [Architecture v1](docs/api/architecture-v1.md) và [Kiến trúc CRM.AI v1](docs/api/architecture-crm-ai-v1.md).

| Thành phần | Công nghệ | Trách nhiệm |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS, TanStack Query, Recharts 3 | Giao diện theo permission, CRM, Customer 360, Dashboard, hộp thư và Copilot. [Frontend README](frontend/README.md) |
| Backend API | Java 25, Spring Boot 3.5, Spring Security, Spring Data JPA, Flyway; Maven đa module | Business rule, RBAC, scope, transaction, audit, adapter kênh và AI Gateway. [Backend README](backend/README.md) |
| Workflow | Module `automation/workflow-core` (outbox, idempotency, retry) | Workflow theo sự kiện; worker tắt mặc định. [Automation README](automation/README.md) |
| Cơ sở dữ liệu | PostgreSQL (Supabase dùng chung; cluster cô lập cho kiểm thử) | Dữ liệu nghiệp vụ, hội thoại, nhật ký AI, audit. [Database README](database/README.md) |
| AI | Claude API qua AI Gateway; nhà cung cấp giả lập cho kiểm thử | Tóm tắt, hồ sơ bàn giao, bản nháp, trích tín hiệu; tắt mặc định |
| Kênh hội thoại | Telegram Bot API; Messenger Platform (chế độ phát triển); Zalo mô phỏng | Nhận và gửi tin nhắn qua webhook có xác thực |
| Dữ liệu | SQL và Python của nhóm dữ liệu | Gói dữ liệu demo, đối soát KPI, bộ nhãn đánh giá AI. Data Service FastAPI để giai đoạn sau. [Data Service README](data-service/README.md) |
| Kiểm thử | JUnit 5, Mockito, PostgreSQL test cô lập, Vitest, Playwright | Unit, integration, E2E và kiểm thử an toàn AI |

## Cấu trúc thư mục

- `backend/`: Spring Boot modular monolith.
- `frontend/`: Next.js CRM UI.
- `data-service/`: chỗ dành cho Data Service (giai đoạn sau).
- `database/`: migration, seed và tài liệu dữ liệu.
- `automation/`: module `workflow-core` (outbox, idempotency, retry).
- `deploy/`: Docker Compose local/demo (`docker-compose.yml`, `.env.example`, script `seed-v2.sh` và [Deploy README](deploy/README.md)).
- `docs/`: SRS 2.0, business rules, authorization, Domain Class Diagram, architecture (gồm CRM.AI), API, decision log và test artefact.

### Khởi động nhanh bằng Docker Compose (local/demo)

```powershell
Copy-Item deploy/.env.example deploy/.env   # điền POSE_DB_PASSWORD, POSE_JWT_SECRET_BASE64, POSE_DATA_PACKAGE_DIR
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
docker compose -f deploy/docker-compose.yml --env-file deploy/.env --profile seed run --rm seed; docker compose -f deploy/docker-compose.yml --env-file deploy/.env restart backend
```

Sau khi chạy xong, mở `http://localhost:13000/dang-nhap` (chi tiết cổng, tắt/xóa volume và bật AI xem [deploy/README.md](deploy/README.md)).

## CI (GitHub Actions)

Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (theo DEC-45) chỉ phục vụ kiểm thử tự động, chưa triển khai, không dùng secret thật và luôn chạy AI ở chế độ `mock` (tắt mặc định).

- **Khi chạy:** khi `push` lên các nhánh `Tài`, `Thắng`, `Nhi`, `main`; khi mở `pull_request` vào `main`; hoặc chạy tay qua `workflow_dispatch`. Các lượt chạy mới trên cùng nhánh tự hủy lượt cũ đang chạy.
- **Các job:**
  - `frontend`: Node 24, cài gói bằng `npm ci`, chạy `typecheck`, `lint` và toàn bộ Vitest.
  - `backend-h2`: Temurin JDK 21, sinh khóa JWT tạm trong job, chạy `mvn -B -pl backend -am test` trên H2.
  - `backend-postgres`: Temurin JDK 21 cùng service container `postgres:18` tạm ánh xạ cổng `54329`, chạy bộ kiểm thử PostgreSQL trên schema chuẩn (`POSE_TEST_PRODUCTION_SCHEMA=true`); các ca smoke phụ thuộc gói backup V2 ngoài repo tự bỏ qua.
- **Chưa đưa vào CI:** Bộ E2E Playwright hiện gắn script Windows (`scripts/e2e-env.ps1`), dự kiến bổ sung ở giai đoạn sau.

## Phân công TLCN

| Thành viên | Vai trò | Đã thực hiện | Giai đoạn CRM.AI |
|---|---|---|---|
| Huỳnh Minh Tài | Technical Lead, AI & Integration Owner | Kiến trúc; Auth/RBAC, Organization, Team, User; Customer/Lead; Opportunity; Interaction/Task/Audit; Customer 360; workflow; Dashboard API và UI; hardening; hướng dẫn chạy local; tích hợp | Kiến trúc CRM.AI; AI Gateway và quản trị AI; Copilot; giao diện hộp thư; Signal backend; KPI nhóm E; review và tích hợp |
| Nguyễn Đức Thắng | Channel Integration & QA Coordinator | Offering; Sales Assignment; giao diện Task; QA workflow, E2E đa vai trò, regression | Adapter Telegram, Zalo mô phỏng, Messenger; webhook bảo mật; API hội thoại; E2E và kiểm thử an toàn AI; kịch bản demo |
| Văn Phạm Thảo Nhi | Data & AI Evaluation Owner | Gói dữ liệu V2; Data Dictionary; Data Quality; giám sát workflow; từ điển KPI, SQL đối soát, lineage | Bộ hội thoại demo; bộ nhãn chuẩn và báo cáo đánh giá AI; chất lượng dữ liệu tin nhắn; từ điển và SQL nhóm E |

**Thời gian:** 11/09/2026 – khoảng 27/12/2026 (W18) · **Mốc thay đổi phạm vi và tầm nhìn:** 07/11/2026
