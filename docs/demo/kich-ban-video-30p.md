# Kịch bản Video Báo cáo & Demo 30 phút — POSE CRM.AI

> Bản HTML tương tác (có bộ lọc theo người nói, chế độ chữ to đọc quay và nút In/Lưu PDF): mở trực tiếp [kich-ban-video-30p.html](kich-ban-video-30p.html) trên trình duyệt.

- **Mục tiêu (theo yêu cầu GVHD):** Trình bày trong **30 phút** như báo cáo hội đồng, làm rõ 3 trọng tâm: **(1) Phần mềm làm gì? (2) Có gì nổi bật? (3) Áp dụng AI thế nào?**
- **Đồng bộ bộ slide Canva `CRM_AI` (10 slide):** Trình chiếu tiến đều `Slide 1 → 8 → Live Demo → Slide 8 (Kết quả đo) → Slide 9 → 10` (không nhảy cóc slide).
- **Phân công 3 thành viên:**
  - **Huỳnh Minh Tài (12 phút):** Clip 1 (5p00), Clip 4A (2p00), Clip 4D (2p00), Clip 6 (3p00).
  - **Nguyễn Đức Thắng (9p30):** Clip 3 (2p30), Clip 4B (4p00), Clip 5B (3p00).
  - **Văn Phạm Thảo Nhi (8p30):** Clip 2 (2p30), Clip 4C (3p00), Clip 5A (3p00).

## 1. Bảng phân bổ 6 clip (tổng 30 phút • Khớp 10/10 slide Canva)

| Clip | Mốc giờ | Thời lượng | Người nói | Slide Canva | Trọng tâm |
|---|---|---:|---|---|---|
| Clip 1 | 00:00 – 05:00 | 5p00 | **Tài** | Slide 1–4 | Mở đầu, bài toán rò rỉ giá trị (`6/10` lead có phản hồi, `2 ngày` trễ, `8` hồ sơ chưa tương tác), tổng quan CRM Core, bàn giao & 21-KPI dashboard |
| Clip 2 | 05:00 – 07:30 | 2p30 | **Nhi** | Slide 5 | Phân quyền 5 vai trò (cưỡng chế ở backend) + Thiết kế dữ liệu đa ngành (6 tổ chức, 46 bảng V1–V18, 300 hội thoại & 197 mẫu AI-05) |
| Clip 3 | 07:30 – 10:00 | 2p30 | **Thắng** | Slide 6–8 | Kiến trúc 6 tầng (`ACID / Decoupled / Pluggable`), kênh thật & Outbox, AI có kiểm soát 5 bước & lộ trình 7 bước demo |
| Clip 4A | 10:00 – 12:00 | 2p00 | **Tài** | Live Demo | **Demo:** Tổng quan EDU, 5 màn quản trị (che secret, khóa tự sửa quyền) & so sánh menu RBAC |
| Clip 4B | 12:00 – 16:00 | 4p00 | **Thắng** | Live Demo | **Demo (Capture & Handover):** Hộp thư đa kênh, Workflow tự tạo Task, Lead → Convert nguyên tử → Cơ hội nhiều dòng |
| Clip 4C | 16:00 – 19:00 | 3p00 | **Nhi** | Live Demo | **Demo (Assist & Monitor):** Tín hiệu khách hàng (7 ý định, 3 cảm xúc, bằng chứng + duyệt tay) & Báo cáo KPI Giá trị – Rò rỉ (E01–E05) |
| Clip 4D | 19:00 – 21:00 | 2p00 | **Tài** | Live Demo | **Demo (Assist & Handover):** AI Copilot trên Hồ sơ 360 (lọc mục, bấm chip nguồn nhảy bằng chứng), Đổi phụ trách & Quản trị AI |
| Clip 5A | 21:00 – 24:00 | 3p00 | **Nhi** | Slide 8 (phải) | Kết quả AI-10 (`84,3%` Sentiment / `69,5%` Intent trên 197 mẫu, `$0.0154`/100 tin), DEC-39 & đối soát KPI SQL–API `30/30` |
| Clip 5B | 24:00 – 27:00 | 3p00 | **Thắng** | Slide 8 (trái) | Tổng kiểm W17 (`472` H2 + `34` skip / PG `Verified`, `460/460` Vitest, `50+1` E2E), an toàn AI & hiệu năng `-Scale` |
| Clip 6 | 27:00 – 30:00 | 3p00 | **Tài** | Slide 9–10 | Deploy Online (`https://pose-crm.vercel.app`) + CI/Docker, Kết luận (`Delivered / Limits / Thesis next` — KLTN) & Q&A |

## 2. Checklist chuẩn bị 15 phút trước khi quay

1. Chạy local `powershell -File .\scripts\dev.ps1 -Database pose_dev_w13_demo -NoBrowser` (mượt 0 độ trễ, có sẵn 300 hội thoại & gợi ý Claude thật).
2. Mở sẵn 2 profile trình duyệt riêng đã đăng nhập trước (`Admin/Manager` và `Care/Sales`) để không gõ hay lộ mật khẩu khi quay.
3. Đánh thức trước bản online 2 phút (`https://pose-crm-backend.onrender.com/api/v1/auth/me` → mở sẵn tab `https://pose-crm.vercel.app`).
4. Quay bằng OBS (`1920×1080`, 30fps) tách thành 6 clip độc lập theo bảng trên rồi ghép lại cho nhàn và đều âm lượng.
5. Lưu ý khoa học: không phóng đại chất lượng AI, nêu rõ dữ liệu tổng hợp 197 mẫu, lượt gán mù vòng 2 có AI hỗ trợ (DEC-39), và không lộ bí mật/mật khẩu/token.
