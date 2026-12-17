# Decision Log

Căn cứ chốt: tài liệu của task đã Hoàn thành trên Trello (Roles and Authorization v1, Architecture v1, API Contract Foundation v1) và phạm vi TLCN, KLTN trong `SRS POSE.docx`.

| Ngày | Mã | Quyết định | Căn cứ | Tài liệu đã cập nhật |
|---|---|---|---|---|
| 26/09/2026 | DEC-01 | Trong TLCN mỗi Opportunity có đúng một Offering và gắn Customer hoặc Lead. Opportunity nhiều dòng sản phẩm thuộc hướng KLTN. | SRS FR-06; Business Rules v1 mục 5 | Business Rules v1 mục 5, 10; Domain Class Diagram v1 trang 03 |
| 26/09/2026 | DEC-02 | Data Staff nhập và kiểm tra dữ liệu; Manager hoặc Admin duyệt lần nữa trước khi commit để tránh mất dữ liệu. Chỉ một bước duyệt, không có workflow phê duyệt nhiều cấp. Thắng xác nhận ngày 26/09/2026. | Roles and Authorization v1 dòng 45, 85; SRS Bảng 3 (Won't Have chỉ loại phê duyệt phức tạp) | Business Rules v1 mục 7; Domain Class Diagram v1 trang 05 |
| 26/09/2026 | DEC-03 | Support request và Handover thuộc phạm vi TLCN. | SRS FR-08; Bảng 3 (Should Have) | Business Rules v1 mục 8; Roles and Authorization v1 mục 7; Domain Class Diagram v1 trang 06 |
| 26/09/2026 | DEC-04 | Admin cơ bản, Permission, visibility cho ghi chú nhạy cảm, organization của User, outbox, workflow và thuộc tính Offering thuộc TLCN. Quản trị Admin/HR nhiều cấp thuộc KLTN. | SRS mục 3.1, 3.5, 3.7, Bảng 2, Bảng 5; mục II.3.5 | Đã có trong Roles and Authorization v1, Architecture v1, API Contract Foundation v1 |
| 26/09/2026 | DEC-05 | Handover có hai loại: `SALES` (Sale sang Sale, đã có trong UC-11) và `CARE` (Sale sang Customer Care, Thắng bổ sung). Cả hai cần Manager duyệt. Thắng xác nhận ngày 26/09/2026. | UC-11; tài liệu Roles-Authorization của Thắng (mục 2 "Bàn giao và báo cáo", mục 3 "Khách hàng") | Business Rules v1 mục 8; Roles and Authorization v1 mục 7; Domain Class Diagram v1 trang 06 |

## DEC-06 — hero coverflow và chuyển động landing

**Ngày quyết định: 30/10/2026. Owner: Huỳnh Minh Tài.** Triển khai tiếp tục ngày 31/10/2026 theo cập nhật quyền tìm ảnh.

- Thay hình mock bên phải và nền hero bằng coverflow sáu ngành; desktop có perspective/rotateY, mobile chỉ crossfade. H1 vẫn server-rendered và tĩnh; bộ mock giữ cho các nơi đang dùng.
- Bỏ nút dừng/tiếp tục ở hero, dải ngành và tab vai trò; bỏ demo picker Cơ hội/Hồ sơ. Quyết định này thay quy định “không 3D” và “nút dừng bắt buộc” trong landing-wireframe-v2.md; các mục cũ giữ làm lịch sử.
- **Tài chấp nhận ngoại lệ WCAG 2.2.2 Pause, Stop, Hide (mức A)** cho các nội dung tự chạy quá năm giây không còn nút dừng độc lập. Hover/focus không thay thế đầy đủ cơ chế dừng của tiêu chí này; landing không tuyên bố đạt toàn bộ WCAG 2.2 AA, dù audit tự động có thể đạt 100.
- Biện pháp giảm thiểu: dừng khi hover, focus trong vùng, ngoài viewport hoặc tab ẩn; tiếp tục sau khi hover/focus rời vùng. Reduced-motion không timer tự chuyển, không 3D, Giáo dục/nền tĩnh. RoleTabs dừng tự chuyển đến khi trang được tải lại sau khi người dùng chọn bằng click hoặc phím.
- Không package mới, không đổi app/auth/font/token; chỉ transform/opacity chuyển tiếp 600–800 ms. Ảnh static import/next/image, chỉ khung đầu tải ngay, không preload/fetchPriority cao; kiểm ngân sách ảnh mobile 150 KB và LCP phải là chữ.
- Cập nhật 31/10: được tìm/tải ảnh miễn phí từ link Download chính thức của Unsplash/Pexels, kiểm JPEG/kích thước và ghi giấy phép. Sau khoảng ba lượt tìm vẫn không đạt tiêu chí logo/chữ/mặt người thì dùng CSS/SVG; Tài duyệt ảnh trong báo cáo cuối và có quyền yêu cầu thay.

## DEC-07 — đính chính hero: giữ mock trắng, ảnh ngành làm nền

**Ngày quyết định: 31/10/2026. Owner: Huỳnh Minh Tài.**

- Đính chính phần đầu của DEC-06: Tài muốn **giữ nguyên mock trắng bên phải** (pipeline, Customer 360, toast, picker Cơ hội/Hồ sơ) như trước DEC-06. Ảnh ngành chỉ **thay nền navy phía sau hero**, không thay mock.
- Nền hero gồm: ảnh ngành đang chọn được làm mờ phủ toàn hero và dải sáu khung ảnh chạy ở khoảng trống phía dưới cột chữ trên desktop (từ 1024 px), mock trắng nằm đè phía trước. Mobile/tablet dưới 1024 px chỉ có ảnh nền mờ, không dải khung.
- Giữ nguyên từ DEC-06: bỏ nút dừng ở hero, dải ngành và RoleTabs; quy tắc dừng khi hover/focus/ngoài viewport/tab ẩn; reduced-motion tĩnh; RoleTabs khóa sau khi người dùng chọn; **ngoại lệ WCAG 2.2.2 mức A**. Picker Cơ hội/Hồ sơ được khôi phục vì là control chọn nội dung, không phải nút dừng.
- Header có nền tối đặc ngay khi nội dung hero cuộn xuống dưới nó, để link menu không đè lên mock trắng; sau hero vẫn chuyển nền sáng như cũ.
- Bán lẻ/F&B tiếp tục dùng SVG nội bộ như DEC-06 ghi nhận.
- **Bổ sung cùng ngày (Tài duyệt):** dải khung nhỏ dưới cột chữ đổi thành **coverflow lớn phủ cả hero** trên desktop (khung cao gần bằng hero), lớp phủ tối đậm phía cột chữ và nhạt dần sang phải. Nền ảnh **không dừng khi rê chuột** vì phủ toàn hero (hover sẽ làm nền đứng yên suốt lúc xem); vẫn dừng khi focus bàn phím trong hero, ngoài viewport, tab ẩn và reduced-motion. Mock trắng và cụm “Dành cho…” giữ quy tắc dừng khi hover. Desktop chấp nhận LCP là ảnh nền; mobile giữ LCP là chữ và không tải ảnh lớn.

## DEC-08 — Supabase làm PostgreSQL dùng chung cho giai đoạn backend

**Ngày quyết định: 01/11/2026. Thắng đề xuất, Huỳnh Minh Tài duyệt.**

- Dùng một project Supabase (PostgreSQL 17, region Singapore) làm database dùng chung khi phát triển backend. Sau này dùng cho demo; khi deploy sẽ quyết định tách project demo riêng hay dùng chung.
- Dữ liệu nạp từ backup final v2 của Nhi bằng `backend/scripts/setup-supabase-v2.ps1`: kiểm SHA-256, restore vào database trống, chạy verifier gói và assertions foundation, baseline Flyway version 1 rồi V2–V4, kiểm 6 organization/36 user/sáu mã đăng nhập. Không sửa gói Nhi và migrations V1–V4.
- Đóng Data API của Supabase với bảng CRM: thu hồi quyền của `anon`/`authenticated`, bật RLS cho mọi bảng `public`, khuyến nghị tắt Data API trong dashboard. Backend kết nối trực tiếp Postgres qua session pooler cổng 5432, không dùng transaction pooler 6543.
- Tài giữ thông tin đăng nhập, chia sẻ qua kênh an toàn; không đưa mật khẩu/connection string có mật khẩu vào Git, chat, log hoặc evidence. Agent không giữ hay nhập mật khẩu Supabase.
- Test làm thay đổi dữ liệu vẫn chạy trên cluster cô lập `127.0.0.1:54329`; migration mới phải đạt ở đó trước khi chạy lên Supabase.

## DEC-09 — cập nhật UC-03 Offering và UC-12 Opportunity

**Ngày quyết định: 01/11/2026.** Nguồn: Word mới do người dùng cung cấp; các quyết định phân quyền/team tiếp tục theo câu trả lời đã xác nhận trong cuộc hội thoại.

- Ưu tiên UC-03 và UC-12 của Word mới làm nguồn yêu cầu hiện hành; giữ DEC-01 và các phần baseline cũ trong lịch sử.
- UC-03 yêu cầu Category bắt buộc dù Class Diagram hiện hành ghi tùy chọn. UI/API triển khai theo UC; người dùng sẽ cập nhật Class Diagram sau. Không tự sửa diagram trong backlog này.
- Offering thuộc một Team; Manager chỉ quản lý team được giao. Trạng thái hiển thị là active/inactive, còn storage hiện tại tiếp tục dùng ACTIVE/INACTIVE/DRAFT; không mass-update DRAFT. Giá tham khảo dùng offering_prices để giữ lịch sử.
- Migration không đoán team cho Offering cũ. Team ID để nullable cho các row legacy chưa được ánh xạ; không đưa row đó vào Manager scope. Admin có thể gán một Team ACTIVE cùng tenant. Offering tạo/cập nhật từ ứng dụng phải có team.
- Bổ sung `offering.read` cho Sales theo assignment đang hiệu lực; không cấp `offering.manage` cho Sales.
- UC-12 mới cho phép một hoặc nhiều OpportunityLine và tính Expected Value từ các dòng. Backlog hiện tại chỉ cập nhật wireframe/user flow, không triển khai Opportunity.

## DEC-10 — Google Doc là baseline Use Case và Class Diagram; tích hợp nhánh Thắng

**Ngày quyết định: 02/11/2026. Owner: Huỳnh Minh Tài.**

- Use Case và Class Diagram trong Google Doc "Task làm việc POSE" (Chương 3) là baseline nghiệp vụ hiện hành. Tài liệu trong repo (`business-rules-v1.md`, `roles-authorization-v1.md`, `domain-class-diagram-v1.md`, ERD) đang lệch so với Doc và sẽ được đồng bộ theo Doc trong một việc riêng. Trong lúc chờ đồng bộ, khi repo và Doc mâu thuẫn thì làm theo Doc và ghi lại điểm lệch; DEC-09 (UC-03, UC-12) nằm trong hướng này. Agent không tự sửa Google Doc.
- Điểm cần chốt khi đồng bộ: UC-12 trong Doc cho phép nhiều OpportunityLine, khác DEC-01 (TLCN một Offering mỗi Opportunity). Tài quyết định giữ hay thay DEC-01 trước khi triển khai Opportunity.
- Nhánh `Thắng` (3 commit: Offering CRUD + wireframe, acceptance criteria, Sales Assignment; migration V5–V7) được tạo từ đầu nhánh `Tài` (`0ab5b15`) và `Tài` không có commit riêng, nên tích hợp bằng **fast-forward** vào `Tài`, không tạo merge commit. `Tài` là nhánh tích hợp; `main` và `Nhi` đã nằm trọn trong `Tài`. Chưa đưa lên `main` cho đến khi nhóm review.
- Kiểm trước khi tích hợp: suite PostgreSQL trên cluster `54329` 61 đạt/13 skip (acceptance cần mật khẩu demo)/0 lỗi, gồm 5 test Offering; rehearsal script Supabase áp baseline 1 + V2–V7 lên bản restore thật, Hibernate validate, RLS/quyền API đạt; frontend lint/typecheck/131 test/build đạt. Sales Assignment chưa có test tự động.
- Lần đầu chạy backend từ `Tài` mới lên Supabase, Flyway tự áp V5–V7 (chỉ thêm cột/permission/ràng buộc, không tạo bảng mới). Người chạy đầu tiên là Tài.

### Quyết định sửa phạm vi Sales và assignment chồng thời gian

**Ngày: 02/11/2026. Owner: Huỳnh Minh Tài.** Sales chỉ đọc Offering ACTIVE trong tenant khi assignment ACTIVE chưa thu hồi còn hiệu lực, đồng thời membership ACTIVE còn hiệu lực tại đúng team sở hữu ACTIVE; team null không được đọc. Mất membership hoặc team INACTIVE làm mất quyền đọc ngay, không thu hồi assignment. Từ chối tạo/gia hạn nếu khoảng đóng giao với assignment ACTIVE chưa thu hồi khác cùng organization/Offering/Sales; `effectiveTo=null` là vô hạn, trả `409 SALES_ASSIGNMENT_OVERLAP`. Kiểm tra trong transaction sau khóa organization, không thêm migration.

## DEC-11 — Customer và Lead core

**Ngày: 03/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Đọc dùng hợp scope các role khi có permission đọc hiệu lực; ghi cần một role vừa có permission ghi vừa có scope tương ứng. Sales chỉ thao tác Lead của mình nếu còn đọc được Offering; Customer theo owner hoặc SALES assignment hiệu lực. Manager theo team sở hữu Offering của Lead; với Customer theo membership hiệu lực của owner/assignee ở team ACTIVE được quản lý. Admin đọc/sửa trong tenant, không tạo với vai trò Admin. Care chỉ đọc Customer được giao CARE; Data Staff chưa có scope import. Manager tạo phải chọn owner là Sales ACTIVE đủ quyền đọc Offering. Không đổi owner qua PATCH.
- D2: V9 thêm trường hồ sơ nullable cho Customer/Lead và khóa ngoại Offering cùng tenant; không thay dữ liệu cũ.
- D3: NEW có thể qualify; NEW/QUALIFIED có thể disqualify với lý do. Lead đóng không sửa; convert hoãn W05.
- D4: Chặn trùng email/phone trong từng loại hồ sơ; Lead archived, `DISQUALIFIED` hoặc `CONVERTED` không chặn (khách cũ quay lại), Customer theo unique hiện có. Chỉ lộ ID trùng nếu actor được đọc bản trùng.
- Tài duyệt ngày 03/11/2026: `customer_type` (`INDIVIDUAL`, `BUSINESS`); `source` (`WEBSITE`, `REFERRAL`, `EVENT`, `SOCIAL_MEDIA`, `PHONE`, `WALK_IN`, `OTHER`); ghi chú/lý do tối đa 4000 ký tự, field tùy chọn không nhận chuỗi rỗng; qualify khi Lead không còn NEW trả `409 LEAD_STATE_CONFLICT`. `roles-authorization-v1.md` (scope Customer của Sales) đồng bộ theo D1 trong task đồng bộ tài liệu.

## DEC-12 — Opportunity theo UC-12

**Ngày: 03/11/2026. Owner: Huỳnh Minh Tài; agent đề xuất, Tài giao quyết định theo đề xuất.**

- D1: UC-12 thay DEC-01 trong TLCN: Opportunity có một hoặc nhiều dòng; `offering_id` là Offering dòng đầu, `expected_value` do backend tính và tiền tệ là VND.
- D2: V10 bổ sung dòng sản phẩm và các trường chốt; backfill mỗi cơ hội cũ thành một dòng, giữ nguyên `expected_value`.
- D3: Stage mở chỉ đi tiến NEW → QUALIFIED → PROPOSAL; WON/LOST/CANCELLED khóa, chỉ người có quyền reopen được đưa về QUALIFIED. Ngày kiểm theo múi giờ Việt Nam.
- D4: Scope đọc là hợp các role; ghi cần cùng role có permission và scope. Admin không tạo; Sales cần owner và subject trong scope, Manager theo team của Offering; Data Staff chưa có scope dashboard. Customer Care hiện không có permission Opportunity trong dữ liệu.
- D5: Từ 1 đến 50 dòng, không trùng Offering; tổng tính bằng BigDecimal, làm tròn HALF_UP hai chữ số; thay toàn bộ dòng khi lưu. Yêu cầu cho giữ Offering cũ đã INACTIVE trước đây cần làm rõ so với `SALES_READ_SCOPE`; **đã thay bằng F1 dưới đây**.
- Các mặc định từng chờ Tài xác nhận: chiết khấu tính bằng tiền, thêm CANCELLED, Opportunity mới bắt buộc gắn Customer và giới hạn 50 dòng; **đã xác nhận ngày 04/11/2026 bên dưới**. Quy tắc audit reopen trước đây cần làm rõ; **đã chốt tại F2 dưới đây**.

### Bổ sung 03/11/2026

- F1: Không có ngoại lệ giữ Offering INACTIVE: mọi dòng khi tạo hoặc PATCH phải ACTIVE, cùng tổ chức và thuộc scope ghi của cùng một role. Ngoài phạm vi, khác tổ chức, không tồn tại và INACTIVE trả cùng lỗi field `lines[i].offeringId`; Customer ngoài scope trả lỗi field `customerId`. Chốt và mở lại không kiểm tra lại dòng.
- F2: Audit reopen lưu `before` gồm `stage`, `finalValue`, `actualCloseDate`, `closedAt`; `after` chỉ gồm stage QUALIFIED. Không lưu lý do hay ghi chú; xóa các trường chốt khi mở lại.
- F3: Việc mở chặn thu hồi Sales Assignment nếu Offering thuộc bất kỳ dòng nào của Opportunity mở do Sales phụ trách; mỗi Opportunity chỉ liệt kê một lần. Task gắn Opportunity cũng kiểm Offering theo mọi dòng (sửa 04/11/2026).
- F4: Customer Care không được cấp permission Opportunity trong data; API theo data và giữ finding lệch ma trận roles để đồng bộ sau. **Chốt 22/11/2026 (Tài):** giữ nguyên, Customer Care không đọc hay sửa Opportunity; ma trận roles đã đồng bộ ngày 13/11/2026 (F-W10-01), không đổi code.
- F5: Offering mới thêm qua PATCH phải đủ điều kiện với owner hiện tại sau khi kiểm scope người sửa. Các Offering đã có trong cơ hội không kiểm lại assignment owner khi sửa dòng hoặc đổi vị trí; PATCH không gửi `lines` không kiểm lại owner.

### Hợp nhất bản backend song song của Thắng — 04/11/2026

- Commit `d960ba8` trên nhánh Thắng làm lại backend Opportunity song song với nhánh Tài: migration `V10__opportunity_pipeline_lines`, chiết khấu theo phần trăm, không có CANCELLED, chốt cơ hội bằng PATCH stage, ngày theo UTC.
- Tài chọn giữ bản của nhánh Tài: V10 `opportunity_lines_and_closing` đã áp lên Supabase, contract theo D1–D5 và F1–F5 ở trên, cùng DEC-13. Merge `66bdac1` không revert commit của Thắng; V10 thứ hai, các class thay thế và phần sửa test baseline `V1_2` không được đưa vào.
- Từ bản của Thắng, nhánh Tài giữ lại: giới hạn pool Hikari khi test, và tìm cơ hội theo tên Customer/Lead hoặc tên/mã Offering ở bất kỳ dòng nào (`4b85ca1`). Customer Care đọc cơ hội theo assignment CARE vẫn chờ quyết định F4.
- Từ 04/11/2026, card có nhiều người có checklist "Phân công" trên Trello; Tài làm phần FE khi làm chung một card.

### Tài xác nhận 04/11/2026

- Giữ CANCELLED theo UC-12 A1.3 “Hủy cơ hội”.
- Bắt buộc Customer khi tạo: Doc quy định một cơ hội gắn một khách hàng.
- Chiết khấu tính bằng **số tiền**: Doc không quy định đơn vị; Data Dictionary v1.1 ghi phần trăm, còn V2 FINAL không có bảng dòng. UI có thể quy phần trăm ra tiền.
- Tối đa 50 dòng là giới hạn kỹ thuật.

## DEC-13 — Chuyển Lead thành Customer (bổ sung ngoài Doc UC-09)

**Ngày: 04/11/2026. Owner: Huỳnh Minh Tài.** Căn cứ: business-rules §4 và UC-12 bắt buộc Customer; UC-09 trong Doc hiện chưa có bước chuyển.

- Sales/Manager cần cùng một role có `lead.write` và `customer.write` cùng scope ghi Lead; owner Lead còn đủ điều kiện Offering. Chỉ Lead QUALIFIED được chuyển với `expectedUpdatedAt` hiện tại; Admin không chuyển.
- So contact chuẩn hóa với Customer cùng tổ chức, kể cả archive. Không trùng thì tạo Customer theo Lead, có SALES assignment INITIAL; một bản chưa archive có owner Lead là owner/SALES assignee hiệu lực thì dùng lại không thay đổi. Các trường hợp còn lại trả conflict và chỉ lộ ID trùng khi actor được đọc.
- Chỉ chuyển Opportunity mở có owner thuộc scope Sales của Customer đích. Lead, Customer, Opportunity và audit đổi trong một transaction; audit không ghi contact hay ghi chú.
- Không có hoàn tác. Task, Interaction, Feedback và Opportunity đã chốt chưa chuyển; nguồn gốc Lead của Opportunity đã chuyển chỉ còn tra qua audit.
- Nội dung không chuyển Task/Interaction nêu trên được bổ sung và thay đổi theo DEC-14; Feedback và Opportunity đã chốt vẫn giữ tại Lead.
- Việc cần đồng bộ: Thắng/Tài bổ sung luồng A1.4 vào UC-09 trong Google Doc.

## DEC-14 — Interaction/Task khi chuyển Lead

**Ngày: 05/11/2026. Owner: Huỳnh Minh Tài.** Bổ sung DEC-13 theo business-rules-v1.md §4 về liên kết Interaction và Task sang Customer.

- Trong cùng transaction chuyển Lead, chuyển mọi Interaction và Task OPEN/IN_PROGRESS nếu không gắn Opportunity hoặc gắn Opportunity được chuyển trong chính lần này. Giữ Task DONE/CANCELLED và Interaction/Task gắn Opportunity không được chuyển tại Lead.
- Audit `LEAD_CONVERTED` ghi số lượng `movedInteractions`, `movedTasks`; không ghi nội dung, tiêu đề hoặc contact và không tạo audit riêng cho từng bản ghi.
- Không tạo Interaction/Task mới trên Lead CONVERTED hoặc DISQUALIFIED: trả `409 LEAD_CLOSED`. Bản ghi cũ vẫn đọc và xử lý theo quyền hiện có.

### Mức ưu tiên CRM Task — 05/11/2026

Tài chọn `LOW`, `MEDIUM`, `HIGH`, `URGENT`; mặc định `MEDIUM`, không dùng `NORMAL`. Căn cứ: dữ liệu V2 FINAL có 30/84 Task `MEDIUM` và class diagram dùng `MEDIUM`. Không thay đổi migration hoặc dữ liệu nguồn.

## DEC-15 — Customer 360

**Ngày: 05/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Số đếm và thời điểm trong hồ sơ chỉ tính bản ghi người xem được phép đọc; phần không có quyền trả restricted và số đếm null. View `customer_360_summary` chỉ dùng đối soát toàn vẹn, không dùng để trả số liệu cho người xem.
- D2: Data Staff có `customer_360.read` được xem Customer trong tổ chức dưới dạng metadata, không nhận contact hay nội dung Interaction/Task, và có số đếm phục vụ đối soát. FINDING triển khai: scope Opportunity hiện từ chối Data Staff theo DEC-12 F4, nên phần Opportunity của Data Staff tạm `restricted` (đối soát vẫn đủ qua API reconciliation). Feedback áp dụng dòng “Interaction, Feedback” của ma trận quyền: `interaction.read`, scope và visibility như Interaction, chỉ trả số đếm và điểm trung bình.
- Actor có role Data Staff, kể cả khi có thêm role khác, nhận metadata trong hồ sơ 360, vì scope hợp role cho Data Staff đọc toàn tổ chức.
- Ngày 05/11/2026, Huỳnh Minh Tài chấp nhận giới hạn: Data Staff mở hồ sơ 360 từ bảng khách hàng lệch khi đối soát; không có danh sách Customer do phạm vi đọc theo DEC-12, không thay đổi API.

## DEC-16 — Tích hợp workflow Lead

**Ngày: 06/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Dùng Maven multi-module; `automation/workflow-core` là Java thuần do Nhi sở hữu, backend phụ thuộc module này.
- D2: Task do workflow tạo dùng `created_by_user_id` là người đã qualify Lead, lấy từ outbox và kiểm tra user ACTIVE cùng tổ chức khi xử lý; `origin=WORKFLOW`. Không thêm migration hoặc tài khoản hệ thống.
- D3: Phạm vi hiện tại chỉ trigger `LEAD_QUALIFIED`. Trigger đổi owner, đổi stage Opportunity và Task quá hạn để card sau.
- D4: Worker Spring theo lịch, tắt mặc định với `pose.workflow.worker.enabled=false`; cấu hình interval, batch size, retry và hạn Task. Tài quyết định thời điểm bật vì Supabase dùng chung và worker tạo Task trên dữ liệu thật.

## DEC-17 — Dashboard KPI theo phạm vi người xem

**Ngày: 06/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Cần `dashboard.read`; số liệu chỉ gồm bản ghi người xem được đọc. Admin và Data Staff, kể cả Data Staff kiêm role khác, xem 16 KPI toàn tổ chức; Data Staff chỉ nhận số liệu tổng hợp. Manager và Sales xem nhóm A, B, D theo scope tương ứng; Customer Care chỉ xem nhóm B theo Task của mình. Actor nhiều role dùng hợp phạm vi như API danh sách.
- D2: KPI ngoài phạm vi vẫn có trong mảng với `NOT_APPLICABLE`, reason `OUTSIDE_ROLE_SCOPE` và giá trị, tử số, mẫu số là null; không thay bằng số 0. Chỉ dùng availability theo W09-02.
- D3: Công thức theo W09-01; ghi nhận và hỏi Tài khi có sai khác với SQL của Nhi. Không tự thay công thức.
- Tài chốt: không đếm Lead/Customer đã archive; B05 mẫu số 0 trả `NOT_AVAILABLE_ZERO_DENOMINATOR`; A06 chỉ tính Interaction có `occurred_at <= asOf`. Đối soát SQL W09-01 sau các điều chỉnh này và ghi chênh lệch cho Nhi.
- `ownerUserId` lọc owner của Lead (A01–A05), Customer (A06), Task (B01–B05) và người ghi Interaction (D01–D02), sau khi áp scope. Khi có owner filter, C01–C03 trả `NOT_APPLICABLE`, reason `OWNER_FILTER_NOT_SUPPORTED`.
- C02 chỉ đếm FAILED theo workflow type × retry count như SQL W09-01; không trả `last_error` là văn bản tự do. Đề xuất Nhi cập nhật dictionary/W09-02; nếu cần phân loại lỗi sau này, dùng mã lỗi chuẩn hóa.
- Khi kỳ không có bản ghi, A05 `NO_RESPONSE`, D01, D02 và C02 trả `value: null`, `NO_DATA_IN_PERIOD`; không tạo số 0 giả. Khi đối soát, coi số 0 đi kèm trạng thái không có dữ liệu trong SQL W09-01 là tương đương; đề nghị Nhi cập nhật SQL để thống nhất cách biểu diễn.

## DEC-18 — Chuyển hướng phạm vi và tầm nhìn CRM.AI

**Ngày: 07/11/2026. Owner: Huỳnh Minh Tài.** Mốc **giai đoạn thay đổi phạm vi và tầm nhìn** của POSE. Thay thế SRS 1.0 (11/09/2026) bằng [SRS 2.0](../SRS-POSE-v2-CRM-AI.md); kiến trúc tại [Kiến trúc CRM.AI v1](../api/architecture-crm-ai-v1.md). Việc đổi MoSCoW cần giảng viên hướng dẫn xác nhận; tên đề tài đã đăng ký giữ nguyên.

- D1 — Bài toán gốc: POSE giải bài toán **rò rỉ giá trị khách hàng** (lead không được theo dõi, tri thức phụ thuộc cá nhân sale, không biết ưu tiên). Định hướng sản phẩm là CRM.AI: AI nằm trong luồng dữ liệu, có người duyệt, tôn trọng RBAC, không tự hành động ra ngoài.
- D2 — Kiến trúc trước, code AI sau: chốt kiến trúc CRM.AI v1 và mô hình dữ liệu trước khi viết code AI.
- D3 — Giữ nguyên toàn bộ lõi CRM, migration V1–V11 và các DEC trước; phần mới thêm bằng migration từ V12.
- D4 — Kênh: Telegram là kênh thật bắt buộc; Messenger chế độ phát triển ở mức Should; Zalo được mô phỏng bằng webhook; Zalo OA thật thuộc KLTN. *(Phần Messenger được thay bởi DEC-33, 20/11/2026.)*
- D5 — Mô hình AI: Claude API qua AI Gateway (Haiku cho trích tín hiệu, Sonnet cho tóm tắt), nhà cung cấp giả lập cho kiểm thử; AI tắt mặc định, có hạn mức chi phí, che dữ liệu định danh, ghi nhật ký mọi lần gọi.
- D6 — DISC (phong cách giao tiếp), RFM, Predictive CLV, huấn luyện mô hình và Next Best Action bằng mô hình thuộc KLTN.
- D7 — Support request, quy trình duyệt Handover và giao diện import hạ xuống Could Have. Đổi người phụ trách dùng luồng assign hiện có kèm hồ sơ bàn giao do AI soạn. Điều chỉnh này thay phần ưu tiên của DEC-02 và DEC-03; nghiệp vụ trong hai DEC giữ làm tham chiếu khi làm Could.
- D8 — Thời gian còn lại khoảng 8 tuần (09/11/2026–03/01/2027), chia 6 giai đoạn theo SRS 2.0 mục 12; đóng băng tính năng ở giai đoạn 7 (21–27/12). **Đã thay bằng điều chỉnh 08/11/2026 bên dưới.**
- Điều chỉnh 08/11/2026 (Tài, thay D8): còn **7 tuần, W12–W18 (09/11–27/12/2026)**, giữ nguyên phạm vi. W12 chuyển hướng và AI-01; W13 AI-02, AI-03, AI-05; W14 AI-04, AI-06; W15 AI-07, AI-08; W16 là tuần dồn AI-09, AI-10, AI-11; W17 ổn định, đóng băng tính năng; W18 nghiệm thu. Card Trello mang mã tuần trong tên; card W13/W14 cũ đổi thành W17/W18. SRS nâng lên 2.1.
- D9 — Phân công: Tài — AI Gateway, Copilot, giao diện hộp thư, Signal backend, KPI nhóm E và tích hợp; Thắng — adapter kênh, API hội thoại, QA và kiểm thử an toàn AI; Nhi — bộ hội thoại demo, bộ nhãn chuẩn, đánh giá AI, từ điển và SQL đối soát nhóm E.

## DEC-19 — AI Gateway và quản trị AI

**Ngày: 08/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Dùng SDK chính thức `com.anthropic:anthropic-java:3.2.0` và `AnthropicOkHttpClient`; không thêm thư viện khác.
- D2: Migration V12 thuộc AI-03; V13 dành cho AI-02 của Thắng.
- D3: `claude-haiku-5-5` và effort `low` cho SIGNAL_EXTRACT; `claude-sonnet-5-5` và effort `medium` cho các use case còn lại. Mặc định 16000 output token; không gửi temperature, top_p, top_k hay cấu hình thinking disabled/budget.
- D4: AI tắt mặc định, provider mặc định mock; khóa chỉ đọc từ môi trường, không lưu DB, log hoặc Git.
- D5: `ai.assist.use` cho Admin, Manager, Sales, Care; `ai.signal.review` cho Manager, Sales, Care; `ai.admin` cho Admin; `ai.metrics.read` cho Admin, Data Staff. Kiểm permission và scope hồ sơ, không suy quyền từ tên role. Data Staff chỉ nhận chỉ số tổng hợp.

## DEC-20 — AI Copilot và đổi người phụ trách Customer tối giản

**Ngày: 08/11/2026. Owner: Huỳnh Minh Tài.**

- D1 — Đổi người phụ trách Customer: `POST /api/v1/customers/{id}/reassign`, body `{newOwnerUserId, reason}`.
  - `reason` bắt buộc, 1–1000 ký tự.
  - Quyền: role có `customer.write` và quản lý Offering liên quan của hồ sơ (`requireManagedOffering`; Admin được phép trong tổ chức theo DEC-11). Sales và Care không được, trả `403` theo quy ước.
  - Người mới phải `eligibleOwner` với `related_offering_id` của Customer. Không đủ điều kiện → `422` tại `newOwnerUserId` như `invalidOwner` sẵn có. Trùng người cũ → `422` tại `newOwnerUserId`.
  - Customer không có `related_offering_id` → `422` tại `relatedOfferingId` với thông báo `"Hồ sơ chưa có sản phẩm/dịch vụ liên quan nên chưa đổi được người phụ trách."`
  - Customer archived → theo quy ước sẵn có của Customer (`403 FORBIDDEN_SCOPE`).
  - Khóa hàng (`FOR UPDATE`) như các thao tác ghi khác.
  - DEC-11 “không đổi owner qua PATCH” giữ nguyên; đây là endpoint riêng.
- D2 — Trong cùng transaction:
  - Cơ hội của Customer này có stage `NEW`/`QUALIFIED`/`PROPOSAL` và owner là người cũ → chuyển owner sang người mới.
  - Task của Customer này có status `OPEN`/`IN_PROGRESS` và owner là người cũ → chuyển owner sang người mới.
  - Việc đã đóng (`WON`/`LOST`/`CANCELLED`, `DONE`/`CANCELLED`) và việc của người khác giữ nguyên.
  - Ghi 1 dòng `handover_requests`: `handover_type = 'SALES'`, `status = 'APPROVED'`, `requested_by_user_id` và `reviewed_by_user_id` là actor, `target_user_id` là người mới, `reason`, `reviewed_at = now`. Bảng đã có từ baseline, không đổi schema.
  - Kết thúc phân công `SALES` đang `ACTIVE` trên `customer_assignments` của Customer này và chèn dòng `customer_assignments` mới (`assignment_type = 'SALES'`, `status = 'ACTIVE'`, `source = 'HANDOVER'`, `handover_request_id = handoverId`) cho người mới để người cũ không còn quyền đọc Customer qua phân công cũ.
  - Audit `OWNER_REASSIGNED` trên Customer: ID người cũ, ID người mới, ID handover, số Cơ hội và số Task đã chuyển. Không ghi lý do vào audit (theo DEC-11). Audit cho từng Cơ hội/Task đã chuyển theo mẫu đổi owner hiện có (chỉ ID).
  - Response: Customer sau khi đổi kèm `{handoverId, movedOpportunityIds, movedTaskIds}`.
- D3 — Copilot chỉ cho Customer: `POST /api/v1/ai/copilot/customers/{id}/summary` và `/api/v1/ai/copilot/customers/{id}/handover-brief`.
  - Quyền `ai.assist.use` và đọc được Customer 360 (Admin, Manager, Sales trong scope; Care có CARE assignment). Data Staff không có `ai.assist.use`.
  - Hồ sơ bàn giao dùng bản ghi handover `APPROVED` mới nhất của Customer (lý do, người yêu cầu, người nhận, thời điểm). Danh sách ID đã chuyển không lưu trong `handover_requests` nên không đưa vào ngữ cảnh. Không có bản ghi thì soạn bản tổng hợp “chuẩn bị bàn giao”.
  - Gọi AI theo yêu cầu; không tự sinh khi đổi owner.
- D4 — Kết quả có nguồn:
  - Gửi structured output (JSON schema) dạng `{"sections":[{"heading":string,"points":[{"text":string,"sources":[string]}]}]}`.
  - Ngữ cảnh gắn mã nguồn cho từng mục: `PROFILE`, `INTERACTION:<id>`, `TASK:<id>`, `OPPORTUNITY:<id>`, `HANDOVER:<id>`.
  - Backend loại mọi ý không có nguồn hợp lệ trong ngữ cảnh đã gửi, đếm số ý bị loại.
  - JSON sai định dạng hoặc không còn ý nào sau khi lọc → invocation ghi `FAILED`, `errorCode = "INVALID_OUTPUT"`, không tạo suggestion.
  - Suggestion lưu `content` là JSON đã lọc (đã che dữ liệu); `evidence` là danh sách mã nguồn được dùng và số ý bị loại.
- D5 — Chống gọi lặp:
  - Nếu Customer đã có suggestion `PROPOSED` cùng loại, cùng người tạo và cùng hash context đã che/cắt trong 10 phút gần nhất (`pose.ai.copilot.reuse-minutes`, mặc định `10`) thì trả lại suggestion đó (`reused: true`), không gọi provider; body `{"force":true}` để bắt buộc tạo mới.
- D6 — Trước khi đổi owner, kiểm tra mọi cơ hội đang mở của owner cũ: owner mới phải đủ điều kiện với Offering chính và Offering của từng dòng. Nếu có N cơ hội không đủ điều kiện, trả 422 tại `newOwnerUserId`, không thay đổi dữ liệu hay audit.
- D7 — Suggestion chỉ hiển thị và được duyệt bởi người đã tạo invocation, trong cùng organization và scope; của người khác trả 403 `FORBIDDEN_SCOPE`. Metrics vẫn tổng hợp toàn tổ chức.
- Backend chặn actor có role `DATA_STAFF` sử dụng AI nội dung kể cả kiêm role khác: Data Staff có scope Customer 360 toàn tổ chức và chỉ được đọc metadata theo DEC-15.

## DEC-21 — KPI giá trị và rò rỉ, Việc hôm nay

**Ngày: 09/11/2026. Owner: Huỳnh Minh Tài.**

- D1: Ngưỡng hệ thống `POSE_KPI_LEAD_RESPONSE_SLA_HOURS` mặc định 24 giờ và `POSE_KPI_OPPORTUNITY_IDLE_DAYS` mặc định 14 ngày; không cấu hình riêng theo tổ chức.
- D2: E01 đếm Lead NEW/QUALIFIED quá SLA chưa có Interaction; E02 tổng expected value theo currency của Opportunity mở không có Interaction liên quan trong khoảng `(asOf − N ngày, asOf]`; E03 đếm Customer sau lần bàn giao SALES APPROVED mới nhất trong kỳ chưa được target liên hệ sau bàn giao; E04 trả `NOT_SUPPORTED` chờ dữ liệu hội thoại; E05 là tỷ lệ suggestion ACCEPTED/EDITED trên tổng ACCEPTED/EDITED/REJECTED trong kỳ, theo kind. Không đếm Lead/Customer archive; chỉ xét Interaction đến `asOf`.
- D3: Admin và Data Staff xem tổng hợp toàn tổ chức; Manager và Sales theo scope đọc tương ứng, E05 theo người tạo và thành viên team hoạt động do Manager quản lý; Care không áp dụng nhóm E. Actor nhiều role nhận hợp phạm vi, Data Staff xem tổng hợp toàn tổ chức. Bộ lọc owner áp dụng cho owner Lead, owner Opportunity, target bàn giao và người tạo invocation tương ứng. Mọi điều kiện Interaction của nhóm E và Việc hôm nay dùng scope đọc Interaction của người xem theo DEC-17; cùng Opportunity, E02 của Manager có thể khác Admin khi Interaction ngoài scope Manager, đây là hành vi có chủ đích.
- D4: `GET /api/v1/dashboard/today` yêu cầu `dashboard.read`, trả các việc có scope làm việc, theo thứ tự Task quá hạn, Lead quá hạn phản hồi, Customer sau bàn giao chưa liên hệ, Opportunity chưa chăm sóc và Task đến hạn hôm nay. Care chỉ có hai nhóm Task; người chỉ có Data Staff nhận `applicable=false`. Không audit hoặc cache; tối đa 50 mục.
- D5 (10/11/2026, Tài chốt sau review): scope Interaction của nhóm E và Việc hôm nay là scope của chính người xem; E02 của Manager có thể khác Admin khi Interaction nằm ngoài scope Manager, đây là hành vi có chủ đích.
- D6 (10/11/2026, Tài chốt sau review): Manager nhận Task theo `taskScope` của cả team trong Việc hôm nay để điều phối việc quá hạn. Mục của người khác phải hiện tên người phụ trách; liên kết mục `HANDOVER_NOT_CONTACTED` trỏ `/app/khach-hang-360/{id}`. Hai chỉnh sửa này đã làm ngày 10/11/2026.

## DEC-22 — Thêm Gemini làm provider AI thứ ba (demo, gói miễn phí)

**Ngày: 12/11/2026. Owner: Huỳnh Minh Tài; nhóm thống nhất.**

- D1: Thêm provider `gemini` vào AI Gateway; giữ `claude` làm phương án dự phòng và `mock` cho dev, test, CI, E2E. Chuyển provider chỉ bằng `POSE_AI_PROVIDER` (`mock` | `gemini` | `claude`); không tự động chuyển khi lỗi. Bổ sung DEC-19, không thay thế.
- D2: Khóa riêng `POSE_AI_GEMINI_API_KEY` (khóa Claude vẫn là `POSE_AI_API_KEY`); thiếu khóa của provider đang chọn thì `DISABLED`, ứng dụng vẫn chạy. Model theo use case qua `POSE_AI_GEMINI_MODEL_*`, mặc định `gemini-3.6-flash` (nhãn "Stable" trên trang models của Google, đọc 12/11/2026). Giá ước tính `POSE_AI_GEMINI_INPUT_USD_PER_MILLION` và `POSE_AI_GEMINI_OUTPUT_USD_PER_MILLION` mặc định 0 cho gói miễn phí; token vẫn ghi đủ vào `ai_invocations`. `ai_invocations.model` ghi model thực của provider đang chọn.
- D3: Chỉ dùng Gemini với dữ liệu demo giả (seed V2). Điều khoản dữ liệu của Google (đọc 12/11/2026): dịch vụ miễn phí có thể dùng nội dung để cải thiện sản phẩm, người đánh giá có thể đọc đầu vào/đầu ra, và không nên gửi thông tin nhạy cảm; gói trả phí không dùng nội dung để cải thiện sản phẩm. Không dùng Gemini gói miễn phí với dữ liệu khách hàng thật; không bật AI trên Supabase dùng chung khi Tài chưa cho phép.
- D4: Tiêu chí chuyển sang Claude, đo ở lượt thử thật chậm nhất đầu W15: tỷ lệ `INVALID_OUTPUT` hoặc ý bị loại do nguồn không hợp lệ cao; tóm tắt tiếng Việt kém hoặc bịa thông tin; `RATE_LIMIT` khi chạy đánh giá AI-10 hoặc tập demo; điều khoản hoặc hạn mức gói miễn phí thay đổi. Chuẩn bị sẵn khóa Claude và credit trước W18.

**Nguồn tài liệu Google (đọc 12/11/2026):** các trang `ai.google.dev/api/generate-content`, `/gemini-api/docs/structured-output`, `/models`, `/pricing`, `/terms`, `/rate-limits`, `/troubleshooting` (đều chuyển hướng sang `aistudio.google.com/docs/...`).

**Giả định chưa xác nhận trong tài liệu, phải kiểm bằng lượt thử thật (NOT RUN):** (1) khóa gửi bằng header `x-goog-api-key` cho `generateContent` (tài liệu chỉ có ví dụ ở Interactions API); (2) `systemInstruction` nằm ở gốc body của `generateContent`; (3) `generationConfig.responseJsonSchema` cùng `responseMimeType=application/json` là cặp trường đúng (tài liệu còn nhắc `responseSchema`); (4) hạn mức RPM/RPD/TPM gói miễn phí của model Flash không công bố trên trang rate-limits, chỉ xem được trong AI Studio. Có cờ `POSE_AI_GEMINI_STRUCTURED_OUTPUT=false` để tắt gửi schema nếu (3) sai; lớp lọc nguồn của AI Gateway vẫn là chốt chặn cuối.

**Cập nhật sau lượt thử thật 12/11/2026 (Tài chạy, dữ liệu demo EDU):** giả định (1), (2), (3) đã được xác nhận vì Gemini trả kết quả hợp lệ với cấu hình hiện tại; (4) hạn mức gói miễn phí vẫn chưa rõ. Độ trễ thực tế 12,7 đến 41,2 giây (p50 khoảng 29 giây, 5 lượt), token ra khoảng 1400 đến 2500 do thinking mặc định. Thêm tùy chọn `POSE_AI_GEMINI_THINKING_LEVEL` (mặc định không gửi; tên trường cho `generateContent` chưa được tài liệu xác nhận). Chi tiết: `docs/testing/ai-gemini-provider-2026-11-12.md`.

## DEC-23 — Owner, scope và Task cho hội thoại kênh (AI-02)

**Ngày: 12/11/2026. Owner: Huỳnh Minh Tài.** Trả lời các điểm chờ trong `docs/api/conversation-api-v1.md` mục 1 và kiến trúc CRM.AI mục 11.

- D1 — Owner mặc định theo tài khoản kênh: migration mới (V14) thêm vào `channel_accounts` cột `default_assignee_user_id` và `team_id` (cùng tổ chức, ràng buộc khóa ngoại theo `organization_id`). Hội thoại mới nhận `assigned_user_id` = người phụ trách mặc định của tài khoản kênh. Manager của team gắn với tài khoản kênh thấy hội thoại của kênh đó (kể cả chưa gắn hồ sơ) và được giao lại cho thành viên team. Admin cấu hình kênh, không đọc nội dung tin nhắn ngoài quyền `conversation.read` đã cấp. Data Staff không đọc nội dung tin nhắn.
- D2 — Người nhắn chưa khớp Lead/Customer: giữ hội thoại chưa gắn hồ sơ, không tự tạo Lead (Lead vẫn bắt buộc Offering và thông tin liên hệ như nghiệp vụ đã chốt). Người có scope dùng `POST /api/v1/conversations/{id}/link` để gắn với Lead/Customer có sẵn; tạo Lead mới từ hộp thư đi qua API Lead hiện có rồi gắn. Khác bước 4 của kiến trúc 4.1 (tự tạo Lead); kiến trúc được cập nhật theo quyết định này.
- D3 — Task "Phản hồi đầu tiên" qua outbox: webhook ghi outbox `MESSAGE_RECEIVED` trong cùng transaction lưu tin; workflow-core tạo Task cho owner của hội thoại, chống trùng theo conversation, dùng cơ chế retry và idempotency W08. Không tạo Task khi hội thoại chưa có owner.
- Hệ quả: Thắng triển khai V14, API hộp thư (danh sách, tin nhắn, trả lời, gắn hồ sơ) và workflow Task theo D1–D3; Tài làm giao diện hộp thư AI-04 và reply-draft của AI-06 sau khi API sẵn sàng.
- V15 giữ cho AI-07 customer_signals; V14 của Thắng phải vào nhánh trước khi chạy migration trên database lâu dài.

### Gán team cho Offering cũ (V8) và đối chiếu UC-04

**Ngày: 02/11/2026. Owner: Huỳnh Minh Tài.**

- Sau V5, 26 Offering trong dữ liệu demo có `team_id` rỗng nên Manager và Sales không thấy. Dữ liệu demo cho thấy mỗi tổ chức chỉ có một team `SALES` và mọi Sales được phân công đều thuộc team đó. Tài chọn gán Offering cũ vào team `SALES` ACTIVE của tổ chức bằng migration V8. Offering đã có team hoặc tổ chức không có team `SALES` ACTIVE được giữ nguyên để Admin gán qua ứng dụng.
- Đối chiếu UC-04 trong Google Doc: không mâu thuẫn với luật đọc theo membership/team và luật chặn phân công chồng. Khác biệt có từ trước, để xử lý khi đồng bộ repo theo Doc: Doc chọn một Sales rồi phân công/thu hồi nhiều sản phẩm một lần, không có khoảng hiệu lực, không chặn thu hồi khi còn việc mở, câu thông báo khác.

### Việc còn lại trước DEC-06

- Thắng cập nhật báo cáo "Task làm việc POSE" Chương 3:
  - UC-18: thêm bước Manager duyệt trước khi commit (DEC-02).
  - Thêm đặc tả luồng bàn giao `CARE` và sửa Use Case Diagram cho khớp (DEC-05).
  - Class Diagram: theo DEC-01 đến DEC-05.
- Thắng sửa tài liệu Roles-Authorization: mục 4 Data Staff "Thực hiện import khi dữ liệu đã vượt qua validation" đổi thành cần Manager duyệt trước khi commit (DEC-02).
- Chốt bộ enum trạng thái Lead, Task, Offering, Assignment khi đóng review Business Rules v1.
- Nhi sửa Data Dictionary, migration và seed theo góp ý trong `docs/reviews/`.


## DEC-24 — Trích tín hiệu tự động và duyệt trong hộp thư

**Ngày: 16/11/2026. Owner: Huỳnh Minh Tài.**

- Không tiêu thụ lại outbox `MESSAGE_RECEIVED`; job backend riêng quét tin INBOUND đã gắn Lead/Customer trong khoảng lookback. Mặc định tắt, chu kỳ 60 giây, tối đa 5 tin/lượt (1–20), lookback 24 giờ; ưu tiên tin mới nhất.
- Dùng `customer_signal_extractions` cho idempotency và quy tắc retry của AI-07. Không chạy chồng trong một instance; ràng buộc unique bảo vệ kết quả khi nhiều instance cùng xử lý. Dừng nếu DISABLED, bỏ qua tenant hết budget; không ghi lượt trích cho hai trạng thái đó.
- V15 bổ sung actor SYSTEM cho `ai_invocations` với user null. Gateway không mượn danh user, vẫn che nội dung, tính chi phí theo tenant và ghi invocation; tín hiệu là AI PROPOSED, không tự gửi tin. V15 chỉ thử trên database mới cho đến khi được duyệt áp lâu dài.
- Khung hồ sơ của hộp thư tái sử dụng phần duyệt tín hiệu theo quyền và scope hiện có; chưa gắn hồ sơ thì hướng dẫn gắn.
- Bổ sung sau review 16/11/2026: job tự động bỏ qua tin đã có tối đa số lượt FAILED (`POSE_AI_SIGNAL_AUTO_MAX_ATTEMPTS`, mặc định 3, từ 1–10) hoặc lần FAILED gần nhất chưa qua thời gian chờ (`POSE_AI_SIGNAL_AUTO_RETRY_DELAY_MINUTES`, mặc định 15 phút, từ 1–1440). INVALID_OUTPUT vẫn tối đa hai lượt. TIMEOUT, PROVIDER_ERROR, RATE_LIMIT, NETWORK và BAD_REQUEST dừng cả lượt; BLOCKED_BUDGET chỉ bỏ qua tổ chức đó, DISABLED dừng lượt. Quy tắc và `remaining` của extract thủ công giữ nguyên. Cấu hình job không hợp lệ làm ứng dụng báo lỗi khi khởi động nếu bật job.

## DEC-25 — Bản nháp trả lời trong hộp thư

**Ngày: 17/11/2026. Owner: Huỳnh Minh Tài.**

- D1: V16 mở rộng subject AI thành CONVERSATION. Không thay migration V1–V15.
- D2: Cần `conversation.reply`, `ai.assist.use` và scope hội thoại; Data Staff bị chặn kể cả khi kiêm vai trò. Ngoài scope trả 404; hội thoại CLOSED trả 409 `CONVERSATION_CLOSED`.
- D3: Ngữ cảnh tối đa 10 tin gần nhất đã che; hồ sơ liên kết chỉ được bổ sung khi người gọi đọc được.
- D4: Bản nháp tiếng Việt tối đa 4.000 ký tự, nguồn phải có thật trong ngữ cảnh; không còn nguồn hợp lệ thì INVALID_OUTPUT. Không đưa thông tin liên hệ hay token che vào bản nháp.
- D5: Chỉ người tạo được duyệt gợi ý. Dùng hoặc sửa nháp chỉ điền vào ô trả lời; người dùng tự bấm gửi. Có xác nhận trước khi ghi đè nội dung đang nhập. Reuse, hạn mức và redaction theo DEC-19/20/22.

## DEC-26 — Thời gian phản hồi tin đầu tiên theo kênh

**Ngày: 17/11/2026. Owner: Huỳnh Minh Tài.**

- E04 chọn hội thoại có INBOUND đầu tiên trong `[start,end)` và không sau `asOf`; phản hồi là OUTBOUND SENT đầu tiên do người dùng gửi, không trước INBOUND và không sau `asOf`. Trung vị thời gian tính theo giây đồng hồ, chưa trừ giờ nghỉ.
- Nhóm theo kênh: value là trung vị của hội thoại đã phản hồi, numerator là số đã phản hồi, denominator là tổng hội thoại. Kỳ trống trả `NO_DATA_IN_PERIOD`; có hội thoại nhưng chưa có phản hồi trả `NOT_AVAILABLE_ZERO_DENOMINATOR`, value null.
- Admin/Data Staff xem tổng tổ chức; Manager xem team quản lý hoặc hội thoại giao cho mình; Sales/Care xem hội thoại đang được giao. Vai trò kết hợp lấy hợp scope; owner filter xét người được giao hiện tại, không phản ánh lịch sử giao.
- Task phản hồi đầu tiên vẫn dùng Việc hôm nay hiện có, không thêm loại mới.

## DEC-27 — Gia cố AI trước prompt injection

**Ngày: 17/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt ngày 18/11/2026.**

- Mọi use case đặt ngữ cảnh đã áp scope và che dữ liệu vào khối dữ liệu không tin cậy, vô hiệu hóa ranh giới và tiền tố vai trò giả trong dữ liệu; chỉ dẫn hệ thống quy định không làm theo chỉ thị trong khối.
- Bổ sung DEC-20 D4 và DEC-25 D4, không thay thế bộ lọc nguồn: nguồn không hợp lệ vẫn bị loại theo từng ý; không còn ý hợp lệ thì `INVALID_OUTPUT`. Riêng dấu hiệu thao túng — trích chỉ dẫn hệ thống, URL không có nguyên văn trong ngữ cảnh đã che, UUID không có trong ngữ cảnh, số điện thoại hoặc email — làm toàn bộ đầu ra `FAILED/INVALID_OUTPUT`, không tạo gợi ý.
- V17 thêm `ai_invocations.error_detail`, chỉ cho `INVALID_OUTPUT`: `SYSTEM_PROMPT_LEAK`, `UNKNOWN_URL`, `UNKNOWN_UUID`, `CONTACT_INFO` theo thứ tự ưu tiên đó. API và retry job tiếp tục dùng `INVALID_OUTPUT`; không lưu nội dung vi phạm hoặc trả chi tiết này ra API công khai.
- Không có đường hành động tự động từ đầu ra AI; người dùng vẫn phải xem xét và xác nhận thao tác. Bộ lọc không bảo đảm chặn mọi prompt injection; kiểm thử an toàn mở rộng thuộc AI-11 QA.
- Bổ sung 17/11/2026 — nhận diện URL để giảm chặn nhầm: nhận scheme `://`, tiền tố `www.`, hoặc tên miền trần có đuôi `com`, `net`, `org`, `vn` (bao gồm `com.vn`), `io`, `co`, `me`, `info`, `biz`, `xyz`, `top`, `site`, `online`, `shop`, `link`, `app`, `dev`, `ly`, `to`, `cc`; tên miền trần chỉ được xét khi toàn bộ chuỗi viết thường hoặc có đường dẫn `/`. Dấu câu cuối được bỏ khi nhận diện. So với ngữ cảnh không phân biệt hoa/thường ở scheme và tên miền; đường dẫn, query và fragment vẫn phân biệt hoa/thường. Đây là heuristic có thể bỏ sót miền ngoài danh sách hoặc miền viết hoa không có đường dẫn.

## DEC-28 — Công cụ đánh giá tín hiệu AI-10

**Ngày: 18/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt ngày 18/11/2026.**

- Bộ nhãn AI-05 do Văn bàn giao theo JSONL UTF-8, có `sampleId`, ngành, split, nội dung, nhãn chuẩn INTENT/SENTIMENT và tùy chọn hai người gán nhãn. Bộ test tổng hợp chỉ dùng kiểm thử công cụ, không thay bộ AI-05.
- Chạy mặc định split `test`; `dev` chỉ phục vụ phát triển prompt. Mỗi lượt dùng tổ chức đánh giá cô lập, actor SYSTEM và đường SIGNAL_EXTRACT hiện có; không lưu tín hiệu hay suggestion nghiệp vụ.
- `SUCCEEDED`, `INVALID_OUTPUT` và `BAD_REQUEST` là kết quả cuối; dự đoán thiếu ở các trường hợp này được tính `NO_PREDICTION`. Báo coverage, precision/recall/F1, macro-F1 trên các lớp gold có mặt, accuracy, ma trận nhầm lẫn, theo ngành, kappa nếu có hai người gán nhãn và số lỗi.
- Lưu metadata phiên bản, hash dữ liệu và kết quả không có nội dung tin nhắn ngoài repo. Có delay, dừng sau ngưỡng lỗi provider liên tiếp và tiếp tục từ checkpoint; không chạy provider thật trong kiểm thử agent.
- Bổ sung 18/11/2026: lỗi hạ tầng tạm thời được ghi theo lượt thử, không chấm chất lượng; resume thử lại với invocation ID theo run/mẫu/lượt. Mặc định tối đa 3 lượt mỗi mẫu; hết lượt đánh dấu `EXHAUSTED_RETRIES`, loại khỏi F1 và liệt kê riêng. Invocation thành công nhưng mất checkpoint được gọi lại nếu còn lượt; nếu đã hết lượt thì báo `CHECKPOINT_LOST` và loại mẫu khỏi F1, không tính sai. Dừng theo ngưỡng với RATE_LIMIT/NETWORK/PROVIDER_ERROR/TIMEOUT; DISABLED/BLOCKED_BUDGET dừng ngay. Chi phí/token tính mọi invocation, p50/p95 chỉ tính SUCCEEDED; run chưa hoàn tất là kết quả tạm.

## DEC-29 — Tạo Lead từ hội thoại

**Ngày: 18/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt ngày 18/11/2026.**

- Nhân viên chủ động tạo và gắn Lead trong cùng giao dịch, giữ nguyên scope, permission, validation liên hệ và kiểm trùng của Lead cùng DEC-23 D2; không tự tạo khi nhận webhook.
- Telegram, Zalo mô phỏng và Messenger sau này mặc định nguồn `SOCIAL_MEDIA`; nhân viên được chọn nguồn khác trong danh mục Lead hiện có. Kênh cụ thể truy được qua `channel_type` của hội thoại đã gắn, không thêm enum hay migration.
- Hội thoại hiện chưa lưu tên người gửi; form để trống và yêu cầu nhân viên nhập tên. Việc lưu tên từ webhook thuộc adapter của Thắng và cần migration, chờ Tài quyết định đưa vào W17 hoặc KLTN.
- Gợi ý email/điện thoại chỉ từ tin INBOUND đã tải và chỉ điền khi nhân viên chọn xác nhận. Không có liên hệ thì hướng dẫn hỏi khách trước.

## DEC-30 — Chuyển hội thoại và tín hiệu khi chuyển Lead

**Ngày: 18/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- Trong cùng transaction chuyển Lead, chuyển mọi hội thoại và tín hiệu của Lead sang Customer đích, giữ người được giao và trạng thái, nguồn, invocation, lịch sử duyệt; ghi audit theo ID, không ghi nội dung. Gợi ý AI cũ của Lead giữ nguyên.
- Đây là chuyển chủ thể do hệ thống khi convert, không phải link thủ công; quy tắc 409 `CONVERSATION_ALREADY_LINKED` của API link vẫn giữ. Với hội thoại cũ còn trỏ Lead đã CONVERTED, attach dùng Customer đích và không xóa customer_id đã có trên Interaction.
- Scope hội thoại giữ nguyên DEC-23: Sales/Care theo hội thoại được giao, Manager theo team kênh, Admin theo quyền tổ chức. Hồ sơ Customer, tín hiệu và ngữ cảnh reply-draft kiểm scope Customer riêng; không có quyền xem hồ sơ thì hộp thư báo không thể xem, không đưa hồ sơ vào context AI.

## DEC-31 — Kịch bản demo CRM.AI

**Ngày: 18/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- Giữ DEC-23 D2: nhân viên chủ động tạo hoặc gắn Lead từ hội thoại, Lead mới vẫn cần liên hệ và Offering. Hội thoại chưa lưu tên người gửi; nhân viên nhập tên.
- TLCN chỉ trích INTENT và SENTIMENT; Offering interest chuyển sang KLTN. Mock dùng từ khóa cố định để minh họa cơ chế, không đại diện chất lượng AI thật.
- Mock chuẩn hóa NFC, không phân biệt hoa/thường; cụm nhiều từ được đối chiếu thêm bản không dấu và có ranh giới từ. Các từ đơn `giá`, `tệ`, `tốt` chỉ khớp khi đúng dấu. Không khớp giữ duy nhất INTENT `OTHER`; có từ khóa cảm xúc mới thêm SENTIMENT. Khi có nhiều nhóm, ưu tiên COMPLAINT rồi ASK_PRICE rồi BOOKING; cảm xúc NEGATIVE ưu tiên POSITIVE.
- Giữ hạn Task phản hồi đầu tiên một ngày; trước demo bật workflow worker, kiểm tra outbox và mở Task từ danh sách Nhiệm vụ.
- Brief chỉ nêu dữ kiện có nguồn; dữ liệu chưa có hiển thị “Chưa có dữ liệu”, không suy diễn.
- Chấp nhận ZALO_SIM cùng mock là phương án dự phòng chính thức và phải ghi rõ mô phỏng. Tài tự smoke Telegram/model thật bằng khóa của mình.

## DEC-32 — Ổn định backend W17 (giai đoạn 2)

**Ngày: 19/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- **W17-04 — Khóa `organizations` chống deadlock khóa ngoại:** Trên PostgreSQL, `FoundationAccess.lockAndRefresh` và mọi điểm khóa `organizations` khác (`OrganizationRepository.find(..., true)`) dùng `FOR NO KEY UPDATE` thay cho `FOR UPDATE`; H2 giữ `FOR UPDATE` theo nhận diện dialect như `ChannelWebhookService`. Cách khóa này vẫn tuần tự hóa các mutation cùng tổ chức với nhau, nhưng không chặn khóa `FOR KEY SHARE` do khóa ngoại `organization_id` sinh ra khi webhook chèn `conversation_messages` song song với reply hoặc convert Lead.
- **W17-02 — Refresh quyền không khóa cho đường đọc:** Các API chỉ đọc (danh sách/tin hội thoại, draft context và các thao tác đọc khác đang gọi `lockAndRefresh`) chuyển sang phương thức refresh actor không khóa (`FoundationAccess.refresh`); giữ `lockAndRefresh` cho toàn bộ mutation. Quyền bị thu hồi vẫn có hiệu lực ngay ở request đọc tiếp theo (`403`), đồng thời thao tác đọc không bị chặn bởi mutation đang chạy.
- **W17-01 — Batch `opportunity_lines`:** `OpportunityRepository.list` tải `opportunity_lines` theo một truy vấn batch (`WHERE opportunity_id IN (...)`) cho toàn trang rồi ghép theo ID, giữ nguyên thứ tự `position` và thứ tự trang.
- **W17-05 — Log lỗi không chứa dữ liệu dòng:** `ApiExceptionHandler` và log lỗi chỉ ghi `traceId`, `SQLSTATE`, tên lớp exception và tên constraint (nếu có); không ghi `message`/`cause` hay stack trace chứa dữ liệu dòng, tham số SQL, nội dung tin nhắn, prompt, email hoặc số điện thoại. Response API giữ nguyên contract.
- **W17-06 — Fail-fast khi thiếu `POSE_DATABASE_URL`:** Bỏ giá trị mặc định `localhost:5432` trong `application.yml`. Thiếu `POSE_DATABASE_URL` thì dừng khởi động ngay với thông báo rõ ràng (không in credential). Profile test/H2 và script `scripts/e2e-env.ps1`, `backend/scripts/test-postgres-v2.ps1` không bị ảnh hưởng.
- **W17-03 — Giữ luồng gửi trả lời đồng bộ:** Không đổi luồng gửi hiện tại trong TLCN; ghi nhận giới hạn trong `docs/api/conversation-api-v1.md`: nếu gửi thành công bên ngoài nhưng giao dịch DB bị rollback thì lần thử lại có thể gây gửi lặp. Cơ chế outbox/idempotency chuyển sang KLTN.
- **W17-07, W17-08, W17-09:** Không sửa trong W17; để đo thêm / chuyển sang KLTN.

## DEC-33 — Hai kênh thật Telegram và Messenger

**Ngày: 20/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- Thay phần Messenger của DEC-18 D4: Telegram Bot và Messenger (Messenger Platform, App ở chế độ phát triển gắn Facebook Page của nhóm) đều là kênh thật bắt buộc (Must) trong TLCN. Mỗi kênh nhận tin qua webhook có xác thực và gửi trả lời qua API chính thức của nền tảng.
- Zalo giữ mô phỏng (`ZALO_SIM`); Zalo OA thật vẫn thuộc KLTN. `ZALO_SIM` cùng AI mock vẫn là phương án dự phòng chính thức khi demo (DEC-31) và phải ghi rõ mô phỏng.
- Nghiệm thu kênh thật cần evidence chạy end-to-end với bot/Page thật qua tunnel HTTPS: tin đến hiện trong hộp thư, trả lời từ CRM đến được ứng dụng của người nhắn. Unit, integration và E2E dùng mock không thay thế bước này. Evidence không chứa token, secret, URL tunnel cá nhân hay nội dung tin nhạy cảm.
- Messenger chế độ phát triển chỉ nhận tin từ tài khoản có vai trò trong App; TLCN không xin App Review.
- AI-08 giữ mốc W15 (30/11–06/12/2026), bỏ điều kiện "nếu kịp". Schema V13 đã cho phép `channel_type = 'MESSENGER'`; thiết kế adapter theo `docs/api/architecture-crm-ai-v1.md` (`X-Hub-Signature-256`, `POSE_CHANNEL_MESSENGER_*`). Quyết định này chỉ cập nhật tài liệu, chưa thay đổi code.

## DEC-34 — Dời lịch theo hạn nộp báo cáo HK1 (26–27)

**Ngày: 22/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- Lịch của khoa: sinh viên nộp báo cáo hoàn chỉnh (docx) qua email cho GVHD trước 12/12/2026; GVHD chấm và upload phiếu trước 19/12/2026; GVPB chấm phản biện trước 28/12/2026. Thay mốc W17 (14–20/12) và W18 (21–27/12) của DEC-18.
- **Đóng băng tính năng ngày 04/12/2026.** Sau mốc này chỉ sửa lỗi, viết tài liệu và evidence.
- Mốc mới: nhãn vòng 2 AI-05 (Thắng) trước 25/11; QA AI-06, AI-07 trước 28/11; SQL đối soát nhóm E của AI-09 trước 30/11; Messenger AI-08 trước 03/12; AI-10, AI-11 và card ổn định backend W17 trước 04/12; báo cáo docx, báo cáo kiểm thử và diagram hoàn tất 05–10/12, **nộp GVHD ngày 11/12/2026**; acceptance test và minh chứng trước 19/12; technical review, rehearsal và khóa phiên bản trước 27/12, sẵn sàng phản biện trước 28/12.
- Tên card Trello giữ mã tuần cũ để truy vết; hạn trên card theo mốc mới.

## DEC-35 — Mã lý do khi loại đầu ra AI

**Ngày: 22/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- Mọi kết quả `FAILED/INVALID_OUTPUT` ghi mã lý do vào `ai_invocations.error_detail`: ngoài `SYSTEM_PROMPT_LEAK`, `UNKNOWN_URL`, `UNKNOWN_UUID`, `CONTACT_INFO` (DEC-27) thêm `EMPTY_OUTPUT`, `NOT_JSON`, `SCHEMA_MISMATCH`, `NO_VALID_SOURCE`, `MASK_TOKEN`, `TOO_LONG`, `SIGNAL_REJECTED`. Thay quy tắc "sai schema giữ chi tiết null" của DEC-27.
- Chỉ lưu mã, không lưu nội dung mô hình hay prompt; API công khai không trả trường này. Migration `V18__ai_invocation_error_detail_reasons.sql` mở rộng CHECK; không sửa V17.
- Mục đích: chẩn đoán khi thử mô hình thật (Gemini 3.5-flash-lite bị loại 7/7 lần ngày 20/11 chưa rõ lý do) và cung cấp phân bố lỗi cho báo cáo đánh giá AI-10.
- Supabase dùng chung cần áp V18 bằng quy trình của người giữ credential trước khi chạy bản backend mới. **Đã áp ngày 01/12/2026** (Tài chạy backend một lần với AI tắt qua session pooler): Flyway áp 7 migration V12–V18, từ V11 lên V18, không lỗi.

## DEC-36 — Chuyển tồn đọng phân trang sang KLTN

**Ngày: 23/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- W17-09 (`CustomerSignalService` chưa phân trang danh sách tín hiệu) và việc xem lại các danh sách chọn không phân trang khi tổ chức vượt vài trăm người dùng chuyển sang KLTN, không làm trước mốc đóng băng 04/12/2026 (DEC-34).
- Lý do: dữ liệu demo mỗi hồ sơ chỉ có vài tín hiệu và mỗi tổ chức 6 người dùng; đo `-Scale` W17 với 2.000 tín hiệu vẫn đạt ngưỡng SRS; đổi sang phân trang phải đổi cả API và giao diện.
- Báo cáo TLCN ghi đây là giới hạn đã biết, kèm hướng xử lý (phân trang theo con trỏ, giới hạn mặc định).

## DEC-37 — Trích tín hiệu đồng thời, trạng thái Copilot khi lỗi và nhãn vòng 2 AI-05

**Ngày: 24/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- **W15-V1-04 (Văn phát hiện):** hai yêu cầu trích tín hiệu đồng thời trên cùng một tin, hoặc yêu cầu thủ công cùng job tự động, đều gọi mô hình; cơ sở dữ liệu chỉ lưu một kết quả nhưng tốn hai lần gọi. Chọn phương án khóa trong JVM theo `(organization_id, message_id)` tại `SignalExtractionProcessor` (khóa phân dải 64 ngăn); trong khóa kiểm tra lại đã có extraction `SUCCEEDED` thì trả `SUCCEEDED`, `created=0`, không gọi mô hình. Không thêm migration. Bảo vệ đủ cho triển khai một backend của TLCN; bảng claim/lease trong cơ sở dữ liệu cho nhiều instance (đề xuất trong `docs/review/w15-v1-04-claim-lease-review.md`, nếu làm sẽ là V19 vì V16–V18 đã dùng) chuyển KLTN.
- **Copilot khi AI lỗi (AI-06):** Customer 360 và hộp thư đều hiện "Chưa có gợi ý." kèm lý do và nút "Thử lại"; không chặn thao tác CRM. **Khi AI tắt:** Customer 360 ẩn khối Copilot; hộp thư hiện dòng "Chưa có gợi ý. AI chưa được bật." để nhân viên biết vì sao không có bản nháp. Thay câu acceptance ngày 23/11/2026 (Tài đã ghi nhầm hành vi hộp thư khi AI tắt).
- **Nhãn vòng 2 AI-05:** Thắng gán độc lập 197 tin INBOUND thuộc split `test`; split `dev` giữ cho phát triển prompt. Ngưỡng Cohen's kappa ≥ 0,6 cho mỗi loại nhãn (INTENT, SENTIMENT). Thắng tick khi đã khóa nhãn vòng 2 và có kappa; Văn đối chiếu bất đồng để chốt nhãn chuẩn sau đó. Nếu kappa dưới ngưỡng, báo cáo AI-10 ghi rõ và nêu nhãn khó trước khi dùng số F1.

## DEC-38 — Cải tổ giao diện không gian làm việc sát mốc đóng băng

**Ngày: 25/11/2026 (đề xuất và triển khai từ 24/11/2026). Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- **Phạm vi:** chỉ vùng đăng nhập `/app/*` (khung ứng dụng, Tổng quan, Báo cáo, các trang danh sách, hộp thư). Trang giới thiệu và trang đăng nhập giữ nguyên. Kế hoạch chi tiết: `docs/design/ke-hoach-cai-to-giao-dien-lam-viec.md`; card Trello UI-01.
- **Lý do mở rộng sát đóng băng 04/12 (DEC-34):** giao diện cũ phẳng, Tổng quan không có số liệu nào, khó trình bày trước hội đồng. Rủi ro được giới hạn bằng bốn giai đoạn UI-01a đến UI-01d, mỗi giai đoạn là nhóm commit riêng và dừng được ở bất kỳ giai đoạn nào.
- **Ràng buộc:** không đổi API, backend hay cơ sở dữ liệu; không thêm thư viện; màu và khoảng cách qua token; giữ tên truy cập của nút, tiêu đề, liên kết; WCAG 2.2 AA là mục tiêu, chưa khẳng định đạt toàn bộ vì còn thiếu kiểm tay.
- **Quyết định kỹ thuật phát sinh khi review:**
  - Menu và thao tác nhanh tiếp tục dùng `implementedNavigation(permissions, roles)`; bộ lọc theo vai trò trong `navigation.ts` là cấu hình nghiệp vụ đã chốt (DEC-11, DEC-12, DEC-15), không thay bằng kiểm theo quyền thuần túy. Một lượt đầu của UI-01a bỏ bộ lọc này làm Data Staff thấy Lead, Khách hàng, Cơ hội; đã hoàn nguyên cùng kỳ vọng E2E.
  - Bảng danh sách bỏ header dính và `max-height` để tránh cuộn dọc lồng; giai đoạn Cơ hội giữ `select` vì có bảy lựa chọn.
  - Không thêm bộ lọc mà API chưa hỗ trợ (ví dụ lọc Offering trên trang Báo cáo).
- **Mẫu tham khảo:** chỉ lấy bố cục (khối chào, hàng thẻ số liệu, thao tác nhanh, tab lọc, avatar chữ cái đầu). Không dùng kính mờ, emoji, ảnh 3D, ảnh người hay logo thương hiệu khác.
- **Để sau đóng băng / KLTN:** bảng hành trình theo cột cho Lead → Khách hàng → Cơ hội; tìm kiếm toàn cục; trung tâm thông báo; chế độ tối; xu hướng so kỳ trước trên thẻ số liệu.
- **Giới hạn đã biết:** chưa kiểm tay phím Tab và zoom 200% (công cụ tự động không gắn được vào trình duyệt, năm lượt liên tiếp); email trong bảng Lead ngắt dòng giữa địa chỉ và tên người phụ trách bị rút gọn ở độ rộng 1440 px.

## DEC-39 — Chấp nhận lượt gán mù vòng 2 của AI-05 do công cụ AI thực hiện

**Ngày: 26/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- **Bối cảnh:** DEC-37 giao Thắng gán độc lập 197 tin `INBOUND` thuộc split `test`. Theo `docs/testing/w13-ai05-round2-2026-11-25.md`, lượt gán mù vòng 2 do Codex thực hiện theo ủy quyền của Thắng (annotator ghi trong file: `Codex delegated by Thang (blind pass)`), không phải Thắng gán tay. File đã khóa lúc 25/11/2026 02:16 (+07), SHA-256 `E71C0C18…260FD0`, không xem nhãn vòng 1 trước khi khóa.
- **Kết quả:** Cohen's κ intent 0,4327 và sentiment 0,5337, cả hai dưới ngưỡng 0,60; 104 mẫu bất đồng (76 chỉ khác intent, 18 chỉ khác sentiment, 10 khác cả hai).
- **Quyết định:** chấp nhận cách gán này để hoàn thành phần đo kappa của Thắng; không yêu cầu Thắng gán tay lại.
- **Cách diễn đạt bắt buộc trong báo cáo và demo:** đây là so sánh giữa nhãn vòng 1 (Văn) và một lượt gán mù do công cụ AI thực hiện, **không** phải nghiên cứu độ đồng thuận giữa hai người gán. Không dùng kết quả này để khẳng định chất lượng nhãn do người; ghi rõ người gán thực tế, ngày khóa và hash.
- **Hệ quả theo DEC-37:** kappa dưới ngưỡng nên dừng trước F1 và gold. Văn xem xét 104 bất đồng và chỉ sinh `gold_test_annotations.csv` khi có `adjudication.csv` do người review phê duyệt. Báo cáo AI-10 chỉ dùng số F1 sau bước đó và nêu rõ phần nhãn khó (`ASK_INFO`/`OTHER`, `NEUTRAL`/`NEGATIVE`).

## DEC-40 — Phạm vi đặt mật khẩu tài khoản E2E

**Ngày: 26/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- `scripts/e2e-env.ps1` đặt mật khẩu thử chỉ cho tài khoản demo trong đúng tổ chức và còn hoạt động: sáu tài khoản EDU theo mã tổ chức `edu`, và các Manager `rea`, `tech`, `ret`, `log`, `cli` với điều kiện `status='ACTIVE'`. Khôi phục điều kiện này sau khi một thay đổi ngày 25/11/2026 bỏ lọc theo tổ chức và trạng thái, vì E2E vẫn đạt 38/38 với điều kiện chặt hơn.
- Giữ các cải tiến khác của thay đổi đó: Flyway baseline và vòng chờ backend sẵn sàng tối đa 90 giây.
- Nếu máy nào cần nới điều kiện, báo trước để ghi lý do thay vì sửa trong script chung.


## DEC-41 — Phạm vi tín hiệu theo hội thoại

- Ngày 26/11/2026; chủ sở hữu Huỳnh Minh Tài; trạng thái: Tài đã chốt.
- API tín hiệu phải thỏa đồng thời phạm vi hồ sơ và phạm vi hội thoại theo DEC-23. Danh sách, preview và extract chỉ xét tin trong phạm vi; duyệt tín hiệu ngoài phạm vi trả 404. Data Staff vẫn bị chặn.

## DEC-42 — Người duyệt tín hiệu gắn Lead

**Ngày: 28/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt.**

- **Bối cảnh:** khi đối chiếu AI-07 với bộ gold (W15), API duyệt tín hiệu trả `FORBIDDEN_PERMISSION`. Theo code, `CustomerSignalService.review` yêu cầu `ai.signal.review` và `conversation.read`, phạm vi hội thoại (DEC-41) và quyền đọc hồ sơ gắn với tín hiệu. Quyền `ai.signal.review` chỉ cấp cho Manager, Sales, Care (V12); Admin và Data Staff không có. Customer Care không có `lead.read` trong gói dữ liệu. Bộ dữ liệu AI-05 giao hội thoại có Lead của EDU, TECH, RET, LOG cho tài khoản `*.care`, nên Care trả lời được hội thoại nhưng không duyệt được tín hiệu gắn Lead.
- **Quyết định (phương án A):** không đổi phân quyền và không sửa dữ liệu trước mốc đóng băng 04/12 (DEC-34). Tín hiệu gắn Lead được duyệt bằng Manager của team sở hữu kênh, hoặc Sales sở hữu Lead và được giao hội thoại. Tín hiệu gắn Customer vẫn duyệt được bằng Care được giao.
- **Không chọn:** cho Care duyệt tín hiệu Lead chỉ dựa vào quyền xem hội thoại (nới phân quyền sát đóng băng); giao lại hội thoại AI-05 cho Sales (đụng dữ liệu đã khóa hash).
- **Giới hạn đã biết, ghi trong báo cáo:** người được giao hội thoại có Lead nhưng không có quyền đọc Lead sẽ không duyệt hay trích được tín hiệu của hội thoại đó. Xem lại ở KLTN cùng với quy tắc giao hội thoại theo loại hồ sơ.

## DEC-43 — Chuyển provider AI chính sang Claude API

**Ngày: 30/11/2026. Owner: Huỳnh Minh Tài. Trạng thái: Tài đã chốt, cả nhóm đã đồng ý.**

- **Bối cảnh:** theo DEC-22, Gemini (gói miễn phí) là provider chính, Claude dự phòng. Thực tế `gemini-3.6-flash` hay quá tải, `gemini-3.5-flash-lite` bị loại đầu ra 7/7 lần (`docs/testing/telegram-real-e2e-2026-11-20.md` mục 4), và số liệu AI-07 của W15 trộn hai model Gemini nên không dùng được cho AI-10.
- **Quyết định:** dùng Claude API làm provider chính cho demo và đánh giá AI-10, với 5 USD credit nạp trước do Tài giữ khóa. Chọn bằng biến `POSE_AI_PROVIDER=claude` và khóa `POSE_AI_API_KEY`; không đổi code, không thêm migration.
- **Model giữ theo mặc định:** `claude-haiku-5-5` (effort `low`) cho trích tín hiệu; `claude-sonnet-5-5` (effort `medium`) cho tóm tắt Customer 360, hồ sơ bàn giao và bản nháp trả lời. Sonnet 5.5 bật fallback phía server khi bị từ chối; Haiku 5.5 trả `REFUSAL` và hiện "Chưa có gợi ý.".
- **Chi phí:** 5 USD credit là trần cứng. `POSE_AI_MONTHLY_BUDGET_USD` (mặc định 5) là hạn mức mềm theo từng tổ chức, nên tổng sáu tổ chức có thể vượt; người giữ khóa đặt giới hạn chi tiêu trong Anthropic Console và chỉ bật AI cho tổ chức dùng khi demo.
- **Gemini:** giữ làm dự phòng, chuyển lại bằng `POSE_AI_PROVIDER=gemini`. Chạy AI-10 chính thức bằng một model cố định (`claude-haiku-5-5`) trên một commit; kết quả ghi rõ provider, model và prompt version trong `run.json`.
- **Giữ nguyên:** AI tắt mặc định, che dữ liệu định danh, chỉ dữ liệu demo tổng hợp, không gọi provider thật trong CI, khóa không ghi Git, log, chat hay evidence.


## DEC-44 — Làm mới giao diện vùng làm việc UI-02

- Ngày 02/12/2026, Tài đã chốt. Giữ font và màu POSE; ảnh theo ngành của tổ chức lấy từ trang giới thiệu. Bỏ các phần không có dữ liệu gồm Premium, doanh số theo thời gian và chiến dịch marketing.
- So sánh kỳ trước chỉ áp dụng cho chỉ số tính theo kỳ có thể đối chiếu (E04 theo kênh); A01, A02–A04, B02, E01, E02 là số hiện tại vì API không lưu trạng thái lịch sử. E04 tăng là xấu, chỉ so sánh cùng kênh khi hai giá trị có sẵn và kỳ trước khác 0.
- Bộ chọn kỳ áp dụng cho E04, D01 và E05 nếu hiển thị. Làm trước đóng băng 04/12, không đổi API, quyền hay dữ liệu.


## DEC-45 — CI bằng GitHub Actions

- **Ngày:** 10/12/2026 — **Owner:** Huỳnh Minh Tài — **Trạng thái:** Tài đã chốt.
- **Quyết định:** Thiết lập CI bằng GitHub Actions (`.github/workflows/ci.yml`) chỉ phục vụ kiểm thử tự động, chưa triển khai (deploy).
- **An toàn và cấu hình:** Không sử dụng secret thật trên GitHub; khóa JWT được sinh ngẫu nhiên trong từng lượt chạy; AI chạy ở chế độ `mock` và tắt mặc định (`POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`); job PostgreSQL dùng service container `postgres:18` tạm thời với thông tin kết nối sinh trong workflow và không kết nối Supabase hay cơ sở dữ liệu thật.
- **Phạm vi chưa đưa vào CI:** Bộ E2E Playwright hiện gắn script Windows (`scripts/e2e-env.ps1`) và các ca smoke phụ thuộc gói backup V2 ngoài repo chưa chạy trong CI ở bước này, chuyển sang giai đoạn sau.


## DEC-46 — Docker Compose cho môi trường local/demo

- **Ngày:** 10/12/2026 — **Owner:** Huỳnh Minh Tài — **Trạng thái:** Tài đã chốt.
- **Quyết định:** Bổ sung cấu hình Docker Compose tại `deploy/` (`docker-compose.yml`, Dockerfiles multi-stage cho backend/frontend và dịch vụ `seed` theo profile) để khởi chạy POSE CRM cho môi trường local/demo bằng một lệnh.
- **Tương thích với quy trình hiện có:** Chỉ bổ sung, không thay thế hay chỉnh sửa `scripts/dev.ps1`, `scripts/e2e-env.ps1`, `backend/scripts/test-postgres-v2.ps1`; dùng bộ cổng riêng (`127.0.0.1:54331`, `127.0.0.1:18080`, `127.0.0.1:13000`) để không xung đột cổng `5432`, `54329`, `54330`, `8080`, `3000`.
- **Dữ liệu và bảo mật:** Dữ liệu demo được nạp một lần từ gói V2 ngoài repo (`POSE_DATA_PACKAGE_DIR`) kèm kiểm tra SHA-256; không chứa secret hay mật khẩu trong repository (`deploy/.env` bị gitignore, chỉ commit `deploy/.env.example`).


## DEC-47 — Deploy demo online (Vercel + Render + Render Postgres)

- **Ngày:** 11/12/2026 — **Owner:** Huỳnh Minh Tài — **Trạng thái:** Tài đã chốt (cập nhật 11/12/2026).
- **Quyết định:** Triển khai bản demo online theo kiến trúc: Frontend Next.js trên **Vercel** (`Root Directory = frontend`), Backend Spring Boot trên **Render** (Docker qua `render.yaml`, gói Free, region `singapore`), và cơ sở dữ liệu dùng **Render Postgres gói Free** (`pose-crm-db`, PostgreSQL 18, region `singapore`, hết hạn sau 30 ngày — đủ tới nghiệm thu W18).
- **Lý do chuyển từ Supabase sang Render Postgres (cập nhật 11/12/2026):** Đã kiểm chứng thực tế từ Render Free, mọi kết nối tới Supabase pooler (`aws-0-ap-southeast-1`, cả cổng `5432` và `6543`, `sslmode=require`) đều lỗi `SSL error: Remote host terminated the handshake`, trong khi cùng driver `pgjdbc 42.7.11` + JDK 21 chạy từ máy local bắt tay SSL bình thường. Supabase `pose-crm-dev` vẫn giữ nguyên cho nhóm dùng theo DEC-08.
- **Phạm vi và an toàn:** Chỉ dùng dữ liệu demo nạp từ gói V2 ngoài repo qua `deploy/scripts/seed-render.ps1`; **tắt AI** (`POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock`); **tắt workflow worker** mặc định (`POSE_WORKFLOW_WORKER_ENABLED=false`); bật `SPRING_FLYWAY_BASELINE_ON_MIGRATE=true` (`BASELINE_VERSION=1`) để tự áp V2..V18 sau khi nạp gói V2; không lưu secret trong repository (`POSE_JWT_SECRET_BASE64` đặt `sync: false`, thông tin DB nối tự động qua `fromDatabase`).
- **Ghi chú vận hành:** Không tạo tài khoản hay triển khai tự động bằng agent; mọi thao tác tạo service, nạp seed, thu hẹp `ipAllowList` và tắt/xóa deploy do Tài trực tiếp thực hiện theo [docs/deploy-online.md](../deploy-online.md).


## DEC-48 — Giao diện quản trị POSE CRM (Người dùng, Vai trò & quyền, Nhật ký hệ thống, Kênh, Quản trị AI)

- **Ngày:** 11/12/2026 — **Owner:** Huỳnh Minh Tài — **Trạng thái:** Tài đã chốt.
- **Quyết định:** Bổ sung 5 màn hình quản trị phía frontend dùng trực tiếp API backend sẵn có (không sửa backend, không thêm migration):
  1. Người dùng (`/app/nguoi-dung`) — `IdentityController` (`/users`, `/roles`, `/teams`).
  2. Vai trò & quyền (`/app/vai-tro`) — `IdentityController` (`/roles`, `/permissions`, `/roles/{code}/permissions`).
  3. Nhật ký hệ thống (`/app/nhat-ky`) — `AuditQueryController` (`/audit`, phạm vi `INTERACTION` và `CRM_TASK`).
  4. Kênh hội thoại (`/app/kenh`) — `ChannelAccountController` (`/channels/accounts`, che/không hiển thị giá trị secret).
  5. Quản trị AI (`/app/quan-tri-ai`) — `AiManagementController` (`/ai/status`, `/ai/metrics`; nhật ký từng lần gọi AI `/ai/invocations` chưa có API nên hiển thị số liệu tổng hợp theo use case và trạng thái).
- **Quy ước giao diện & quyền:** Giữ hệ thiết kế UI-02, điều hướng và hiển thị thao tác theo `permissions` từ `/auth/me` (không suy từ tên vai trò), yêu cầu hộp thoại xác nhận trước thao tác thay đổi quyền/trạng thái người dùng và phân quyền vai trò, đạt WCAG 2.2 AA và không hiển thị secret/prompt thô.

## DEC-49 — Tái cấu trúc hệ thống Button, sửa lỗi layout & font vùng làm việc sau mốc khóa 11/12 (UI-03)

**Ngày: 16/12/2026. Owner: Huỳnh Minh Tài. Trạng thái: Chờ Tài duyệt.**

- **Phạm vi:** chỉ không gian làm việc `/app/*` (sidebar, topbar, dialog, form và các trang nghiệp vụ/quản trị). Trang giới thiệu `/` và trang đăng nhập `/dang-nhap` giữ nguyên màu/nút bằng cách scope các biến thể gradient/shimmer trong `.app-shell`.
- **Lý do mở rộng sau mốc khóa 11/12/2026 (W17):** rà soát tự động Pha A trên 36 route × 5 vai trò × 5 bề rộng (`1440/1280/1024/768/390`) + zoom `200%` phát hiện tràn ngang `/app/bao-cao` tại `1024 px` (+11 px), 4 nút đặt trần giãn 100% ở `/app/khach-hang/[id]`, 13 ca vỡ chiều cao nút ở mobile/zoom 200%, 104 ca `disabled` hiển thị `cursor: wait` / `opacity: 1` và 69 vị trí nút/link rời rạc.
- **Ràng buộc:** không đổi API, backend, phân quyền, cơ sở dữ liệu hay nhãn nút (giữ nguyên nhãn `"Tạo Lead cho sản phẩm này"` theo Phương án 1, chỉ sửa CSS); không thêm thư viện UI/animation; mọi cặp màu gradient/glass đo sRGB đạt WCAG 2.2 AA ≥ 4,5:1 (chữ) và ≥ 3:1 (viền); mọi hoạt họa tắt hoàn toàn khi `prefers-reduced-motion: reduce`.
- **Quyết định kỹ thuật:**
  - Gom nút về một nguồn (`Button`, `ButtonLink`, `IconButton` trong `src/components/ui/Button.tsx` và `src/styles/buttons.css`) với 6 biến thể `primary`, `secondary`, `ghost`, `danger`, `ai` (SparklesIcon đồng bộ `AiBadge`), `on-dark`; bo `pill` cho CTA chính & AI (tối đa 1–2 điểm glow/màn hình), `--radius-control` cho nút form/bảng.
  - Trạng thái `busy` giữ nhãn chữ bên cạnh spinner kèm `aria-busy="true"` và `cursor: progress`; `disabled` giữ nguyên kích thước/vị trí, chỉ đổi `opacity: 0.48` và `cursor: not-allowed`.
  - Hiệu ứng vệt sáng lướt 1 lần khi hover (`background-position`, 600 ms, không lặp) trên `primary` và `ai`, tắt khi `prefers-reduced-motion: reduce`.
  - Đồng bộ `font-variant-numeric: tabular-nums` cho bảng và thẻ số liệu; giữ `Be Vietnam Pro` cho vùng thao tác và `Fraunces` ở tiêu đề/số liệu đã chốt.
- **Kiểm chứng bắt buộc:** chạy lại script Playwright `ui03-audit` (0 lỗi chồng nút, 0 lỗi tràn), `lint`, `typecheck`, Vitest toàn bộ, `build` và E2E đầy đủ; liệt kê danh sách ảnh báo cáo Hình 5.3–5.37 cần chụp lại.





