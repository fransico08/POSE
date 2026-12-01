# CHƯƠNG 6. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

> Bản nháp ngày 01/12/2026 (Tài). Nguồn: SRS POSE 2.3 (Phần I mục 5, 13; Phần II), decision log DEC-18 đến DEC-43, Chương 1 và Chương 4, các evidence trong `docs/testing/`. Chỉ dùng số liệu đã có evidence. Mục đánh dấu **[Cập nhật …]** chờ số liệu: Messenger với Page thật (AI-08, hạn 03/12), chấm trung thực Copilot với Claude thật (AI-10) và số liệu kiểm thử của bản đóng băng 04/12. Chuyển sang docx khi định dạng báo cáo.

## 6.1. Kết quả đạt được so với mục tiêu

Nhóm đặt ra 12 mục tiêu cụ thể (mục 1.2.2). Bảng 6.1 đối chiếu từng mục với bằng chứng. Ba mức: **Đạt** (có evidence chạy được), **Đạt một phần** (đã làm nhưng còn một tiêu chí chưa có evidence), **Chưa đủ evidence**.

| # | Mục tiêu | Mức | Bằng chứng và ghi chú |
|---|---|---|---|
| 1 | Xác thực và phân quyền kiểm tại backend | Đạt | Kiểm thử phân quyền theo vai trò và phạm vi trong bộ test backend; hộp thư và tín hiệu có quy tắc phạm vi hội thoại (DEC-41, DEC-42); E2E theo vai trò. Chương 4 mục 4.4 |
| 2 | Tổ chức, nhóm, người dùng, Offering đa ngành | Đạt | Sáu tổ chức demo EDU, REA, TECH, RET, LOG, CLI; Chương 4 mục 4.3–4.5 |
| 3 | Phân công Offering cho Sales theo thời gian hiệu lực | Đạt | `docs/testing/sales-assignment-scope-integration-2026-11-02.md`, `sales-assignment-ui-qa-2026-11-05.md`, E2E `sales-assignment` |
| 4 | Lead, Customer, cơ hội, tương tác, nhiệm vụ, Customer 360 | Đạt | `docs/testing/customer-360-core-2026-11-05.md`, `opportunity-acceptance-2026-11-04.md`, `lead-conversion-2026-11-04.md` |
| 5 | Workflow theo quy tắc có outbox, idempotency, thử lại | Đạt | Chương 4 mục 4.5; kiểm thử workflow và E2E luồng hội thoại tạo nhiệm vụ "Phản hồi đầu tiên" |
| 6 | Dashboard KPI theo phạm vi vai trò, đối soát bằng SQL độc lập | Đạt | Đối soát SQL và API: 30/30 trường hợp khớp (6 tổ chức × E01–E05) trong phạm vi Data Staff toàn tổ chức; `docs/testing/w16-d07-sql-api-reconciliation.md` |
| 7 | Kiến trúc CRM.AI và mô hình dữ liệu | Đạt | `docs/api/architecture-crm-ai-v1.md`; migration V12–V18; đã áp lên cơ sở dữ liệu dùng chung ngày 01/12/2026 |
| 8 | Hai kênh thật: Telegram và Messenger | Đạt một phần | Telegram đã nghiệm thu với bot thật ngày 20/11/2026 (`docs/testing/telegram-real-e2e-2026-11-20.md`). Messenger: bộ chuyển đổi, xác thực chữ ký và chống trùng đã có, 17 test mô phỏng đạt; chưa có evidence với Page thật **[Cập nhật sau AI-08]** |
| 9 | AI Copilot có kiểm soát | Đạt một phần | Tóm tắt Customer 360, hồ sơ bàn giao, bản nháp trả lời chỉ điền vào ô trả lời, không tự gửi; test âm theo vai trò. Đã thử bản nháp với Claude thật trên giao diện. Phần kiểm mẫu tính trung thực của tóm tắt **[Cập nhật sau chấm mẫu Claude thật]** |
| 10 | Tín hiệu có bằng chứng, người duyệt và đánh giá trên bộ nhãn chuẩn | Đạt một phần | Trích ý định và cảm xúc, chấp nhận/sửa/từ chối có ghi audit. Đánh giá trên 197 tin (mục 6.2). Nhãn vòng 2 do AI gán và kappa dưới 0,60 nên số liệu chỉ có giá trị tham khảo |
| 11 | Đo rò rỉ giá trị bằng nhóm KPI giải thích được | Đạt | KPI E01–E05 và danh sách "Việc hôm nay"; đối soát 30/30 như mục 6. E05 trên dữ liệu W12/W13 chỉ có trường hợp rỗng; trường hợp có dữ liệu được phủ bằng test tích hợp backend |
| 12 | MVP có dữ liệu demo đa ngành, kịch bản và bằng chứng kiểm thử | Đạt một phần | Kịch bản `docs/demo/kich-ban-demo-crm-ai-v1.md`, diễn tập 18/11/2026. Diễn tập bản đóng băng **[Cập nhật sau 04/12]** |

*Bảng 6.1. Đối chiếu kết quả với mục tiêu*

## 6.2. Đánh giá chung

**Vòng khép kín đã chạy được.** Một tin nhắn khách từ Telegram hoặc Zalo mô phỏng vào hộp thư, trở thành Interaction và nhiệm vụ phản hồi đầu tiên, được Copilot tóm tắt hoặc soạn nháp, được trích thành tín hiệu có người duyệt và cuối cùng phản ánh vào chỉ số rò rỉ giá trị. Mọi bước AI đi qua một cửa duy nhất (AI Gateway) có kiểm quyền, che dữ liệu định danh, giới hạn chi phí và nhật ký.

**Kiểm thử.** Trên bản nhánh `Tài` ngày 01/12/2026: backend H2 504 test (0 lỗi, 34 bỏ qua), backend PostgreSQL cô lập 518 test (0 lỗi, 0 bỏ qua), frontend Vitest 406/406, E2E Playwright 39/39, `npm audit` 0 lỗ hổng mức sản xuất **[Cập nhật số liệu của bản đóng băng 04/12]**. Đợt rà soát chất lượng ngày 30/11/2026 (13 trang × 5 vai trò × 2 kích thước, thu phóng 200%, phím Tab, tương phản chữ, 17 trang chi tiết và form, Hộp thư với 301 hội thoại) phát hiện 13 vấn đề, tất cả đã sửa và có test hồi quy (`docs/testing/qa-sweep-2026-11-30.md`). Báo cáo không khẳng định đạt toàn bộ WCAG 2.2 AA, chỉ nêu các điểm đo được.

**Đánh giá AI (AI-10).** Trích tín hiệu bằng Claude Haiku 5.5 trên 197 tin tổng hợp thuộc sáu ngành (một lần chạy, một mô hình, một phiên bản prompt):

| Chỉ số | Ý định | Cảm xúc |
|---|---:|---:|
| Macro-F1 | 0,651 | 0,703 |
| Accuracy | 0,695 | 0,843 |
| Coverage | 0,939 | 0,929 |

Chi phí ước tính cho 197 tin là 0,03 USD (0,015 USD trên 100 tin); độ trễ p50 1,95 giây, p95 2,4 giây. Điểm yếu chính là nhãn `OTHER` (24/62 tin đúng; 20 tin bị gán `ASK_INFO`), trùng với cặp nhãn khó đã dự báo ở DEC-39. Hai lớp `SUPPORT` và `POSITIVE` chỉ có 2 mẫu nên chưa đủ để kết luận. Chi tiết và giới hạn: `docs/testing/ai-10-claude-haiku-2026-11-30.md`.

**Cách hiểu đúng các con số AI.** Nhãn vòng 2 do công cụ AI gán mù chứ không phải người thứ hai (DEC-39); kappa 0,43 (ý định) và 0,53 (cảm xúc) là mức đồng thuận giữa nhãn vòng 1 và một lượt gán bằng AI, không phải độ đồng thuận giữa hai người gán, và nằm dưới ngưỡng 0,60 đặt ra ở DEC-37. Báo cáo vì vậy không dùng kết quả để khẳng định chất lượng nhãn do người. Số liệu cũng không so trực tiếp với kết quả AI-07 trước đó (accuracy 77,9% trên 386 tín hiệu), vì đó là dự đoán thô của hai mô hình Gemini trộn lẫn trên tập khác.

**Quyết định kỹ thuật đã được kiểm chứng.** Lớp nhà cung cấp AI dùng chung một giao diện, nhờ đó khi Gemini gói miễn phí quá tải và có model bị loại đầu ra, nhóm chuyển sang Claude chỉ bằng biến môi trường, không sửa mã (DEC-43). Phân quyền theo vai trò được kiểm bằng test âm, và một lỗi thực tế liên quan đến quyền (Copilot với hội thoại gắn Lead mà Care không đọc được) đã được phát hiện khi chạy mô hình thật và sửa kèm test hồi quy.

## 6.3. Hạn chế

**Về sản phẩm và kỹ thuật**
- Messenger chạy ở chế độ phát triển, chỉ tài khoản có vai trò trong ứng dụng mới nhắn được, chưa qua App Review; evidence với Page thật **[Cập nhật sau AI-08]**.
- Gửi trả lời đồng bộ: nếu nền tảng đã nhận nhưng giao dịch cơ sở dữ liệu lỗi thì lần thử lại có thể gửi lặp. Outbox cho chiều gửi chuyển sang KLTN (DEC-32).
- Chống trùng khi trích tín hiệu dùng khóa trong một tiến trình (DEC-37); chạy nhiều bản backend cần bảng claim/lease (dự kiến V19).
- Danh sách tín hiệu và một số danh sách chọn chưa phân trang (DEC-36).
- Hội thoại chưa lưu tên người gửi; nhân viên nhập tên khi tạo Lead.
- Người được giao hội thoại gắn Lead nhưng không có quyền đọc Lead (ví dụ Customer Care) không trích hay duyệt được tín hiệu của hội thoại đó; Manager của team kênh duyệt thay (DEC-42).
- Cơ sở dữ liệu dùng chung chạy trên gói miễn phí của nhà cung cấp, tự tạm dừng khi không hoạt động khoảng một tuần và không có sao lưu tự động; AI vẫn tắt trên cơ sở dữ liệu này.

**Về đánh giá**
- Dữ liệu đánh giá là hội thoại tổng hợp 197 tin, một lần chạy, một mô hình; kết quả không suy ra cho tin nhắn thật hoặc ngoài sáu ngành.
- Nhãn vòng 2 do AI gán và kappa dưới ngưỡng, như đã nêu ở mục 6.2.
- Hai lớp nhãn hiếm chỉ có 2 mẫu; chưa đo tỷ lệ chấp nhận gợi ý trong demo.
- Kiểm thử tự động giao diện chỉ chạy trên trình duyệt Chromium và tổ chức EDU; chưa kiểm bằng trình đọc màn hình, Firefox, Safari hay thiết bị cảm ứng thật.
- Đối soát KPI mới phủ phạm vi Data Staff toàn tổ chức; một số trường hợp theo vai trò khác chỉ được phủ bằng test tích hợp backend. Chưa chứng minh được tệp JAR của lần đối soát khớp một commit cụ thể.

**Về an toàn dữ liệu**
- Kho mã công khai chứa băm mật khẩu của tài khoản demo trong gói dữ liệu seed (TR-05 trong `docs/reviews/technical-review-2026-11-26.md`); mức rủi ro đã nêu và việc xoay mật khẩu do người giữ thông tin xác thực thực hiện.
- Chỉ dùng dữ liệu demo tổng hợp với dịch vụ AI bên ngoài; nội dung gửi đi đã che dữ liệu định danh, không lưu prompt thô.

## 6.4. Bài học kinh nghiệm

1. **Tách nhà cung cấp AI sau một giao diện** giúp đổi từ Gemini sang Claude chỉ bằng biến môi trường và vẫn chạy kiểm thử bằng nhà cung cấp giả lập, nhưng chính chạy mô hình thật mới lộ lỗi (ví dụ lỗi giao dịch rollback) mà test với nhà cung cấp giả lập không bắt được.
2. **Quyền và phạm vi phải kiểm ở mọi lớp.** Việc AI chỉ thấy dữ liệu người dùng được thấy kéo theo nhiều trường hợp biên (hồ sơ liên kết không đọc được, hội thoại gắn Lead); mỗi trường hợp cần test âm riêng.
3. **Ghi rõ giới hạn của số liệu quan trọng như chính số liệu.** Nhãn do AI gán, kappa thấp và mẫu nhỏ được nêu thẳng thay vì che đi, để báo cáo không tuyên bố vượt quá dữ liệu đã đo.
4. **Đo chủ động thay vì chỉ chờ test có sẵn.** Đợt rà soát giao diện tự động tìm ra các lỗi (tiêu đề trang, menu bị cắt, tràn ngang ở một khoảng độ rộng) mà bộ test cũ đều đạt.
5. **Đóng băng tính năng sớm** (04/12) giữ được thời gian cho kiểm thử, sửa lỗi và tài liệu.

## 6.5. Hướng phát triển

**Hướng nghiên cứu của khóa luận tốt nghiệp.** TLCN tạo ra lõi CRM, dữ liệu hội thoại có nhãn do chính người dùng xác nhận và nhật ký gọi AI. KLTN kế thừa để tập trung vào Predictive CLV kết hợp tín hiệu hội thoại (SRS Phần II), với ba câu hỏi nghiên cứu: tín hiệu hội thoại có cải thiện dự đoán chuyển đổi và rời bỏ so với chỉ dùng RFM và CLV không (RQ1); gợi ý ưu tiên và Next Best Action có làm giảm giá trị rò rỉ không (RQ2); điều chỉnh theo phong cách giao tiếp có làm tăng tỷ lệ phản hồi không (RQ3).

| Tiểu luận chuyên ngành (đã làm) | Khóa luận tốt nghiệp (sẽ làm) |
|---|---|
| Lõi CRM và dữ liệu đa nguồn | Data Mart và khai thác dữ liệu hợp nhất |
| Hộp thư Telegram, Messenger và Zalo mô phỏng | Omnichannel thật (Zalo Official Account, email), thời gian thực |
| AI Copilot có kiểm soát | Copilot có công cụ tra cứu, đánh giá tác động |
| Tín hiệu ý định và cảm xúc có nhãn người dùng | Conversation Intelligence nâng cao, DISC, mô hình huấn luyện trên nhãn |
| KPI rò rỉ giá trị bằng công thức | Predictive CLV, giá trị tệp khách hàng, Customer Priority |
| Workflow theo quy tắc | Next Best Action |
| Phân quyền theo vai trò | Quản trị nhiều cấp |

*Bảng 6.2. Kế thừa từ TLCN lên KLTN*

**Việc kỹ thuật tồn đọng.** Phân trang cho danh sách tín hiệu và danh sách chọn (DEC-36); outbox cho chiều gửi và bảng claim/lease khi chạy nhiều bản backend; quy tắc giao hội thoại theo loại hồ sơ để người được giao luôn đọc được hồ sơ liên kết (DEC-42); lưu tên người gửi hội thoại; đánh giá lại trên dữ liệu có nhãn của hai người gán độc lập, mẫu lớn hơn và nhiều lần chạy; kiểm thử khả năng truy cập với trình đọc màn hình.

## 6.6. Lời kết

POSE giải bài toán rò rỉ giá trị khách hàng bằng một lõi CRM đa ngành có kiểm soát phạm vi và một lớp CRM.AI biến tương tác thành tài sản dữ liệu. Trong tiểu luận chuyên ngành, nhóm hoàn thiện lõi CRM, chốt kiến trúc và chứng minh vòng khép kín bằng hộp thư, Copilot, tín hiệu và chỉ số rò rỉ giá trị, kèm bằng chứng kiểm thử và các giới hạn được nêu rõ. Dữ liệu hội thoại có nhãn do người dùng xác nhận là nền tảng cho khóa luận.

> TIẾP NHẬN ĐA KÊNH → HIỂU KHÁCH HÀNG → ĐỊNH LƯỢNG GIÁ TRỊ → ĐỀ XUẤT HÀNH ĐỘNG → THỰC THI VÀ ĐO KẾT QUẢ → HỌC LẠI
