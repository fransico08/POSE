# AI-10 — Đánh giá trích tín hiệu bằng Claude Haiku 5.5 (30/11/2026)

Evidence chạy thật theo [runbook AI-10](ai-10-eval-runbook.md) và [định dạng dữ liệu](ai-10-eval-format.md). Provider theo DEC-43. Tài liệu này chỉ chứa số liệu tổng hợp; không có nội dung tin nhắn, khóa API hay đường dẫn kết nối.

## 1. Điều kiện chạy

| Mục | Giá trị |
|---|---|
| Provider / model | `claude` / `claude-haiku-5-5`, effort `low` |
| Prompt | `signal-extract.v3.guard1` |
| Tập dữ liệu | 197 tin tổng hợp, split `test`, 6 ngành; SHA-256 `82e43590febcde99de0169e64a84f4760921bccfab1f35a6fd4c024f4eaf8ede` |
| Commit chạy | `9213a98`, `gitDirty=false` |
| Run ID | `f18ec701-f1ad-4a93-a598-782ae954578d` (bắt đầu 20:27, kết thúc 20:37 ngày 30/11/2026, giờ Việt Nam) |
| Cấu hình | `delay-ms=1000`, `max-attempts=3`, `max-consecutive-errors=3`, timeout 45 giây, một model cho toàn bộ lượt chạy |
| Môi trường | Cụm PostgreSQL cô lập `127.0.0.1:54329`, database riêng tạo cho lần chạy; không dùng Supabase hay 5432 |
| Lần chạy thử | 5 mẫu (run `47304ba2-2253-43e1-b1d4-5d8a5d432530`) để kiểm khóa và cơ chế; không dùng làm số liệu |

Thư mục kết quả (`report.md`, `metrics.json`, `run.json`, `per-sample.jsonl`, `attempts.jsonl`) nằm ngoài repo theo runbook và không commit.

## 2. Kết quả

Số mẫu chấm chất lượng: 197/197. Không có lỗi hạ tầng, không có mẫu hết lượt thử, không có mã lỗi mô hình.

| Chỉ số | Ý định | Cảm xúc |
|---|---:|---:|
| Macro-F1 | 0,651 | 0,703 |
| Accuracy | 0,695 | 0,843 |
| Coverage | 0,939 | 0,929 |

Mẫu mô hình không trả dự đoán (`NO_PREDICTION`) được tính là sai: 12 mẫu ở ý định, 14 mẫu ở cảm xúc.

**Ý định theo lớp**

| Nhãn | Mẫu gold | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| ASK_INFO | 68 | 0,692 | 0,926 | 0,792 |
| ASK_PRICE | 35 | 0,853 | 0,829 | 0,841 |
| BOOKING | 9 | 0,833 | 0,556 | 0,667 |
| COMPLAINT | 8 | 0,625 | 0,625 | 0,625 |
| OTHER | 62 | 0,960 | 0,387 | 0,552 |
| PURCHASE_READY | 13 | 0,750 | 0,692 | 0,720 |
| SUPPORT | 2 | 0,222 | 1,000 | 0,364 |

**Cảm xúc theo lớp**

| Nhãn | Mẫu gold | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| NEGATIVE | 29 | 0,758 | 0,862 | 0,806 |
| NEUTRAL | 166 | 0,979 | 0,837 | 0,903 |
| POSITIVE | 2 | 0,250 | 1,000 | 0,400 |

**Nhận xét từ ma trận nhầm lẫn** (chi tiết trong `metrics.json` của lần chạy)
- Lỗi chính là `OTHER`: trong 62 tin gold `OTHER`, 20 tin bị gán `ASK_INFO` và 9 tin không có dự đoán; chỉ 24 tin đúng. Đây là cặp nhãn khó đã nêu ở DEC-39 (`ASK_INFO`/`OTHER`).
- Mô hình thiên về gán `ASK_INFO` (recall 0,926 nhưng precision 0,692).
- `SUPPORT` và `POSITIVE` chỉ có 2 mẫu gold mỗi lớp nên precision, recall và F1 của hai lớp này không đủ cỡ mẫu để kết luận; hai lớp này kéo macro-F1 xuống.
- Báo cáo của công cụ chỉ ghi cỡ mẫu theo ngành (38 CLI, 28 EDU, 30 LOG, 30 REA, 31 RET, 40 TECH), chưa có F1 theo ngành.

## 3. Độ đồng thuận nhãn

Cặp gán nhãn: 197. Cohen's kappa: ý định 0,433; cảm xúc 0,534. Cả hai dưới ngưỡng 0,60 của DEC-37.

Theo DEC-39, nhãn vòng 2 do công cụ AI gán mù, không phải người thứ hai. Con số trên là mức đồng thuận giữa nhãn vòng 1 và một lượt gán bằng AI, **không** phải độ đồng thuận giữa hai người gán, và không dùng để khẳng định chất lượng nhãn do người.

## 4. Chi phí và độ trễ

| Chỉ số | Giá trị |
|---|---:|
| Số lần gọi | 197 (đều `SUCCEEDED`) |
| Token vào / ra | 163.684 / 27.846 |
| Chi phí ước tính | 0,0303 USD (theo bảng giá Haiku 5.5: 0,10 / 0,50 USD mỗi triệu token) |
| Chi phí trên 100 tin | 0,0154 USD |
| Độ trễ p50 / p95 | 1.952 ms / 2.409 ms (nearest-rank, 197 lần gọi thành công) |

Chi phí và token lấy từ bảng `ai_invocations`, không phải hóa đơn của nhà cung cấp.

## 5. Giới hạn — phải nêu khi dùng số liệu này

- Một lần chạy, một model, một phiên bản prompt; chưa lặp để đo độ dao động giữa các lần chạy.
- Dữ liệu là hội thoại tổng hợp 197 tin. Kết quả không suy ra cho tin nhắn thật hoặc ngoài sáu ngành này.
- Lớp `SUPPORT` và `POSITIVE` mỗi lớp 2 mẫu; kết luận theo lớp chỉ mang tính tham khảo.
- Nhãn gold lấy từ Gold Dataset 197 tin của W15; độ tin cậy của nhãn bị giới hạn bởi kappa nêu ở mục 3.
- Không so trực tiếp với số liệu AI-07 của W15 (accuracy 77,9%, macro-F1 0,64 trên 386 tín hiệu): đó là dự đoán thô của hai model Gemini trộn lẫn, khác tập mẫu và cách tính, nên không cùng một phép đo.
- Chưa đo trong tài liệu này: tính trung thực của tóm tắt Copilot (kiểm mẫu thủ công) và tỷ lệ chấp nhận gợi ý trong demo. Hai mục còn lại của AI-10 cần làm riêng.
- Chạy bằng MockProvider chỉ kiểm cơ chế (macro-F1 ý định 0,173 trên cùng tập); không dùng làm số liệu đánh giá mô hình.

## 6. Tái lập

Công cụ chạy trong repo (profile `ai-eval`, lớp đánh giá của backend). Lệnh gói ngoài repo chỉ chuẩn bị môi trường (cụm 54329, database riêng, biến môi trường) rồi gọi công cụ theo runbook, với `--pose.ai.eval.split=test`. Để tái lập cần: đúng commit `9213a98`, đúng file dữ liệu (đối chiếu SHA-256 ở mục 1) và khóa Claude của người giữ khóa; khóa chỉ nhập qua ô nhập ẩn, không ghi file hay log.
