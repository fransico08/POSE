# Kịch bản Video Báo cáo & Demo 30 phút — POSE CRM.AI

> Bản HTML tương tác (có bộ lọc theo người nói, chế độ chữ to đọc quay và nút In/Lưu PDF): mở trực tiếp [kich-ban-video-30p.html](kich-ban-video-30p.html) trên trình duyệt.

- **Mục tiêu (theo yêu cầu GVHD):** Trình bày trong **30 phút** như báo cáo hội đồng, làm rõ 3 trọng tâm: **(1) Phần mềm làm gì? (2) Có gì nổi bật? (3) Áp dụng AI thế nào?**
- **Phân công 3 thành viên:**
  - **Huỳnh Minh Tài (~13 phút):** Clip 1 (5p30), Clip 4A (2p00), Clip 4D (2p00), Clip 6 (3p00).
  - **Nguyễn Đức Thắng (~9 phút):** Clip 3 (2p00), Clip 4B (4p00), Clip 5B (3p00).
  - **Văn Phạm Thảo Nhi (~8 phút):** Clip 2 (2p30), Clip 4C (3p00), Clip 5A (3p00).

## 1. Bảng phân bổ 6 clip (tổng 30 phút)

| Clip | Mốc giờ | Thời lượng | Người nói | Trọng tâm |
|---|---|---:|---|---|
| Clip 1 | 00:00 – 05:30 | 5p30 | **Tài** | Mở đầu, bài toán rò rỉ giá trị, kiến trúc 6 tầng, Multi-tenant, RBAC & AI Gateway |
| Clip 2 | 05:30 – 08:00 | 2p30 | **Nhi** | Dữ liệu đa ngành (6 tổ chức, 46 bảng V1–V18), bộ 300 hội thoại & 197 mẫu nhãn AI-05 |
| Clip 3 | 08:00 – 10:00 | 2p00 | **Thắng** | 19 Use Case, tích hợp kênh thật (Telegram, Messenger dev mode, Zalo mô phỏng) & Workflow Outbox |
| Clip 4A | 10:00 – 12:00 | 2p00 | **Tài** | **Demo:** Tổng quan EDU, 5 màn quản trị (che secret, khóa tự sửa quyền) & so sánh menu RBAC |
| Clip 4B | 12:00 – 16:00 | 4p00 | **Thắng** | **Demo:** Hộp thư đa kênh, Workflow tự tạo Task, Lead → Convert nguyên tử → Cơ hội nhiều dòng |
| Clip 4C | 16:00 – 19:00 | 3p00 | **Nhi** | **Demo:** Tín hiệu khách hàng (bằng chứng + duyệt tay) & Báo cáo KPI Giá trị – Rò rỉ (E01–E05) |
| Clip 4D | 19:00 – 21:00 | 2p00 | **Tài** | **Demo:** AI Copilot trên Hồ sơ 360 (lọc mục, bấm chip nguồn nhảy bằng chứng), Bàn giao & Quản trị AI |
| Clip 5A | 21:00 – 24:00 | 3p00 | **Nhi** | Đánh giá AI-10 (197 mẫu: Intent F1 0,651 / Acc 69,5%; Sentiment F1 0,703 / Acc 84,3%), DEC-39 & đối soát KPI 30/30 |
| Clip 5B | 24:00 – 27:00 | 3p00 | **Thắng** | Tổng kiểm khóa phiên bản W17 (506 H2, PG `Verified`, 460 Vitest, 50 E2E + `@workflow`), an toàn AI & hiệu năng `-Scale` |
| Clip 6 | 27:00 – 30:00 | 3p00 | **Tài** | CI/Docker/Deploy Online (`https://pose-crm.vercel.app`), giới hạn đã biết (DEC-36/39/42) & hướng KLTN |

## 2. Checklist chuẩn bị 15 phút trước khi quay

1. Chạy local `powershell -File .\scripts\dev.ps1 -Database pose_dev_w13_demo -NoBrowser` (mượt 0 độ trễ, có sẵn 300 hội thoại & gợi ý Claude thật).
2. Mở sẵn 2 profile trình duyệt riêng đã đăng nhập trước (`Admin/Manager` và `Care/Sales`) để không gõ hay lộ mật khẩu khi quay.
3. Đánh thức trước bản online 2 phút (`https://pose-crm-backend.onrender.com/api/v1/auth/me` → mở sẵn tab `https://pose-crm.vercel.app`).
4. Quay bằng OBS (`1920×1080`, 30fps) tách thành 6 clip độc lập theo bảng trên rồi ghép lại cho nhàn và đều âm lượng.
5. Lưu ý khoa học: không phóng đại chất lượng AI, nêu rõ dữ liệu tổng hợp 197 mẫu, lượt gán mù vòng 2 có AI hỗ trợ (DEC-39), và không lộ bí mật/mật khẩu/token.
