# W16-D02 - KPI Dictionary E01-E05

## Trạng thái và phạm vi

Tài liệu này là supplement Data cho năm KPI giá trị và rò rỉ của
`GET /api/v1/dashboard/kpis`. Nó bổ sung, không sửa ngầm, W09-01/W09-03:
W09-01 vẫn là nguồn lịch sử cho A01-D02; định nghĩa E01-E05 trong tài liệu
này được chốt theo DEC-17, DEC-21 và DEC-26.

Baseline Data: `d33dd5dc801e2d64dc1972af0703faf5d9b72a08` (`origin/Nhi`).
Tham chiếu implementation/contract chỉ đọc: `origin/Tài`
`78e4fe48e7a3f84e56cf608ab318796025051adc`; tham chiếu channel:
`origin/Thắng` `c9bf14e907cc8933977f0be31946e12211ef3487`.

Tài liệu này không là bằng chứng runtime, không thay thế SQL đối soát độc lập
W16-D04-D06, và không xác nhận dữ liệu demo đã có giá trị khác không. Mọi phép
so sánh API/SQL sau này phải dùng cùng actor, tenant, `asOf`, `start`, `end`,
`timezone`, `ownerUserId`, metric filter và cấu hình ngưỡng.

## Quy ước chung

- Tenant/grain gốc luôn là `organization_id`. Join khác bảng bắt buộc kèm
  `organization_id` và ID nghiệp vụ tương ứng.
- API cần `dashboard.read`, lấy tenant từ session, không nhận
  `organizationId` từ client. `start` inclusive, `end` exclusive; tối đa 366
  ngày; mặc định là 30 ngày kết thúc tại `asOf`. Instant được tính bằng
  `TIMESTAMPTZ`; `timezone` mặc định `Asia/Ho_Chi_Minh` chỉ định cách biểu diễn
  kỳ.
- `periodOrAsOf` là `asOf`; `generatedAt` không phải khóa so sánh giữa hai lần
  chạy độc lập. `sourceSql` phải là `DEC-21:E01` ... `DEC-21:E03`,
  `DEC-26:E04`, `DEC-21:E05`.
- Không làm tròn raw numeric trước reconciliation. Tỷ lệ E05 là 0-1; UI chỉ
  nhân 100 khi định dạng phần trăm.
- `NOT_APPLICABLE` kèm `OUTSIDE_ROLE_SCOPE` có `value`, `numerator` và
  `denominator` là null. Thiếu `dashboard.read` là `403 FORBIDDEN_PERMISSION`;
  `ownerUserId` ngoài tenant/scope là `403 FORBIDDEN_SCOPE`; input sai là
  `400 VALIDATION_ERROR`.
- Các điều kiện Interaction của E01-E03 dùng scope đọc Interaction của chính
  actor. Vì thế Manager có thể thấy Opportunity E02 mà không thấy Interaction
  liên quan; kết quả E02 của Manager có thể khác Admin theo DEC-21 D3/D5.

## Ma trận KPI

| ID / nhãn VI-EN | Mục đích và công thức | Grain, nguồn và join bắt buộc | Thời gian, filter và owner | Output / availability | RBAC và giới hạn |
|---|---|---|---|---|---|
| `E01_OVERDUE_LEAD_RESPONSE` - Lead quá hạn phản hồi / Overdue Lead Response | Đếm Lead đang mở chưa có Interaction sau SLA. `count(leads.id)` với `status IN ('NEW','QUALIFIED')`, `archived_at IS NULL`, `created_at <= asOf - SLA`, và không tồn tại Interaction visible có cùng tenant, `lead_id = leads.id`, `occurred_at <= asOf`. | org snapshot; `leads(id, organization_id, owner_user_id, status, archived_at, created_at)`; `interactions(organization_id, lead_id, occurred_at)`; scope predicate trên Interaction là một phần của điều kiện phủ định. | Snapshot tại `asOf`. SLA là `POSE_KPI_LEAD_RESPONSE_SLA_HOURS`, mặc định 24 giờ; implementation Tài chỉ nhận 1..876000 giờ. `ownerUserId` lọc `leads.owner_user_id` sau scope. Interaction tương lai không loại Lead; Interaction đúng hoặc trước `asOf` loại Lead. | `unit=count`; `dimensions={}`; numerator/denominator null. Count 0 là `ZERO`; dương là `AVAILABLE_SNAPSHOT`. | Admin/Data Staff tổng tổ chức; Manager/Sales theo scope Lead và Interaction cùng quyền đọc; Care-only không áp dụng. Không đếm archive, CONVERTED hoặc DISQUALIFIED. Đây là chỉ báo chưa phản hồi, không phải SLA service-level đã hoàn tất. |
| `E02_UNATTENDED_OPPORTUNITY_VALUE` - Giá trị cơ hội chưa được chăm sóc / Unattended Opportunity Value | Tổng giá trị tiềm năng của Opportunity mở không có Interaction visible trong cửa sổ rảnh. Với mỗi currency: `sum(coalesce(expected_value, 0))`; numerator là `count(*)`. Eligible stage: `NEW`, `QUALIFIED`, `PROPOSAL`. | org x `currency_code`; `opportunities(id, organization_id, owner_user_id, customer_id, lead_id, stage, expected_value, currency_code)`; left join tenant-safe tới `customers(id, organization_id, archived_at)` và `leads(id, organization_id, archived_at)`; anti-join `interactions(organization_id, opportunity_id, customer_id, lead_id, occurred_at)`. | Cửa sổ Interaction là mở ở đầu: `(asOf - idleDays, asOf]`. Loại Opportunity nếu Customer hoặc Lead liên kết đã archive; Opportunity không gắn hồ sơ vẫn hợp lệ. `ownerUserId` lọc `opportunities.owner_user_id` sau scope. Ngưỡng `POSE_KPI_OPPORTUNITY_IDLE_DAYS`, mặc định 14 ngày; implementation Tài chỉ nhận 1..36500 ngày. Interaction đúng mốc dưới không loại; sau mốc dưới và tại `asOf` loại. | `unit=currency`; `dimensions.currency` là `currency_code`; value là tổng theo currency, numerator là số Opportunity, denominator null. Giá trị expected null đóng góp 0 nhưng Opportunity vẫn tăng numerator. Không có row trả một metric `dimensions={}`, value/numerator 0, `ZERO`. | Admin/Data Staff tổng tổ chức; Manager/Sales theo scope Opportunity và Interaction visible; Care-only không áp dụng. Không quy đổi tiền tệ, không thêm minimum age, không diễn giải là doanh thu, loss thực tế, RFM monetary hoặc CLV. |
| `E03_UNCONTACTED_AFTER_HANDOVER` - Khách hàng sau bàn giao chưa liên hệ / Uncontacted After Handover | Trong Customer hợp lệ, lấy bàn giao SALES APPROVED mới nhất mỗi Customer trong kỳ, rồi đếm Customer chưa có Interaction visible do đúng target ghi từ lúc duyệt đến `asOf`. `value = count(latest eligible handover without target contact)`; denominator là số Customer có latest eligible handover. | org snapshot trong period; `handover_requests(id, organization_id, customer_id, handover_type, status, target_user_id, reviewed_at)`; `customers(id, organization_id, archived_at)`; `interactions(organization_id, customer_id, recorded_by_user_id, occurred_at)`. Latest được xác định bằng `row_number() over (partition by customer_id order by reviewed_at desc, id desc)`. | Handover phải `handover_type='SALES'`, `status='APPROVED'`, `reviewed_at >= start AND reviewed_at < end`; Customer `archived_at IS NULL`. Contact chỉ hợp lệ khi `recorded_by_user_id = target_user_id`, `occurred_at >= reviewed_at AND occurred_at <= asOf`, và nằm trong Interaction scope. `ownerUserId` lọc `target_user_id` sau scope. SYSTEM Interaction không phải contact của target. | `unit=count`; `dimensions={}`; numerator null; denominator là eligible Customer/handover latest. Denominator 0: value null, availability `NO_DATA_IN_PERIOD`, reason null. Denominator dương: 0 là `ZERO`, dương là `AVAILABLE_SNAPSHOT`. | Admin/Data Staff tổng tổ chức; Manager/Sales theo Customer và Interaction scope; Care-only không áp dụng. Không thêm điều kiện Customer hiện vẫn thuộc target cho KPI: điều kiện đó chỉ thuộc nhóm `HANDOVER_NOT_CONTACTED` của Today. Kỳ nằm sau `asOf` phải được ghi nhận khi D07, không tự thêm filter không có trong contract. |
| `E04_FIRST_MESSAGE_RESPONSE_TIME` - Thời gian phản hồi tin nhắn đầu tiên / First Message Response Time | Trung vị giây đồng hồ từ INBOUND đầu tiên đến OUTBOUND thành công đầu tiên do user gửi, theo kênh. Với conversation eligible, lấy `min(INBOUND.occurred_at)` trên toàn bộ history trước, rồi chọn nếu inbound đó thuộc kỳ. Reply là `min(OUTBOUND.occurred_at)` với `sent_by_user_id IS NOT NULL`, `delivery_status='SENT'`, `occurred_at >= first_inbound` và `occurred_at <= asOf`. Value là `PERCENTILE_CONT(0.5)` của các reply hợp lệ. | org x `channel_type`; `conversations(id, organization_id, channel_account_id, assigned_user_id)` join `channel_accounts(id, organization_id, channel_type, team_id, status)`; `conversation_messages(organization_id, conversation_id, direction, sent_by_user_id, delivery_status, occurred_at)`. | Chọn conversation khi first inbound `>= start`, `< end`, `<= asOf`; reply không trước inbound và không sau `asOf`. `ownerUserId` lọc `conversations.assigned_user_id` hiện tại, không dựng lịch sử phân công. | `unit=seconds`; `dimensions.channelType`; numerator = replied, denominator = selected conversations. Không có conversation trong scope/kỳ: một metric `dimensions={}`, value null, 0/0, `NO_DATA_IN_PERIOD`. Có conversation theo kênh nhưng không reply: value null, 0/total, `NOT_AVAILABLE_ZERO_DENOMINATOR`. Median đúng 0 là `ZERO`; dương là `AVAILABLE`. | Admin/Data Staff tổng tổ chức. Manager cần role-level `conversation.read`, thấy account team active do mình quản lý hoặc conversation giao cho mình. Sales/Care cần role-level `conversation.read`, chỉ thấy conversation giao cho mình. Multiple roles lấy union nhưng không đếm trùng. Không còn scope conversation hợp lệ: `NOT_APPLICABLE`, `OUTSIDE_ROLE_SCOPE`. Chưa trừ giờ nghỉ, không dùng Interaction thay message, không phải mean, và không theo historical assignment. |
| `E05_AI_SUGGESTION_ACCEPTANCE_RATE` - Tỷ lệ gợi ý AI được chấp nhận / AI Suggestion Acceptance Rate | Current-contract: theo `kind`, `(count(ACCEPTED) + count(EDITED)) / count(ACCEPTED, EDITED, REJECTED)` với các suggestion đã review. | org x `kind`; `ai_suggestions(id, organization_id, invocation_id, kind, status, reviewed_at)` join `ai_invocations(id, organization_id, actor_user_id)` bằng cả tenant và `invocation_id`. | Chỉ `reviewed_at >= start AND reviewed_at < end`, `status IN ('ACCEPTED','EDITED','REJECTED')`. `ownerUserId` lọc `ai_invocations.actor_user_id`. Manager scope gồm actor là bản thân hoặc member active của team active do Manager quản lý, đánh giá theo runtime clock của backend, không phải `asOf`. | `unit=ratio`; `dimensions.kind`; numerator = ACCEPTED + EDITED; denominator = all three reviewed states; raw ratio 0-1. Không có reviewed suggestion trong scope/kỳ: `dimensions={}`, value null, 0/0, `NOT_AVAILABLE_ZERO_DENOMINATOR`. Denominator dương và numerator 0: `ZERO`; positive ratio: `AVAILABLE`. | Admin/Data Staff tổng tổ chức; Manager own + active managed-team actors; Sales own; Care-only không áp dụng. Không trả content/evidence suggestion. Đây là tỷ lệ quyết định review của `ai_suggestions`, không phải accuracy, F1, coverage, kappa, provider quality hay tỷ lệ AI-07 signal. |

## Nguồn schema và migration

- Core E01-E03: baseline V1 có `leads`, `opportunities`, `customers`,
  `handover_requests`, `interactions`, các cột tenant/time/status nêu trong
  bảng; V9-V11 bổ sung profile/integrity nhưng không đổi công thức E01-E03.
- E04: V13 tạo `channel_accounts`, `conversations`,
  `conversation_messages`; V14 bổ sung ownership theo team/default assignee và
  actor SYSTEM cho Interaction/Task. E04 chỉ dùng conversation/message facts,
  không dùng Interaction làm thay thế.
- E05: nguồn hiện tại là `ai_suggestions` và `ai_invocations` trên implementation
  Tài pinned. V15 `customer_signals` là AI-07 và không thuộc current-contract
  E05.

## E05, AI-07 và W15: ranh giới bắt buộc

`E05_AI_SUGGESTION_ACCEPTANCE_RATE` hiện đo AI-06 suggestion review theo
`ai_suggestions`, không đo AI-07 customer signal review theo `customer_signals`.
Không union hai bảng, không đưa `HUMAN`, `PROPOSED`, `EXPIRED`, raw prediction,
gold, missing prediction, kappa hoặc F1 vào E05.

W15 evaluation chỉ là dataset đánh giá. Tại baseline `d33dd5d`, reviewed-decision
comparison AI-07 vẫn pending/not run; raw export có 386 signal `PROPOSED` và
không tạo reviewed decision đủ điều kiện. `FORBIDDEN_PERMISSION` trên W15 review
flow vẫn chưa có root cause/actor được Tài xác nhận. Các trạng thái này không
chặn D02 hoặc current-contract E05, nhưng chặn mọi claim rằng E05 đã phản ánh
AI-07.

**Pending Tài confirmation (W16-Q03):** E05 tiếp tục AI-06-only như API/repository
hiện hành, hoặc cần extension AI-07 đã được phê duyệt riêng. Nếu extension được
duyệt, phải có contract mới về grain, eligibility, status/source, time,
actor/team scope, kind, deduplication, output/availability và versioning; Data
không tự mở rộng công thức.

## Ranh giới với Việc hôm nay

`GET /api/v1/dashboard/today` dùng cùng logic nghiệp vụ E01-E03 để ưu tiên
`LEAD_RESPONSE_OVERDUE`, `HANDOVER_NOT_CONTACTED`, `IDLE_OPPORTUNITY`, nhưng là
work scope và ranking endpoint riêng. Thứ tự toàn endpoint là
`OVERDUE_TASK`, `LEAD_RESPONSE_OVERDUE`, `HANDOVER_NOT_CONTACTED`,
`IDLE_OPPORTUNITY`, `TASK_DUE_TODAY`. Duy nhất nhánh handover của Today yêu cầu
Customer hiện vẫn có `owner_user_id = target_user_id`; E03 không có điều kiện
này. Dictionary KPI không thay đổi code ranking, Task hay href.

## Nguồn và kiểm chứng kế tiếp

- Decisions: `docs/meetings/decision-log.md` DEC-17, DEC-21, DEC-26 tại
  `origin/Tài` pinned.
- API: `docs/api/dashboard-kpi-api-v1.md` tại `origin/Tài` pinned.
- Runtime source: `backend/src/main/java/com/pose/backend/dashboard/ValueLeakageRepository.java`,
  `ValueLeakageService.java`, `DashboardService.java` tại `origin/Tài` pinned.
- E04 independent precedent: `docs/testing/e04-reconcile-2026-11-17.sql` và
  `docs/testing/e04-first-response-2026-11-17.md` tại `origin/Tài` pinned.
- Historical/reuse evidence only: `docs/testing/value-leakage-w16-2026-11-10.md`
  và `docs/testing/w12-kpi-reconcile-2026-11-12.sql`. Các kết quả cũ không phải
  expected hard-code cho D04-D07.
- W15 boundary: `docs/testing/w15-v2-data-decision-comparison-2026-11-25.md`
  và `database/data/newitems/w15_ai05_evaluation/manifest.json` tại baseline
  `d33dd5d`.

D03 phải profile manifest/coverage/NULL/key/timestamp trên target được duyệt.
D04-D06 phải viết SQL độc lập, parameterized, không gọi API trong tính toán.
D07 mới được phép đối chiếu API với SQL trên runtime cô lập đã duyệt; trước đó
không có PASS runtime cho Data workstream.

## W16 runtime reconciliation status

D03-D06 runtime evidence va D07 API evidence da duoc tong hop tai
`docs/testing/w16-d08-final-evidence-handoff.md`. D04 SQL da can chinh E03
empty period theo Tai pin: `value=null`, `denominator=0`,
`availability=NO_DATA_IN_PERIOD`, `reason=null`. Retest TECH va LOG con
`PENDING`; E05 empty-data coverage, RBAC actor-scope va exact API JAR
provenance van unverified.
