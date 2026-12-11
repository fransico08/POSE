# Technical review cuối — POSE CRM

Ngày 26/11/2026 · Phạm vi: checkout nhánh Tài, HEAD `c51c35a` tại thời điểm rà; đọc mã và lịch sử, không gọi hệ thống thật. **Kết luận sau cập nhật: cần xử lý rủi ro trước khi nộp**; TR-01 và TR-02 đã có bản sửa, TR-03 theo dõi tại AI-08, và TR-05 cần đổi mật khẩu demo trên Supabase bởi người giữ credential. Chưa có bằng chứng xác nhận token bot, khóa AI, mật khẩu Supabase hay JWT dùng chung thật trong những mẫu đã quét; kết quả quét không chứng minh không có secret.

## Cập nhật xử lý ngày 26/11/2026

- TR-01: đã sửa ở `f1461f7`, áp đồng thời scope hồ sơ và hội thoại theo DEC-41; test hồi quy trong `CustomerSignalIntegrationTest`.
- TR-02: đã sửa ở `6c35e7f`, bổ sung test qua Gateway ở `8825e45`; số 84 không dấu cộng được che, UUID được giữ nguyên.
- TR-04: đã sửa ở `dfb2789`, thêm bốn header và test cấu hình. Chưa thêm CSP đầy đủ vì cần thiết kế và kiểm chứng chính sách phù hợp các script, style và tài nguyên Next.js; không suy diễn chính sách hiện có.
- TR-07: đã sửa ở `581149c`, bổ sung ignore cho archive và handoff; các file đã tracked không bị xóa khỏi Git. Quy tắc `.env*` và ngoại lệ `.env.example` đã có trước đó.
- Test E2E fixture tín hiệu được gắn team Manager ở `825fe03` để phản ánh DEC-41.
- Kiểm chứng: H2 `mvn -pl backend -am verify` 495 tổng, 461 đạt, 34 bỏ qua, 0 lỗi; PostgreSQL `test-postgres-v2.ps1` 495 tổng, 482 đạt, 13 bỏ qua, 0 lỗi, `Verified`, `SHOW data_directory = D:/POSE/backend/target/auth-postgres-test`; không đặt `POSE_DEMO_PASSWORD`. Test Gateway cho số 84 tại `8825e45` được chạy trong lượt PostgreSQL. Không coi là build sạch: bước xóa ba thư mục build bị kiểm duyệt tự động từ chối `blocked by policy`; lượt H2 ban đầu lỗi fixture/migration thiếu artefact, được chạy lại sau khi sửa fixture và biên dịch lại.
- Frontend: typecheck, lint, build đạt; Vitest 403/403. HTTP HEAD tới Next.js local xác nhận `DENY`, `strict-origin-when-cross-origin`, `nosniff` và chính sách camera/microphone/geolocation. E2E mặc định lượt đầu 36/38 đạt, 2 lỗi fixture tài khoản kênh không có team; sau sửa fixture, lượt chạy lại 38/38, các cổng test đã dừng.
- TR-03: theo dõi trong AI-08. TR-06: để KLTN.
- TR-05 được nâng lên HIGH: repository [fransico08/POSE](https://github.com/fransico08/POSE) công khai và chứa hash mật khẩu demo. Người giữ credential cần đổi mật khẩu demo trên Supabase trước buổi trình bày; Tài cân nhắc chuyển repository sang private. Không sửa `credentials.csv`.

## Phát hiện ban đầu

Bảng dưới ghi bằng chứng tại thời điểm rà ban đầu; trạng thái mới nhất và commit sửa được ghi ở mục cập nhật phía trên.

| Mã | Mức | Bằng chứng | Tác động | Đề xuất / công ước lượng | Tài quyết định? |
|---|---|---|---|---|---|
| TR-01 | HIGH | `backend/src/main/java/com/pose/backend/ai/CustomerSignalService.java:25–43,65–70`; `conversation/ConversationAccessScope.java:22–40`; `docs/api/conversation-api-v1.md:8,90,94` | Scope của API signal kiểm hồ sơ và permission `conversation.read`, nhưng truy vấn messages/list/extract lọc theo tổ chức và hồ sơ, không thấy áp predicate hội thoại được giao/team. Người đọc được hồ sơ có thể nhận preview/evidence hoặc đưa tin của hội thoại ngoài scope vào provider. Đây là phân tích tĩnh, chưa thử động. | Áp cùng predicate `ConversationAccessScope` cho list, messages, extract, create/review theo đúng hợp đồng; regression hai hội thoại cùng hồ sơ khác người được giao/tenant. Ước 1–2 ngày. | **Có**, chốt cách áp scope khi hai contract diễn đạt khác nhau. |
| TR-02 | HIGH | `backend/src/main/java/com/pose/backend/ai/Redactor.java:15–19,44–45`; `ai/AiGateway.java:79,110`; `ai/AiOutputSafety.java:33` | Regex điện thoại chỉ nhận `0` hoặc `+84`; số tổng hợp `84912345678` không khớp PHONE hay IDENTITY trong phép thử regex, nên có thể đi vào context provider và lọt kiểm CONTACT_INFO đầu ra. Chưa chạy provider thật. | Bổ sung định dạng 84 không dấu cộng, ranh giới tránh UUID/số khác; kiểm unit và qua gateway. Ước 0,5–1 ngày. | Có, duyệt phạm vi nhận dạng và trade-off chặn nhầm. |
| TR-03 | HIGH | `docs/meetings/decision-log.md:370–378`; `backend/src/main/java/com/pose/backend/security/SecurityConfiguration.java:115–119`; `channel/ChannelWebhookService.java:41–45,255–259` | DEC-33 yêu cầu Messenger thật, nhưng tuyến công khai và normalizeType hiện chỉ cho Telegram/ZALO_SIM; chưa thấy adapter Messenger. Không chứng minh lỗi chạy thực tế hay trạng thái nhánh chưa fetch. | Đối chiếu nhánh Thắng/card AI-08, tích hợp và nghiệm thu webhook/chữ ký/sending; ước 2–5 ngày tùy phần sẵn có. | Có: chốt phạm vi nộp và nghiệm thu kênh. |
| TR-04 | MEDIUM | `frontend/next.config.ts:7–8`; tìm trong `frontend/src`, `next.config.ts`, backend không thấy CSP/frame-ancestors/X-Frame-Options/Referrer-Policy | Không thấy cấu hình chủ động CSP/frame-ancestors/X-Frame-Options/Referrer-Policy trong frontend. Spring Security hoặc reverse proxy có thể thêm header; chưa đo response triển khai thật. | Kiểm header ở reverse proxy; nếu thiếu, thiết kế CSP và frame-ancestors phù hợp Next.js, test response. Ước 0,5–1 ngày. | Có: chốt nơi áp và chính sách CSP. |
| TR-05 | HIGH | `database/data/seed/multisector_v2/credentials.csv:1–37` | 36 bản ghi hash BCrypt demo đang tracked. Không chứng minh đó là mật khẩu hệ thống thật; hash vẫn có thể bị thử offline và không nên tái sử dụng trên môi trường chung. | Xác nhận phạm vi demo, xoay mật khẩu nếu từng dùng ngoài demo; đánh giá loại hash khỏi seed hoặc cấp lại khi dựng môi trường. Ước 0,5–1 ngày. | Có: owner dữ liệu và kế hoạch xoay. |
| TR-06 | LOW | `backend/src/main/resources/application.yml:4–6`; `DatabaseUrlGuard.java:12–19` | Có mật khẩu datasource mặc định cố định dạng placeholder, trong khi URL mặc định rỗng nên cấu hình mặc định không tự kết nối. Nếu chỉ đặt URL mà quên password, cấu hình có thể thử credential mặc định. | Xem xét yêu cầu password qua môi trường hoặc tài liệu hóa ràng buộc theo môi trường. Ước 0,25–0,5 ngày. | Có: chính sách cấu hình local/production. |
| TR-07 | LOW | `.gitignore:1–35`; `git ls-files` và `git status` | Chưa có mẫu ignore tổng quát ZIP/backup/dump/handoff; các file đó hiện untracked, có nguy cơ bị thêm nhầm. | Bổ sung quy tắc ignore phù hợp và kiểm staged files; ước 0,25 ngày. | Có: xác nhận phạm vi ignore. |

## Bí mật: phương pháp và phân loại

Quét `git log -p --all` theo mẫu Telegram/Gemini/Anthropic, PEM, URL PostgreSQL có password và các assignment password/secret; 340.028 dòng thêm được xét. Quét `git grep` với bốn mẫu token/PEM trên bảy ref local/remote đã fetch: 0 dòng khớp. Quét 1.311 đường dẫn tracked/untracked không bị Git ignore; 276 file nhị phân hoặc trên 5 MB bỏ qua ở lượt working tree. Kết quả lịch sử có 7 assignment secret dạng base64, 6 password và 1 URL theo bộ regex đầu; quét cấu hình lịch sử bổ sung 48 vị trí/nhóm, chủ yếu biến, placeholder và giá trị không phải secret. Không in toàn bộ giá trị.

| Phân loại | Vị trí và dạng đã che | Lý do |
|---|---|---|
| Giá trị test | `FoundationTestSupport.java:38`, `DemoAccountAcceptanceTest.java:34`, `RestoredV2SmokeTest.java:29`, `RestoredDashboardSmokeTest.java:28`, `RestoredWorkflowSmokeTest.java:15`, `AiEvaluationCommandTest.java:20`; JWT test `MDEy***` | Nằm trong `src/test`, hằng kiểm thử; không có bằng chứng là JWT dùng chung. Tương ứng các commit 2ae871f65a03, 573f3a1f47a3, 53a42f1e5de3, 4af7631c0a17, 4a013196739b, 16bdc8819b50; bản lịch sử AuthIntegrationTest commit 5a48e45f10ea cũng là fixture. |
| Giá trị test | `frontend/tests/bff.test.ts:42,56,62,68,73`; password `synt***`; lịch sử 65187036a1c1, dda03a3394a0 | Fixture kiểm BFF, không phải credential hệ thống được xác thực. |
| Placeholder | `docs/testing/task5-runbook.md:8`, commit 933f3c3f68db; thành phần URL `YOUR***` | Chuỗi hướng dẫn thay thế, không phải URL credential thực. |
| Dương tính giả | `scripts/e2e-env.ps1` commit ee7a695a949d; chuỗi `) -W***`; `scripts/w17-perf-bench.ps1` commits 6795dae8a5b2/8579fb677277 | Regex bắt biểu thức, tên biến và tham chiếu; script sinh ngẫu nhiên trong process, không phải giá trị bí mật cố định được xác minh. |
| Dương tính giả / placeholder | `database/scripts/run_w15_v14_to_v15_rehearsal.ps1` commit d25c49979417, `load_w12_w13_integration_w13.ps1` f80dd229e54f; `backend/src/main/resources/application.yml` commits 720ccc3ca278, 02711ae803a8, 5a48e45f10ea, d4585aa9f58f, ea1b7663f1d8 | Tên hàm/biến, biểu thức môi trường, số thời gian/giới hạn hoặc mặc định local; không chứng minh secret thật. Tham chiếu `pose***` là cấu hình mặc định, xem TR-06. |

Các mẫu không thể phát hiện mọi hình thức khóa, chuỗi chia nhỏ, tệp nhị phân, file ignored hoặc secret chưa từng commit. Chưa dùng công cụ chuyên dụng và chưa xác thực khóa bằng mạng. Tìm file `.env*` trong workspace, loại node_modules/build/target và Git metadata, chỉ thấy file ví dụ; không có `.env` chứa giá trị được theo dõi; chỉ `frontend/.env.example` được theo dõi. `credentials.csv` chứa hash demo được nêu ở TR-05. Không phát hiện ZIP/backup/dump/handoff đang tracked bằng các glob yêu cầu.

Email trong cột email/normalized_email của `users.csv`, `customers.csv`, `leads.csv` thuộc miền ví dụ được dành riêng; 50.000 giá trị email Lead/Customer đếm cả cột chuẩn hóa, và 72 giá trị user. Có 50.000 giá trị phone Lead/Customer tính cả cột chuẩn hóa; chỉ từ định dạng không thể chứng minh số không thuộc người thật. Chưa kiểm toàn bộ text tự do hoặc từng screenshot.

Các file nhị phân tracked > 1 MiB: `docs/SRS POSE.docx` (2.790.240 byte); các PNG trong `docs/testing/assets/frontend-landing-dot3-2026-10-13/`: `concept-b-zoom-200.png` (1.338.802), `concept-b-zoom-400.png` (3.011.435), `landing-v2-desktop.png` (1.440.217); và trong `frontend-landing-dot3-2026-10-14/`: `final-desktop-motion.png` (1.572.555), `final-desktop-reduced.png` (1.573.102), `review-desktop-motion.png` (1.496.391), `review-desktop-reduced.png` (1.640.834). Chưa kiểm trực quan mọi ảnh để loại khả năng lộ nội dung.

## Kiến trúc, cấu hình và AI

- `SecurityConfiguration.java:115–119`: chỉ login/refresh và POST webhook Telegram/ZALO_SIM công khai; `/api/v1/**` cần xác thực, còn lại deny. Không thấy actuator/health public hay H2 console trong cấu hình mã chính. Thiếu URL database bị `DatabaseUrlGuard` từ chối; JWT secret mặc định rỗng, decoder yêu cầu ít nhất 32 byte.
- AI mặc định tắt, provider mock và key rỗng (`application.yml:27–30`); `AiGateway.java:61–110` có kiểm quyền, build context, redaction, budget và safety filter; budget là kiểm tra mềm. `AiInvocationWriter.java:54–61` ghi mã error_detail; `V18__ai_invocation_error_detail_reasons.sql:3–20` ràng buộc danh mục, không lưu prompt thô. Bộ lọc không bảo đảm chặn mọi prompt injection; chưa kiểm model thật.
- `ConversationAccessScope.java:22–40` chặn Data Staff kể cả kiêm role khi đọc hội thoại; lỗi thiếu predicate tương ứng ở signal nêu TR-01. `roles-authorization-v1.md:40,85` không cấp Opportunity cho Care; đây là ma trận, chưa đối chiếu database đang triển khai. `AppSidebar.tsx:6,10` và `Overview.tsx:5,37` dùng `implementedNavigation`.
- `ChannelWebhookService.java:145–175` đối chiếu secret bằng `MessageDigest.isEqual`, suy organization từ account; `:49–80` dùng khóa duy nhất/idempotency. Chưa thử replay hoặc kết nối kênh thật.
- Không tìm thấy cấu hình CORS ứng dụng trong nguồn đã rà; frontend dùng BFF cùng origin. Chưa xác minh CORS/proxy của môi trường triển khai.
- BFF chỉ chuyển tiếp header dựng lại trong `frontend/src/lib/server/backend.ts:10–13`; cookie HttpOnly, SameSite Strict, Secure trong production (`session-response.ts:8–15`); sessionStorage chỉ thấy lưu ID/thông báo điều hướng, không thấy access/refresh token. Không thấy `NEXT_PUBLIC_` trong `frontend/src`; chưa kiểm mọi artefact build/runtime.
- Theo W17-05, handler `ApiExceptionHandler.java:75–85,121–133` chỉ log lớp/SQLSTATE/tên constraint đã lọc, không stack trace hay message. Các log AI đã rà không chủ ý in prompt/tin/token; `GeminiProvider.java:148` ghi trường finishReason do provider trả về, nên cần giữ giả định provider tin cậy hoặc ràng buộc enum khi harden. Chưa kiểm log thư viện bên thứ ba/cấu hình deploy.
- Chưa thấy đường provider tự gửi tin: `AiGateway` ghi suggestion; gửi tin ở `ConversationController.java:42–45` qua thao tác riêng. Đây là rà tĩnh, không chứng minh mọi lỗi logic không tồn tại.

## Phụ thuộc

`npm audit --omit=dev --json` chạy ngày 26/11: 0 lỗ hổng, gồm 0 high/critical; 58 production dependencies, không chạy audit fix. Kết quả theo advisory registry tại thời điểm chạy, không bao gồm dev dependencies. Maven dependency tree offline: Spring Boot 3.5.16 (`backend/pom.xml:9–10`), PostgreSQL JDBC 42.7.11, Spring Security Crypto/BCrypt 6.5.11; encoder BCrypt cost 12 (`SecurityConfiguration.java:94–96`). JWT dùng Spring Security/Nimbus, không thấy dependency jjwt trong cây lọc. Anthropic SDK 3.2.0 (`backend/pom.xml:26–28`). Không đánh giá CVE backend đầy đủ.

## Ma trận endpoint backend

Bảng liệt kê các annotation HTTP trong controller production (103 dòng, gồm webhook smoke chỉ bật profile riêng). Quyền/scope là kết quả rà tĩnh theo controller/service, không phải chứng nhận từng nhánh truy vấn; TR-01 đã được sửa theo DEC-41; kết quả kiểm chứng bổ sung ở phần cập nhật. Các endpoint công khai, endpoint chỉ cần phiên và trường hợp self được đánh dấu rõ; bảng permission toàn hệ thống là danh mục dùng chung, không phải dữ liệu theo organization.

| Method | Đường dẫn | Quyền/điều kiện | Scope / giới hạn | Bằng chứng |
|---|---|---|---|---|
| GET | `/api/v1/ai/status` | ai.assist.use | Tenant; suggestion theo người tạo và scope hồ sơ; metrics tổng hợp | `AiManagementController.java:15` |
| GET | `/api/v1/ai/suggestions` | ai.assist.use | Tenant; suggestion theo người tạo và scope hồ sơ; metrics tổng hợp | `AiManagementController.java:16` |
| POST | `/api/v1/ai/suggestions/{id}/accept` | ai.assist.use | Tenant; suggestion theo người tạo và scope hồ sơ; metrics tổng hợp | `AiManagementController.java:17` |
| POST | `/api/v1/ai/suggestions/{id}/reject` | ai.assist.use | Tenant; suggestion theo người tạo và scope hồ sơ; metrics tổng hợp | `AiManagementController.java:18` |
| GET | `/api/v1/ai/metrics` | ai.metrics.read | Tenant; suggestion theo người tạo và scope hồ sơ; metrics tổng hợp | `AiManagementController.java:19` |
| GET | `/api/v1/ai/signals` | conversation.read + điều kiện AI/hồ sơ | Tenant, scope hồ sơ và hội thoại theo DEC-41; xem TR-01 | `CustomerSignalController.java:15` |
| GET | `/api/v1/ai/signals/messages` | ai.signal.review + conversation.read | Tenant, scope hồ sơ và hội thoại theo DEC-41; xem TR-01 | `CustomerSignalController.java:16` |
| POST | `/api/v1/ai/signals` | ai.signal.review + conversation.read | Tenant, scope hồ sơ và hội thoại theo DEC-41; xem TR-01 | `CustomerSignalController.java:17` |
| POST | `/api/v1/ai/signals/extract` | ai.assist.use + conversation.read | Tenant, scope hồ sơ và hội thoại theo DEC-41; xem TR-01 | `CustomerSignalController.java:18` |
| POST | `/api/v1/ai/signals/{id}/{action:accept|edit|reject}` | ai.signal.review + conversation.read | Tenant, scope hồ sơ và hội thoại theo DEC-41; xem TR-01 | `CustomerSignalController.java:24` |
| GET | `/api/v1/audit` | audit.read | Admin tổ chức hoặc Manager team | `AuditQueryController.java:21` |
| GET | `/api/v1/audit/{id}` | audit.read | Admin tổ chức hoặc Manager team | `AuditQueryController.java:31` |
| POST | `/api/v1/auth/login` | Công khai: xác thực đăng nhập/refresh | Tenant theo thông tin đăng nhập/phiên; không scope bản ghi | `AuthController.java:43` |
| POST | `/api/v1/auth/refresh` | Công khai: xác thực đăng nhập/refresh | Tenant theo thông tin đăng nhập/phiên; không scope bản ghi | `AuthController.java:48` |
| POST | `/api/v1/auth/logout` | Phiên hợp lệ | Tenant theo thông tin đăng nhập/phiên; không scope bản ghi | `AuthController.java:53` |
| GET | `/api/v1/auth/me` | Phiên hợp lệ | Tenant theo thông tin đăng nhập/phiên; không scope bản ghi | `AuthController.java:60` |
| GET | `/api/v1/channels/accounts` | channel.manage + Admin | Tổ chức của actor | `ChannelAccountController.java:23` |
| POST | `/api/v1/channels/accounts` | channel.manage + Admin | Tổ chức của actor | `ChannelAccountController.java:28` |
| PATCH | `/api/v1/channels/accounts/{id}` | channel.manage + Admin | Tổ chức của actor | `ChannelAccountController.java:34` |
| POST | `/api/v1/channels/{type}/webhook` | Công khai; xác thực secret webhook | Tenant suy ra từ tài khoản kênh; smoke chỉ profile riêng | `ChannelWebhookController.java:34` |
| POST | `/api/v1/channels/telegram/webhook` | Công khai; xác thực secret webhook | Tenant suy ra từ tài khoản kênh; smoke chỉ profile riêng | `TelegramSmokeWebhookController.java:49` |
| GET | `/api/v1/conversations` | conversation.read | Team/được giao; tenant; chặn Data Staff | `ConversationController.java:23` |
| GET | `/api/v1/conversations/{id}/messages` | conversation.read | Team/được giao; tenant; chặn Data Staff | `ConversationController.java:33` |
| POST | `/api/v1/conversations/{id}/messages` | conversation.read + conversation.reply | Hội thoại được phép đọc; tenant | `ConversationController.java:42` |
| POST | `/api/v1/conversations/{id}/link` | conversation.read + quyền gắn; quyền đọc hồ sơ | Hội thoại và hồ sơ; tenant | `ConversationController.java:48` |
| POST | `/api/v1/conversations/{id}/lead` | conversation.read + lead.write; điều kiện gắn hồ sơ | Hội thoại và Lead; tenant | `ConversationController.java:54` |
| GET | `/api/v1/conversations/{id}/assignees` | conversation.assign + conversation.read + Manager | Team quản lý của kênh; tenant | `ConversationController.java:60` |
| POST | `/api/v1/conversations/{id}/assign` | conversation.assign + conversation.read + Manager | Team quản lý của kênh; tenant | `ConversationController.java:65` |
| POST | `/api/v1/ai/copilot/customers/{id}/summary` | ai.assist.use + customer_360.read | Scope hội thoại/hồ sơ; tenant; chỉ người tạo | `CopilotController.java:20` |
| POST | `/api/v1/ai/copilot/customers/{id}/handover-brief` | ai.assist.use + customer_360.read | Scope hội thoại/hồ sơ; tenant; chỉ người tạo | `CopilotController.java:26` |
| POST | `/api/v1/ai/copilot/conversations/{id}/reply-draft` | ai.assist.use + conversation.reply | Scope hội thoại/hồ sơ; tenant; chỉ người tạo | `CopilotController.java:32` |
| GET | `/api/v1/customers` | customer.read | Scope Customer/Offering; tenant | `CustomerController.java:17` |
| GET | `/api/v1/customers/owner-candidates` | customer.read | Scope Customer/Offering; tenant | `CustomerController.java:21` |
| GET | `/api/v1/customers/owners` | customer.read | Scope Customer/Offering; tenant | `CustomerController.java:25` |
| GET | `/api/v1/customers/{id}` | customer.read | Scope Customer/Offering; tenant | `CustomerController.java:26` |
| POST | `/api/v1/customers` | customer.write | Scope Customer/Offering; tenant | `CustomerController.java:27` |
| PATCH | `/api/v1/customers/{id}` | customer.write | Scope Customer/Offering; tenant | `CustomerController.java:28` |
| POST | `/api/v1/customers/{id}/reassign` | customer.write | Scope Customer/Offering; tenant | `CustomerController.java:29` |
| GET | `/api/v1/customers/{id}/360` | customer_360.read | Tổ chức; profile theo scope Customer; đối soát tổng hợp | `Customer360Controller.java:16` |
| GET | `/api/v1/customer-360/reconciliation` | customer_360.read + Admin/Data Staff | Tổ chức; profile theo scope Customer; đối soát tổng hợp | `Customer360Controller.java:20` |
| GET | `/api/v1/dashboard/kpis` | dashboard.read | Phạm vi KPI theo role; tenant | `DashboardController.java:18` |
| GET | `/api/v1/dashboard/today` | dashboard.read | Phạm vi KPI theo role; tenant | `DashboardController.java:22` |
| GET | `/api/v1/users` | identity.user.read | User/team/tenant | `IdentityController.java:17` |
| GET | `/api/v1/users/{id}` | identity.user.read hoặc self | User/team/tenant | `IdentityController.java:20` |
| POST | `/api/v1/users` | identity.user.manage + identity.role.manage + Admin | User/team/tenant | `IdentityController.java:21` |
| PATCH | `/api/v1/users/{id}` | identity.user.manage; gán role thêm identity.role.manage | User/team/tenant | `IdentityController.java:22` |
| PUT | `/api/v1/users/{id}/roles` | identity.role.manage + Admin | Tenant cho role; danh mục permission toàn hệ thống | `IdentityController.java:23` |
| GET | `/api/v1/roles` | Phiên hợp lệ (không permission riêng) | Danh sách role ACTIVE trong tenant | `IdentityController.java:24` |
| GET | `/api/v1/permissions` | identity.role.manage + Admin | Tenant cho role; danh mục permission toàn hệ thống | `IdentityController.java:25` |
| GET | `/api/v1/roles/{code}/permissions` | identity.role.manage + Admin | Tenant cho role; danh mục permission toàn hệ thống | `IdentityController.java:26` |
| PUT | `/api/v1/roles/{code}/permissions` | identity.role.manage + Admin | Tenant cho role; danh mục permission toàn hệ thống | `IdentityController.java:27` |
| GET | `/api/v1/interactions` | interaction.read | Scope subject, visibility, tenant; metadata Data Staff | `InteractionController.java:23` |
| GET | `/api/v1/interactions/{id}` | interaction.read | Scope subject, visibility, tenant; metadata Data Staff | `InteractionController.java:34` |
| POST | `/api/v1/interactions` | interaction.write | Scope subject, visibility, tenant; metadata Data Staff | `InteractionController.java:39` |
| PATCH | `/api/v1/interactions/{id}` | interaction.write | Scope subject, visibility, tenant; metadata Data Staff | `InteractionController.java:44` |
| GET | `/api/v1/leads` | lead.read | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:17` |
| GET | `/api/v1/leads/owner-candidates` | lead.read | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:21` |
| GET | `/api/v1/leads/owners` | lead.read | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:25` |
| GET | `/api/v1/leads/{id}` | lead.read | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:26` |
| POST | `/api/v1/leads` | lead.write | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:27` |
| PATCH | `/api/v1/leads/{id}` | lead.write | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:28` |
| POST | `/api/v1/leads/{id}/qualify` | lead.write | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:29` |
| POST | `/api/v1/leads/{id}/disqualify` | lead.write | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:30` |
| POST | `/api/v1/leads/{id}/convert` | lead.write + customer.write | Scope Lead, Offering và tenant; chuyển đổi thêm scope Customer | `LeadController.java:31` |
| GET | `/api/v1/offerings` | offering.read hoặc offering.manage | Assignment/team/tenant theo role | `OfferingController.java:23` |
| GET | `/api/v1/offerings/categories` | offering.read hoặc offering.manage | Assignment/team/tenant theo role | `OfferingController.java:35` |
| GET | `/api/v1/offerings/{id}` | offering.read hoặc offering.manage | Assignment/team/tenant theo role | `OfferingController.java:40` |
| POST | `/api/v1/offerings` | offering.manage | Assignment/team/tenant theo role | `OfferingController.java:45` |
| PUT | `/api/v1/offerings/{id}` | offering.manage | Assignment/team/tenant theo role | `OfferingController.java:50` |
| POST | `/api/v1/offerings/{id}/activate` | offering.manage | Assignment/team/tenant theo role | `OfferingController.java:55` |
| POST | `/api/v1/offerings/{id}/deactivate` | offering.manage | Assignment/team/tenant theo role | `OfferingController.java:60` |
| GET | `/api/v1/opportunities` | opportunity.read | Scope Opportunity và tenant | `OpportunityController.java:17` |
| GET | `/api/v1/opportunities/owners` | opportunity.read | Scope Opportunity và tenant | `OpportunityController.java:22` |
| GET | `/api/v1/opportunities/owner-candidates` | opportunity.read | Scope Opportunity và tenant | `OpportunityController.java:23` |
| GET | `/api/v1/opportunities/{id}` | opportunity.read | Scope Opportunity và tenant | `OpportunityController.java:28` |
| POST | `/api/v1/opportunities` | opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:29` |
| PATCH | `/api/v1/opportunities/{id}` | opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:30` |
| POST | `/api/v1/opportunities/{id}/win` | opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:31` |
| POST | `/api/v1/opportunities/{id}/lose` | opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:32` |
| POST | `/api/v1/opportunities/{id}/cancel` | opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:33` |
| POST | `/api/v1/opportunities/{id}/reopen` | opportunity.reopen + opportunity.write | Scope Opportunity và tenant | `OpportunityController.java:34` |
| GET | `/api/v1/organization` | Phiên hợp lệ (không permission riêng) | Tổ chức actor | `OrganizationController.java:19` |
| PATCH | `/api/v1/organization` | organization.team.manage + Admin | Tổ chức actor | `OrganizationController.java:24` |
| GET | `/api/v1/sales-assignments` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:23` |
| GET | `/api/v1/sales-assignments/candidates` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:37` |
| GET | `/api/v1/sales-assignments/{id}` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:42` |
| GET | `/api/v1/sales-assignments/{id}/open-work` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:47` |
| POST | `/api/v1/sales-assignments` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:52` |
| PATCH | `/api/v1/sales-assignments/{id}` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:57` |
| POST | `/api/v1/sales-assignments/{id}/revoke` | sales_assignment.manage + Manager | Team/tenant | `SalesAssignmentController.java:62` |
| GET | `/api/v1/tasks` | task.manage | Scope task/subject, tenant | `TaskController.java:23` |
| GET | `/api/v1/tasks/{id}` | task.manage | Scope task/subject, tenant | `TaskController.java:34` |
| POST | `/api/v1/tasks` | task.manage | Scope task/subject, tenant | `TaskController.java:39` |
| PATCH | `/api/v1/tasks/{id}` | task.manage | Scope task/subject, tenant | `TaskController.java:44` |
| POST | `/api/v1/tasks/{id}/assign` | task.manage | Scope task/subject, tenant | `TaskController.java:49` |
| POST | `/api/v1/tasks/{id}/start` | task.manage | Scope task/subject, tenant | `TaskController.java:54` |
| POST | `/api/v1/tasks/{id}/complete` | task.manage | Scope task/subject, tenant | `TaskController.java:59` |
| POST | `/api/v1/tasks/{id}/cancel` | task.manage | Scope task/subject, tenant | `TaskController.java:64` |
| GET | `/api/v1/teams` | Scope team theo actor; xem TeamService | Team/tenant | `TeamController.java:16` |
| GET | `/api/v1/teams/{id}` | Scope team theo actor; xem TeamService | Team/tenant | `TeamController.java:19` |
| POST | `/api/v1/teams` | organization.team.manage | Team/tenant | `TeamController.java:20` |
| PATCH | `/api/v1/teams/{id}` | organization.team.manage | Team/tenant | `TeamController.java:21` |
| PUT | `/api/v1/teams/{id}/members` | organization.team.manage | Team/tenant | `TeamController.java:22` |

## Đã kiểm, không phát hiện vấn đề trong phạm vi tĩnh

- Bảy ref được fetch không khớp mẫu token Telegram/Gemini/Anthropic hoặc PEM có độ dài chỉ định. Những mẫu test/placeholder được phân loại ở trên; không có bằng chứng xác nhận secret thật qua kiểm tra này.
- Không thấy token phiên trong localStorage/sessionStorage, không thấy `NEXT_PUBLIC_` trong mã frontend và không thấy log ứng dụng cố ý ghi prompt/token; các giới hạn nêu ở trên vẫn áp dụng.
- Webhook Telegram/ZALO_SIM có so sánh secret và idempotency trong mã; các đường hội thoại chính có tenant và scope. Không suy rộng kết luận đó sang API signal (TR-01).

## Chưa kiểm / giới hạn

Chưa chạy kiểm động quyền/cross-tenant hoặc test hồi quy, chưa thử nhận diện trên provider thật, Telegram/Messenger, Supabase hay production; không kết nối cổng 5432. Chưa xác minh header tại proxy/CDN, khả năng khai thác TR-01 bằng request thực, hay độ giả của mọi số điện thoại. Không OCR/đọc toàn bộ ảnh, file nhị phân, ignored/untracked bị Git loại và các file lớn ở lượt scan working tree. Cần reviewer đối chiếu từng permission/scope trong ma trận với test âm, đặc biệt endpoint candidate, link và signal; phần role/permission chỉ cần phiên được đánh dấu thay vì mặc định coi là lỗi. Không sửa code, seed, cấu hình hay migration; không chạy audit fix.
