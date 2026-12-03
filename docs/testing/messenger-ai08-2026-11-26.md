# W15 AI-08 — Messenger development mode

Nhánh `Thắng` · Kiểm chứng ngày 26/11 và 03/12/2026. **Live E2E hai chiều đã đạt ngày 03/12/2026.** [Kết quả live hai chiều và dọn môi trường](#ket-qua-live).

## Đã triển khai

- Thêm `MESSENGER` vào API cấu hình channel account hiện có; `externalAccountId` là Facebook Page ID, `secretRef` chỉ lưu tên biến môi trường App Secret. Không thêm migration và không sửa V1–V16.
- Thêm `GET /api/v1/channels/messenger/webhook` để xác minh Meta callback bằng verify token riêng và trả `hub.challenge` dạng text.
- Mở `POST /api/v1/channels/messenger/webhook` cho Meta; kiểm tra chữ ký `X-Hub-Signature-256` trên raw body bằng HMAC-SHA256, đối chiếu constant-time trước khi ghi dữ liệu.
- Chuẩn hóa tin text Messenger vào cùng luồng Conversation, Message, Interaction, outbox và chống trùng theo `message.mid`; bỏ qua echo và event không phải tin text.
- Thêm adapter gửi reply qua Graph API. Page token được gửi ở `Authorization: Bearer`, không đặt trên URL; lỗi provider trả mã chung, không ghi nội dung response hoặc token vào log. Reply bị chặn trước khi gọi Graph API khi tin inbound gần nhất quá 24 giờ.
- Cập nhật contract Conversation API, hướng dẫn biến môi trường và Backend README. ZALO_SIM vẫn là kênh mô phỏng; không có thay đổi UI.

## Kiểm chứng tự động

Chạy trên JDK 22.0.2, Maven 3.9.15; bộ integration dùng H2 trong bộ nhớ, không kết nối PostgreSQL, Supabase hoặc Meta thật.

```powershell
mvn -pl backend -am `
  '-Dtest=MessengerReplyAdapterTest,ConversationApiIntegrationTest,ConversationWorkflowIntegrationTest,JdbcConversationMessageProcessorTest,ChannelWebhookServiceTest' `
  '-Dsurefire.failIfNoSpecifiedTests=false' test
```

Kết quả focused test: **17/17 PASS, 0 failure/error/skip**.

| Suite | Kết quả | Nội dung liên quan |
|---|---:|---|
| `ConversationApiIntegrationTest` | 10/10 | Meta account type, chữ ký hợp lệ/sai, không ghi dữ liệu khi signature sai, retry không trùng, GET challenge, chặn reply quá 24 giờ |
| `ConversationWorkflowIntegrationTest` | 1/1 | Outbox `MESSAGE_RECEIVED` tạo Task “Phản hồi đầu tiên” cho owner theo workflow hiện có |
| `JdbcConversationMessageProcessorTest` | 1/1 | Idempotency và xử lý owner/Task của outbox |
| `ChannelWebhookServiceTest` | 2/2 | Regression webhook chung |
| `MessengerReplyAdapterTest` | 3/3 | Graph endpoint/version, bearer token header, message ID phản hồi, lỗi provider được che, thiếu token không gọi provider |

Đã thử full backend suite nhưng các test không thuộc W15 cần mở HTTP server loopback bị môi trường Windows sandbox từ chối (`Unable to establish loopback connection`); lượt full suite được dừng. Không dùng kết quả đó để kết luận full backend suite pass.

## Trạng thái ban đầu tại 26/11 — chưa kiểm chứng live

Khi ghi nhận ngày 26/11, ba biến `POSE_CHANNEL_MESSENGER_APP_SECRET`, `POSE_CHANNEL_MESSENGER_VERIFY_TOKEN` và `POSE_CHANNEL_MESSENGER_PAGE_TOKEN` chưa có trong process; Meta App/Page chưa được tạo, chưa mở HTTPS tunnel và chưa nhận/gửi tin thật. Trạng thái mới nhất được cập nhật ở cuối tài liệu.

### Các bước để đóng kiểm thử live

1. App development và Page demo đã được tạo/nối; kiểm tra tài khoản gửi thử có vai trò Admin/Developer/Tester của app. Giữ Page Access Token, App Secret và verify token ngoài repo/Trello/chat.
2. Trong cửa sổ backend local dùng database test cô lập, nhập kín ba biến môi trường theo [hướng dẫn chạy local](../huong-dan-chay-local.md#biến-môi-trường-crmai). Tạo channel account `MESSENGER` với Page ID demo, team/owner test và `secretRef=POSE_CHANNEL_MESSENGER_APP_SECRET`.
3. Chỉ sau khi được duyệt, mở HTTPS tunnel tới cổng backend `8080` và đăng ký callback chính xác `/api/v1/channels/messenger/webhook` với verify token; subscribe Page field `messages`.
4. Tài khoản Tester gửi một tin mới tới Page. Xác nhận một tin INBOUND trong Inbox, Interaction và Task phản hồi đầu tiên; nhân viên trả lời trong cửa sổ 24 giờ, rồi người thử xác nhận nhận được tin trả lời trên Messenger.
5. Ghi evidence đã khử dữ liệu nhạy cảm: mã kết quả/giờ chạy, trạng thái inbox/outbox và xác nhận nhận reply. Không lưu token, App Secret, URL tunnel, nội dung chat hoặc screenshot chứa dữ liệu cá nhân. Gỡ webhook, dừng tunnel/backend và xóa biến khỏi process sau khi chạy.

## Tham chiếu

- Contract: `docs/api/conversation-api-v1.md`
- Hướng dẫn biến môi trường và giới hạn live: `docs/huong-dan-chay-local.md`
- Comment/DEC-33 trên Trello: dev mode, Page tester, không App Review.

## Ghi nhận 03/12/2026 — focused test và chuẩn bị live E2E

- Trên nhánh `Thắng`, chạy lại bộ focused test bằng JDK 22.0.2 và Maven 3.9.15:

  ```powershell
  mvn -pl backend -am `
    '-Dtest=MessengerReplyAdapterTest,ConversationApiIntegrationTest,ConversationWorkflowIntegrationTest,JdbcConversationMessageProcessorTest,ChannelWebhookServiceTest' `
    '-Dsurefire.failIfNoSpecifiedTests=false' test
  ```

- Kết quả: **17/17 PASS, 0 lỗi, 0 bỏ qua**. Bao gồm webhook hợp lệ/sai chữ ký, không ghi dữ liệu khi chữ ký sai, chống trùng, verify challenge, giới hạn cửa sổ reply, worker Task phản hồi đầu tiên và Graph API adapter. Bộ test dùng H2/Mockito, không gọi Meta thật hay database dùng chung.
- Theo phê duyệt của Thắng, đã tạo Meta App development `POSE CRM Messenger Demo`, tạo Page demo cùng tên, nối riêng Page đó vào app và cấp quyền Messenger cho Page demo. Không bật App Review.
- Đã clone database review mới nhất thành `pose_messenger_live_20261203_045755` trong cluster test cô lập `127.0.0.1:54329`; kiểm `SHOW data_directory` đúng `backend/target/auth-postgres-test`. Nguồn giữ nguyên. Backend từ checkout `Thắng` khởi động trên clone, Flyway áp 17 migration và đạt V18; Tomcat báo started. Clone được giữ lại để tiếp tục kiểm thử.
- **Tại thời điểm ghi nhận trước khi cấu hình Meta ở phần dưới, live E2E còn mở:** chưa nạp App Secret/Page Access Token vào process; chưa tạo channel account Messenger trong clone; Meta chưa có callback webhook hoặc field `messages` được đăng ký; chưa mở tunnel HTTPS và chưa gửi/nhận tin thật. Probe `/actuator/health` không xác nhận được nên không ghi nhận là PASS. Không dùng Supabase hoặc PostgreSQL cổng 5432.
- Do thiếu cấu hình secret trong runtime và bước callback/tunnel/live message, acceptance “Page thật qua tunnel HTTPS” chưa đủ bằng chứng để tick. Token, App Secret, verify token và URL tunnel không được ghi vào repo/evidence.

## Cập nhật 03/12/2026 — xác minh Meta và gửi tin thử

- Meta xác minh callback HTTPS thành công; bước cấu hình webhook hiển thị trạng thái đạt. Page demo đã đăng ký đúng một trường `messages`.
- Tài khoản thử đã gửi một tin đến Page demo. Messenger hiển thị tin đã gửi.
- Backend trả lời tại `127.0.0.1:8080`; gọi GET webhook không kèm tham số xác minh trả `CHANNEL_WEBHOOK_UNAUTHORIZED` như dự kiến. Đây chỉ xác nhận backend/route đang phản hồi, không chứng minh Meta đã giao POST webhook.
- Tại thời điểm ghi nhận trước đó, chưa xác nhận được bản ghi inbound, Interaction, Task phản hồi đầu tiên hoặc reply CRM: DB test chưa truy cập được từ agent shell và Edge chưa kết nối được FE chạy trong môi trường Codex. Không có bằng chứng để tick hoàn tất E2E.
- Bước tiếp theo khi đó: chạy frontend trên máy Thắng với `BACKEND_URL=http://127.0.0.1:8080`, đăng nhập, xác nhận hội thoại trong Inbox và reply từ CRM; sau đó kiểm tra DB clone cô lập. Giữ backend/tunnel chạy trong lúc kiểm thử.
- Verify Token đã xuất hiện trong ảnh/chụp công cụ; coi là đã lộ và đổi sau khi hoàn tất test. Không ghi giá trị token vào repo, chat hoặc evidence.

## Xác minh tiếp sau khi Thắng đăng nhập CRM — 03/12/2026

- Đăng nhập FE thành công bằng vai trò Manager trong tổ chức EDU; trang Hội thoại tải được nhưng hiện “Chưa có hội thoại phù hợp”. Vì vậy chưa gửi reply CRM.
- Meta vẫn cho thấy Page demo đăng ký trường `messages`; hộp “Lỗi webhook” ghi “Không có lỗi mới đây”. Điều này không chứng minh Meta đã giao thành công POST tới backend.
- Đọc database `pose_messenger_live_20261203_045755` sau khi xác nhận `SHOW data_directory` đúng `backend/target/auth-postgres-test`: hiện có **0 channel account Messenger, 0 channel account tổng**.
- Đây là blocker đã xác minh: webhook processor tìm channel account `ACTIVE` theo `channel_type='MESSENGER'` và Page ID. Không có account để ánh xạ Page vào tenant/team, nên luồng Inbox chưa thể nghiệm thu. Code vận hành xác nhận trong `ChannelWebhookService`.
- Tạo channel account cần Admin tenant và quyền `channel.manage`; phiên hiện tại là Manager. Admin cần cấu hình qua `POST /api/v1/channels/accounts` trên DB test cô lập: `channelType=MESSENGER`, Page ID demo, team EDU phù hợp, owner có `conversation.reply` (hoặc để trống nếu chỉ kiểm inbox của Manager), `secretRef=POSE_CHANNEL_MESSENGER_APP_SECRET`. Không nhập secret vào body.
- Sau khi Admin tạo account, gửi một tin thử mới từ tài khoản Tester; xác nhận inbound/Interaction/Task trong DB và Inbox, rồi reply từ CRM và kiểm Messenger nhận được. Chỉ khi có bằng chứng các bước này mới tick E2E.
- Không ghi token, App Secret, verify token, tunnel URL hoặc nội dung chat nhạy cảm; không dùng Supabase hay cổng 5432.

## Xác minh sau khi đăng nhập Admin — 03/12/2026

- Đăng nhập CRM bằng vai trò Admin trong tổ chức EDU và tải lại trang Hội thoại; giao diện vẫn hiển thị “Chưa có hội thoại phù hợp”. Chưa có hội thoại để reply từ CRM.
- Channel account Messenger đã được tạo thành công và danh sách BFF trả về một account `ACTIVE`; cấu hình dùng Page ID demo, không lưu bí mật trong body hay repo.
- Meta hiển thị app và Page demo đã đăng ký trường webhook `messages`; mục lỗi webhook ghi “Không có lỗi mới đây”. Trạng thái này không chứng minh có POST được giao tới backend.
- Đã gửi tin Messenger mới sau khi tạo account, nhưng tin chưa xuất hiện trong Inbox. GET callback qua HTTPS không kèm tham số xác minh trả `CHANNEL_WEBHOOK_UNAUTHORIZED` như thiết kế; đây chỉ là probe đường đi tới backend, không xác nhận POST inbound.
- Chưa xác minh được Meta có phát POST cho tin này; chưa có bằng chứng inbound/Interaction/Task hoặc reply từ CRM. Vì vậy live E2E W15 **chưa đạt điều kiện tick**.
- Bước tiếp theo: xác nhận tài khoản Facebook dùng để gửi tin có vai trò Admin/Developer/Tester trong chính Meta App (vai trò Admin đăng nhập CRM không thay thế vai trò Meta App); khi backend và tunnel còn chạy, gửi tin mới rồi kiểm tra POST webhook và Inbox. Chỉ kết luận đạt sau khi CRM gửi reply và người thử nhận được tin trên Messenger.
- Không ghi token, App Secret, verify token, URL tunnel hoặc nội dung hội thoại; không dùng Supabase hay PostgreSQL cổng 5432.

## Gửi tin thử tiếp — 03/12/2026

- Từ phiên Facebook đang mở, gửi một tin mới trong cuộc trò chuyện Messenger với Page `POSE CRM Messenger Demo`; Messenger hiển thị trạng thái “Đã gửi tin nhắn”. Không lưu nội dung tin thử.
- Quay lại CRM bằng Admin EDU, tải lại Inbox và chờ thêm; giao diện vẫn hiển thị “Chưa có hội thoại phù hợp”. Chưa có hội thoại để reply từ CRM.
- Trang thông báo chung của Meta không có cảnh báo. Chưa xác minh được request POST webhook tương ứng trong backend; trạng thái này không chứng minh Meta đã giao POST.
- Vai trò của tài khoản Facebook gửi tin trong danh sách Admin/Developer/Tester của Meta App chưa được xác nhận độc lập. Live E2E vẫn chưa đạt: cần xác nhận quyền gửi của tài khoản, thấy inbound trong CRM, reply từ CRM và nhận được reply trên Messenger.
- Không ghi nội dung tin, thông tin đăng nhập, token, App Secret, verify token hoặc URL tunnel; không dùng Supabase hay PostgreSQL cổng 5432.

## Ghi nhận trước khi nhận tin thành công ngày 03/12/2026

**Tại lượt đối chiếu log này, live E2E đang chờ.** Trong khoảng 16:51:49–16:51:59 (giờ Việt Nam), backend nhận **7 lượt POST** tới webhook Messenger. Mỗi lượt có header chữ ký và một sự kiện tin nhắn văn bản. Cả 7 lượt trả `401 CHANNEL_WEBHOOK_UNAUTHORIZED` tại bước kiểm chữ ký. Một tin có thể được giao lại nhiều lần. Log của lượt chạy này chưa phân biệt được chữ ký sai định dạng với chữ ký đúng định dạng nhưng giá trị HMAC không khớp.

| Kiểm tra trên bản sao test | Kết quả |
|---|---|
| `SHOW data_directory` của PostgreSQL tại `127.0.0.1:54329` | Khớp cluster test của repo |
| Tài khoản Messenger `ACTIVE` khớp Page và `secret_ref` | 1, có người phụ trách mặc định |
| Hội thoại / tin `INBOUND RECEIVED` | 0 / 0 |
| Tin `OUTBOUND SENT` có mã tin từ nhà cung cấp | 0 |
| Interaction / Task liên kết hội thoại | 0 / 0 |

Đây là điểm chặn trước khi lưu tin. GET xác minh callback dùng Verify Token, còn POST dùng App Secret để kiểm chữ ký trên các byte Meta gửi. Luồng nhận tin này không gọi Gemini hay Claude.

**Kiểm thử hồi quy.** Cùng 5 suite Messenger đạt **19/19 cả hai lượt**, mỗi lượt 0 lỗi, 0 bỏ qua. Lượt đầu dùng cấu hình H2. Ở lượt sau, 12 bài API và 1 bài workflow chạy trên PostgreSQL 18.6 thật, với Flyway V18 trong database test riêng tại cổng 54329. Ba bài khác dùng H2 riêng và ba bài adapter dùng HTTP giả lập ở cả hai lượt.

Mẫu chữ ký được tính độc lập bằng .NET trên JSON UTF-8 có dấu và có ký tự xuống dòng cuối. Backend nhận mẫu nguyên vẹn, trả 401 khi bỏ ký tự cuối. Một batch đã ký với danh sách sự kiện rỗng được xác nhận mà không tạo hội thoại. Bản build chẩn đoán ghi `SIGNATURE_FORMAT` hoặc `HMAC_MISMATCH` vào log nội bộ mà vẫn trả cùng mã 401 cho người gọi.

**Kết quả từ tab BE của Thắng.** `DB_GUARD=PASS` và `APP_SECRET_INPUT=COMMAND_TEXT` xác nhận biến App Secret ban đầu chứa câu lệnh PowerShell. Sau hai lần nhập giá trị qua ô ẩn, Meta đều trả `META_PAGE_PROOF=PROOF_REJECTED`.

Trong lượt kế tiếp, Thắng chỉ định App ID của ứng dụng demo qua `-AppId`. Phép đọc đăng ký webhook của ứng dụng trả `META_APP_SECRET=APP_CREDENTIAL_REJECTED`. Dòng `COMMAND_TEXT` mô tả giá trị kế thừa từ tab PowerShell trước khi nhập vào ô ẩn.

**Sau khi Thắng lấy đúng App Secret**, Meta trả `META_APP_SECRET=OK`. Phép đọc Page trả `META_PAGE_PROOF=GRAPH_HTTP_400_CODE_100`. Mã 100 riêng lẻ chưa xác định được lý do. Thắng bỏ qua bước nhập lại Page token và launcher chuyển sang `MESSENGER_MODE=INBOUND_ONLY`. Java sau đó dừng với `SQLSTATE 28000` vì Flyway dùng tên tài khoản Windows để đăng nhập PostgreSQL. Lệnh `psql` kiểm database dùng role `pose_auth_test`, còn kết nối Flyway có URL riêng và thiếu tham số user. Tại thời điểm đó cổng 8080 đóng. Trong bản sao test có 1 Page hoạt động, 0 hội thoại, 0 tin đến, 0 phản hồi `SENT` có mã Meta, 0 Interaction và 0 Task phản hồi đầu tiên.

**Xác minh bản sửa launcher.** DataSource và Flyway cùng dùng URL đã kiểm, role `pose_auth_test` và cấu hình mật khẩu của cluster test cục bộ. JAR của lượt QA đã chạy thật trên chính bản sao này, tại một cổng loopback riêng với worker tắt. Flyway xác nhận migration hợp lệ, Hikari kết nối thành công, `GET /api/v1/auth/me` trả 401 khi chưa đăng nhập. Đã dừng tiến trình chạy thử. Trong Windows PowerShell 5.1, 9/9 tình huống launcher dùng phản hồi Graph giả lập đạt, gồm đổi Page token, bỏ qua Page token để nhận tin trước, và chỉ cấp token cho Java khi Page khớp. Phép thử JAR xác nhận lỗi khởi động đã khắc phục. Gửi nhận với tài khoản Messenger thật vẫn đang chờ.

Sau khi dừng tiến trình thử ở cổng riêng, endpoint `/ready` của tiến trình `cloudflared` chuyển tiếp về 8080 trả HTTP 200 với 1 kết nối tới Cloudflare. Frontend vẫn lắng nghe trên 3000. Cổng 8080 ở thời điểm kiểm còn đóng, đang chờ khởi động phiên BE dùng khóa của ứng dụng demo.

### Lượt nhận tin thật sau khi backend khởi động lại ngày 03/12/2026

Đã gửi một tin kiểm thử từ tài khoản Facebook đang đăng nhập tới Page demo. Trên Edge, chính tin này xuất hiện trong cuộc trò chuyện Messenger và trong danh sách Hội thoại của CRM, dưới tên kênh `POSE CRM Messenger Demo`. Số request qua tunnel tăng 1 và số phản hồi HTTP 200 tăng 1. Các bộ đếm 400 và 401 giữ cùng giá trị trong lượt gửi này.

| Kiểm tra trên bản sao test | Kết quả sau xử lý workflow |
|---|---|
| Hội thoại / tin `INBOUND RECEIVED` | 1 / 1 |
| Tin đến có mã tin Meta | 1 |
| Interaction hệ thống liên kết hội thoại | 1 |
| Task workflow liên kết hội thoại | 1 |
| Outbox `MESSAGE_RECEIVED` đã publish | 1 |
| Workflow phản hồi đầu tiên `DONE`, có mã Task | 1 |
| Outbox còn `PENDING` / `FAILED` | 0 / 0 |
| Tin `OUTBOUND SENT` có mã tin Meta | 0 |

Ban đầu Task chưa tạo vì worker trả `CONVERSATION_OWNER_NOT_ELIGIBLE`. Trong database test đã được kiểm đúng cluster và tên bản sao, đã đổi người phụ trách mặc định của riêng Page demo cùng hội thoại thử sang nhân viên đang hoạt động trong cùng team, có vai trò Sales/Care và quyền `conversation.reply`. Đã đưa riêng sự kiện lỗi này về `PENDING` để worker xử lý lại. Worker thật tạo Task và hoàn tất execution. Các số đếm trên được đọc sau khi worker hoàn tất.

**Lỗi ở bước kiểm Page token đã xác định.** Cùng Page token vừa lấy từ hộp Tạo mã của đúng Page, `GET /me?fields=id` trả HTTP 400, mã 100, nêu thiếu quyền `pages_read_engagement` hoặc tính năng đọc metadata Page. Phép đọc `GET /{page-id}/messenger_profile?fields=greeting` trả HTTP 200 với `data` dạng mảng. Đã sửa launcher dùng phép đọc Messenger Profile gắn với Page đang hoạt động trong database, tiếp tục gửi `appsecret_proof`. Meta quy định API này dùng quyền `pages_messaging`. Đã kiểm 10/10 tình huống launcher trong Windows PowerShell 5.1 với Graph giả lập, gồm khóa đúng endpoint Messenger và từ chối phản hồi thành công sai cấu trúc. [Messenger Profile API của Meta](https://developers.facebook.com/documentation/business-messaging/messenger-platform/reference/messenger-profile-api)

Sau thông báo đã bật hai chiều, kiểm tra tiến trình đang lắng nghe tại 8080 vẫn thấy tham số đặt Page token rỗng của phiên `INBOUND_ONLY`. Trên CRM, tài khoản Admin đọc được tin đến và không có ô gửi trả lời. Đã mở trang đăng nhập trong cửa sổ InPrivate riêng cho tài khoản Sales được giao hội thoại, mã tổ chức `EDU` và email demo `edu.s01@example.com`. Đã dừng riêng backend test cũ để giải phóng 8080, giữ frontend và tunnel sẵn sàng cho lượt tiếp theo.

Tại bước chuẩn bị này, cần người dùng nhập khóa vào ô ẩn của launcher, khởi động phiên trả lời và đăng nhập Sales. Cách chuyển nguyên mã Trang từ clipboard vào kết quả công cụ bị bộ duyệt tự động chặn vì có thể lộ credential. Phép kiểm Page bằng HTTP chỉ ghi mã trạng thái đã thực hiện được và trả 200. Sau đó người dùng đã khởi động lại backend và đăng nhập tài khoản Sales được giao hội thoại.

<a id="ket-qua-live"></a>

## Kết quả live hai chiều đã đạt ngày 03/12/2026

Backend chạy bằng launcher đã sửa, có cấu hình trả lời và API `/api/v1/auth/me` trả 401 khi chưa đăng nhập. Trong cửa sổ Edge InPrivate, tài khoản Sales của đúng tổ chức EDU mở hội thoại Messenger được giao, nhập một phản hồi thủ công và bấm **Gửi trả lời**. CRM hiển thị tin ở trạng thái **Đã gửi**, ô soạn được xóa sau khi gửi thành công. Trên Facebook Messenger của tài khoản thử, đã thấy chính phản hồi đó trong đúng cuộc trò chuyện và xác nhận người gửi là Page demo. Thời điểm hiển thị phản hồi là 20:30 ngày 03/12/2026, giờ Việt Nam.

Sau khi đối chiếu đúng cluster test tại `127.0.0.1:54329` và tên database bản sao, kết quả cuối cùng như sau.

| Kiểm chứng | Kết quả |
|---|---|
| Hội thoại / tin `INBOUND RECEIVED` có mã Meta | 1 / 1 |
| Tin `OUTBOUND SENT` có mã Meta | 1 |
| Tin trả lời do đúng nhân viên được giao gửi | 1 |
| Tin trả lời trong cửa sổ 24 giờ | 1 |
| Interaction hệ thống liên kết hội thoại | 1 |
| Tin trả lời gắn với Interaction | 1 |
| Task workflow gắn với hội thoại và đúng người phụ trách | 1 |
| Execution phản hồi đầu tiên `DONE`, có mã Task | 1 |
| Outbox `MESSAGE_RECEIVED` đã publish | 1 |
| Outbox `PENDING` / `FAILED` | 0 / 0 |
| Nhìn thấy phản hồi từ Page bên Messenger tài khoản thử | Đạt qua UI |

**Dọn môi trường đã xác nhận.** Đã gỡ đăng ký callback Messenger tạm thời trong Meta App. Sau khi tải lại trang cấu hình, cả ô URL callback và Verify Token đều trống, nút Gỡ gói đăng ký bị vô hiệu hóa. Đã dừng đúng backend test đang lắng nghe 8080 và tiến trình Quick Tunnel chuyển tiếp vào backend này. Kiểm tra lại cổng 8080 đã đóng và tunnel test đã dừng.

Phần nhận tin thật, phản hồi từ CRM, Interaction và Task của W15 AI-08 đã có bằng chứng đạt. Có thể tick phần kiểm thử live của Thắng trên card. Thay đổi cấu hình người phụ trách và thử lại workflow được thực hiện trên bản sao database test như mô tả ở trên.

### Chạy lại bài kiểm thử live khi cần

1. Dùng tab BE đã cấu hình các biến, tại thư mục gốc repo. Nếu đang ở dấu nhắc PowerShell sau lần kiểm khóa thất bại, có thể chạy ngay. Nếu Java còn chạy ở tab này, dùng Ctrl+C để trở về dấu nhắc. Lấy App ID từ bảng điều khiển của chính ứng dụng demo. Bản JAR dưới đây đã build cho lượt QA này.

   ```powershell
   $appId = Read-Host 'ID ứng dụng Meta demo'
   .\backend\scripts\start-messenger-live.ps1 -AppId $appId -Jar .\backend\target\pose-messenger-w15-qa.jar
   ```

2. Chỉ sao chép khóa sau khi xuất hiện ô nhập ẩn. Với App ID đã chỉ định, script đọc đăng ký webhook để kiểm App Secret. Nếu thấy `APP_CREDENTIAL_REJECTED`, kiểm lại App ID và lấy **Khóa bí mật của ứng dụng** trong **Cài đặt ứng dụng → Thông tin cơ bản → Hiển thị**. Khi `META_APP_SECRET=OK`, script đọc `/{page-id}/messenger_profile?fields=greeting` kèm `appsecret_proof` trên đúng Page hoạt động trong database. Nếu bước Page báo lỗi, lấy **Page Access Token** tại **Cài đặt API Messenger → Tạo mã truy cập**, đúng dòng Page demo của cùng app, rồi dán vào ô ẩn dành cho Page token. Với lỗi Graph có mã phụ, launcher ghi mã số `META_PAGE_ERROR_SUBCODE`. `GRAPH_UNAVAILABLE` nghĩa là chưa có kết quả từ Meta. [Quyền đọc đăng ký webhook của Meta](https://developers.facebook.com/docs/graph-api/reference/app/subscriptions/) · [Cách Meta xác minh appsecret_proof](https://developers.facebook.com/docs/graph-api/guides/secure-requests/)

   `MESSENGER_MODE=INBOUND_AND_REPLY` cho phép kiểm cả nhận và trả lời. Khi đã xác thực riêng App Secret, có thể nhấn Enter ở ô Page token để dùng `MESSENGER_MODE=INBOUND_ONLY`. Trong chế độ này chữ ký webhook vẫn được kiểm và backend có thể lưu tin đến. Chỉ kiểm phản hồi từ CRM khi đã xác thực đúng Page token. Đợi dòng `Started PoseBackendApplication` trước khi gửi tin từ tài khoản thử.
3. Khi backend sẵn sàng, dùng tài khoản có vai trò trong app gửi một tin mới đến Page. Ghi số tin được chấp nhận, hội thoại, Interaction và Task phản hồi đầu tiên. Từ Inbox, người phụ trách có quyền trả lời gửi một tin trong cửa sổ 24 giờ. Đối chiếu trạng thái `SENT`, sự hiện diện của mã tin từ Meta và việc tài khoản thử thực sự nhận được phản hồi bên Messenger.
4. Sau khi ghi kết quả, gỡ đăng ký webhook của bài test, đóng tunnel và dừng backend test. Chỉ đánh dấu đạt khi có bằng chứng nhận và trả lời thật. Lượt chạy ngày 03/12/2026 đã hoàn tất các bước này, xem kết quả live hai chiều ở trên.
