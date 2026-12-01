# AI-10 — Chấm độ trung thực Copilot bằng Claude Sonnet 5.5 (01/12/2026)

Evidence lấy mẫu Copilot thật (tóm tắt Customer 360, hồ sơ bàn giao, bản nháp trả lời) theo [runbook AI-10](ai-10-eval-runbook.md) và phép đo chất lượng trong SRS mục 13 ("kiểm tra mẫu tính trung thực của bản tóm tắt"). Tài liệu chỉ chứa số liệu tổng hợp và trích dẫn tính chất; không chứa khóa API, mật khẩu hay dữ liệu cá nhân thật (toàn bộ là dữ liệu demo tổng hợp).

## 1. Điều kiện chạy

| Mục | Giá trị |
|---|---|
| Model | `claude-sonnet-5-5` (cả ba tính năng) |
| Prompt | `c360-summary.v2.guard1`, `handover-brief.v4.guard1`, `reply-draft.v1.guard1` |
| Ngày chạy | 01/12/2026, 10:16–10:19 (giờ Việt Nam) |
| Môi trường | Dev stack cục bộ (`scripts/dev.ps1 -AiProvider claude`), database cục bộ `pose_dev_w13_demo` (301 hội thoại), tài khoản Manager tổ chức EDU; không dùng Supabase, cổng 5432 hay dữ liệu thật |
| Mẫu | 8 khách hàng đầu tiên có ít nhất một tương tác (tóm tắt và hồ sơ bàn giao) + 8 hội thoại đầu tiên có tin INBOUND (bản nháp trả lời) = 24 lần gọi; mỗi lần dùng `force=true` để luôn gọi mô hình |
| Công cụ | Script lấy mẫu `copilot-claude-check.ps1` (ngoài repo, gọi API backend bằng tài khoản Manager); kết quả thô lưu ngoài repo |
| Người chấm | Claude Code, theo bảng đối chiếu từng ý với dữ liệu nguồn do API trả về, kèm đối chiếu tự động ngày và số tiền |

## 2. Kết quả gọi

| Tính năng | Gọi | Thành công | Bị loại (`INVALID_OUTPUT`/`NO_VALID_SOURCE`) | Không áp dụng |
|---|---:|---:|---:|---:|
| Tóm tắt Customer 360 | 8 | 5 | 3 | 0 |
| Hồ sơ bàn giao | 8 | 7 | 1 | 0 |
| Bản nháp trả lời | 8 | 3 | 3 | 2 (hội thoại đã đóng, HTTP 409 `CONVERSATION_CLOSED`, đúng thiết kế) |
| **Tổng** | **24** | **15** | **7** | **2** |

Trên 22 lần gọi hợp lệ, 7 lần (31,8%) bị bộ lọc đầu ra loại vì không còn nguồn hợp lệ nào. Cả 7 lần cùng một mã lý do `NO_VALID_SOURCE` (DEC-35). Không lần nào gặp lỗi mạng, hết hạn mức, từ chối an toàn hay lỗi đầu ra khác.

## 3. Độ trung thực của 15 kết quả thành công

| Loại | Số kết quả | Số ý (point) | Ý bị bộ lọc cắt (`droppedPoints`) |
|---|---:|---:|---:|
| Tóm tắt Customer 360 | 5 | 32 | 0 |
| Hồ sơ bàn giao | 7 | 66 | 0 |
| Bản nháp trả lời | 3 | 3 bản nháp | – |

**Tóm tắt và hồ sơ bàn giao (98 ý).** Đối chiếu từng ý với hồ sơ khách hàng, cơ hội, tương tác, nhiệm vụ và bản ghi bàn giao trong cơ sở dữ liệu:
- **Không có ý nào nêu thông tin không có trong dữ liệu.** Mọi ý đều có mã nguồn trỏ đúng bản ghi (`PROFILE`, `OPPORTUNITY`, `INTERACTION`, `TASK`, `HANDOVER`).
- **76 giá trị ngày và số tiền** xuất hiện trong các ý (ngày tương tác, ngày chốt, hạn nhiệm vụ, giá trị cơ hội) **đều khớp** dữ liệu nguồn, đối chiếu tự động; 0 giá trị lệch.
- Trường hợp không có dữ liệu được ghi đúng là "Chưa có dữ liệu" (loại khách hàng, ghi chú, nhiệm vụ, cơ hội, bản ghi bàn giao).
- Hồ sơ bàn giao dùng đúng bản ghi bàn giao **đã duyệt** (khách hàng có bản ghi `APPROVED` được nêu đúng lý do, người yêu cầu, người nhận, ngày duyệt); khách hàng chỉ có bản ghi `REJECTED` hoặc `PENDING` được ghi "chưa có bản ghi bàn giao đã duyệt", đúng quy tắc của contract.
- Khách hàng có nhiều dữ liệu (9 cơ hội, 10 tương tác, 10 nhiệm vụ) được tóm tắt đúng số lượng và thứ tự ưu tiên (ví dụ 4 nhiệm vụ URGENT, 6 nhiệm vụ MEDIUM).
- Có vài **gợi ý hành động** do mô hình thêm (ví dụ "cần rà soát lại tiến độ", "người phụ trách mới nên xem lại nội dung"). Đó là diễn giải hợp lý từ dữ liệu, không phải dữ kiện bịa; hồ sơ bàn giao vốn có nhiệm vụ gợi ý bước tiếp theo.
- Che dữ liệu định danh hoạt động: email, điện thoại không xuất hiện trong kết quả, chỉ ghi "đã có thông tin liên hệ".

**Bản nháp trả lời (3 bản).** Cả ba bản nháp:
- Không nêu mức học phí, ưu đãi hay cam kết nào không có trong dữ liệu; mỗi bản nói rõ "chưa có thông tin cụ thể" và hứa kiểm tra lại, đúng chính sách của tổ chức dữ liệu demo (tin nhân viên trước đó cũng nói không tự báo ưu đãi khi chưa xác minh).
- Chỉ nhắc đến nội dung khách đã nói (khóa học, nỗi lo học không theo kịp khi đổi ca, lịch đưa đón) và hỏi thêm thông tin để tư vấn.
- Có nguồn trỏ tới tin nhắn thật trong hội thoại. Bản nháp có gọi tên khách ("anh/chị Bình") đúng với tên hồ sơ Lead liên kết.
- Không có bản nháp nào tự gửi; nút "Dùng bản nháp" chỉ điền vào ô trả lời (kiểm tay trên giao diện ngày 01/12/2026).

**Kết luận về độ trung thực.** Trong mẫu này, các kết quả vượt qua bộ lọc nguồn đều trung thực với dữ liệu: 0 ý bịa trên 98 ý và 3 bản nháp. Đây là kết quả trên 15 kết quả thành công; phần đã bị bộ lọc loại (mục 4) không được chấm vì không đến tay người dùng.

## 4. Các lần bị loại: tỷ lệ cao và chưa rõ nguyên nhân

| Tính năng | Lần bị loại | Token đầu ra của các lần bị loại | Token đầu ra của các lần thành công |
|---|---:|---|---|
| Tóm tắt | 3/8 | 42–50 | 471–1.987 |
| Hồ sơ bàn giao | 1/8 | 45 | 725–3.410 |
| Bản nháp trả lời | 3/6 | 257–318 | 310–515 |

Nhận xét:
- Bộ lọc nguồn đã làm đúng việc: kết quả không đủ nguồn hợp lệ không đến tay người dùng; người dùng thấy "Chưa có gợi ý" kèm nút "Thử lại" (DEC-37) và CRM không bị chặn.
- Tóm tắt và hồ sơ bàn giao bị loại có đầu ra rất ngắn (khoảng 45 token), gợi ý mô hình trả về một khung kết quả hầu như rỗng hoặc chỉ gồm ý không có mã nguồn hợp lệ, dù cùng loại dữ liệu với các khách hàng thành công. Bản nháp bị loại có độ dài bình thường nhưng danh sách nguồn không còn mã hợp lệ.
- Không thể xác định nguyên nhân từ dữ liệu hiện có vì hệ thống chủ ý không lưu nội dung thô của mô hình (DEC-35). Lỗi không phụ thuộc loại hồ sơ gắn với hội thoại (cả Lead và chưa gắn hồ sơ đều có thành công lẫn thất bại) và không phụ thuộc lượng dữ liệu (khách có 1 tương tác vẫn thành công).
- Lượt chạy lại ở mục 4.1 cho thấy lỗi **không hoàn toàn ngẫu nhiên**.

### 4.1. Lượt chạy lại (10:25–10:28, cùng 8 khách hàng và 8 hội thoại)

Lượt hai cũng thành công 15/24 lần gọi (15/22 hợp lệ, 2 hội thoại đã đóng). So sánh từng đối tượng giữa hai lượt:

| Đối tượng | Tóm tắt | Hồ sơ bàn giao | Bản nháp trả lời |
|---|---|---|---|
| Khách/hội thoại 1 | đạt / đạt | đạt / đạt | đạt / đạt |
| 2 | đạt / **loại** | đạt / đạt | **loại / loại** |
| 3 | đạt / đạt | đạt / **loại** | đạt / đạt |
| 4 | đạt / đạt | đạt / đạt | (đã đóng) |
| 5 | **loại / loại** | **loại / loại** | đạt / đạt |
| 6 | **loại** / đạt | đạt / đạt | **loại** / đạt |
| 7 | **loại / loại** | đạt / đạt | **loại / loại** |
| 8 | đạt / đạt | đạt / đạt | (đã đóng) |

(Mỗi ô: lượt 1 / lượt 2. Tóm tắt, hồ sơ bàn giao dùng khách hàng 1–8; bản nháp dùng hội thoại 1–8.)

- Tổng hai lượt: 14 trên 44 lần gọi hợp lệ bị loại (31,8%), tỷ lệ gần như không đổi giữa hai lượt (7 và 7).
- **5 trong 7 lần bị loại ở lượt 1 bị loại lại ở lượt 2** (71%); trong 15 lần thành công ở lượt 1 chỉ 2 lần bị loại ở lượt 2 (13%). Vì vậy lỗi **gắn nhiều với từng đối tượng** (khách hàng 5 cả hai tính năng, khách hàng 7 tóm tắt, hội thoại 2 và 7) nhưng cũng có phần ngẫu nhiên (khách 2, khách 3, khách 6, hội thoại 6 đổi kết quả giữa hai lượt).
- Cả 14 lần bị loại đều có mã `NO_VALID_SOURCE`; token đầu ra của tóm tắt và bàn giao bị loại luôn rất nhỏ (42–51 token), của bản nháp bị loại là 189–318 token.

**Cách đọc.** Hệ thống không lưu nội dung thô nên nguyên nhân chưa được xác nhận. Giả thuyết hợp lý nhất, chưa kiểm chứng: prompt tóm tắt và hồ sơ bàn giao có câu "không tạo ý nếu thiếu nguồn hợp lệ"; với một số đầu vào mô hình thận trọng quá mức, trả về khung gần rỗng (khoảng 45 token) hoặc danh sách nguồn rỗng, nên bộ lọc loại hết. Các hướng xử lý, cần Tài quyết định vì sát đóng băng 04/12: (a) ghi nhận làm giới hạn đã đo, dựa vào nút "Thử lại" của giao diện (kết quả mục 4 của DEC-37); (b) một lần thử lại tự động ở Gateway khi gặp `NO_VALID_SOURCE`, chi phí tăng khoảng 30%; (c) chỉnh prompt (tăng phiên bản) yêu cầu luôn có ít nhất một ý từ `PROFILE` hoặc nguồn tin nhắn gần nhất, rồi đo lại bằng đúng bộ mẫu này.

## 5. Chi phí và độ trễ (lượt 1, 22 lần gọi, từ bảng `ai_invocations`)

| Chỉ số | Giá trị |
|---|---:|
| Token vào / ra | 43.262 / 15.079 |
| Chi phí ước tính | 0,2373 USD cho lượt 1 (khoảng 0,011 USD mỗi lần gọi); lượt chạy lại tốn thêm khoảng 0,24 USD |
| Độ trễ p50 / p95 các lần thành công | 5,3 giây / 17,9 giây |

Hồ sơ bàn giao của khách có nhiều dữ liệu là lần chậm nhất (17,9 giây); các lần thông thường 3–7 giây.

## 6. Giới hạn

- 8 khách hàng và 8 hội thoại lấy theo thứ tự đầu danh sách của một tổ chức (EDU), hai lượt chạy, một model, một phiên bản prompt; không suy ra cho dữ liệu thật hoặc các ngành khác. Chấm độ trung thực chỉ thực hiện trên lượt 1; lượt 2 chỉ dùng để đo tính ổn định.
- Dữ liệu tương tác của mẫu là nội dung mẫu tổng hợp, ngắn và lặp lại ("Ghi nhận tương tác CRM đa ngành #N"), nên khó phát hiện lỗi bịa chi tiết; độ trung thực trên dữ liệu thật phong phú hơn có thể khác.
- Người chấm là một công cụ AI (kèm đối chiếu tự động ngày và số tiền), không phải người; kết quả nên được một thành viên nhóm kiểm lại một mẫu nhỏ trước khi đưa vào báo cáo chính thức.
- Các ý bị bộ lọc loại không được chấm.
- Chưa đo tỷ lệ chấp nhận gợi ý trong demo (mục còn lại của AI-10).
