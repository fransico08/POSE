# UI-02 — Kế hoạch giao diện vùng làm việc

Ngày 02/12/2026. Mục tiêu là giúp nhân viên nhận biết sớm khách hàng cần chăm sóc, đọc số liệu theo quyền và tiếp tục công việc trên một giao diện đa ngành nhất quán.

## Quy tắc thị giác

Giữ Fraunces cho tiêu đề, Be Vietnam Pro cho nội dung, navy ở menu, xanh cho thao tác và amber cho cảnh báo theo token POSE. Dùng thang khoảng cách, bán kính, viền và bóng trong `tokens.css`; bổ sung token phái sinh khi cần. Ảnh ngành chỉ ở dải chào và có lớp phủ tối, chữ đủ tương phản. Tôn trọng focus bàn phím và giảm chuyển động.

## Wireframe

Tổng quan 1440 px

```text
[Menu] [Chào · tên · tổ chức · vai trò | kỳ | ảnh ngành]
       [E01] [E02 nổi bật] [B02] [E04] [A01]
       [Phễu Lead] [Tương tác theo kênh] [Việc hôm nay]
       [Cơ hội mở gần đây] [Hội thoại mới nhất]
```

Tổng quan 375 px

```text
[Menu] [Tổng quan]
[Chào · thông tin tổ chức]
[Kỳ và giải thích] [ảnh ngành thấp]
[Thẻ số liệu từng hàng]
[Phễu] [Kênh] [Việc] [Cơ hội] [Hội thoại]
```

Hộp thư 1440 px

```text
[Danh sách hội thoại] | [Tin nhắn · Copilot · Trả lời] | [Hồ sơ · Tín hiệu]
       cuộn riêng                 cuộn riêng                    cuộn riêng
```

Hộp thư 1100 px

```text
[Danh sách] | [Tin nhắn · Copilot · Trả lời]
            | [Hồ sơ · Tín hiệu]  (vùng phải cuộn chung)
```

Hộp thư 375 px

```text
[Danh sách] → [Quay lại · Tin nhắn · Trả lời · Hồ sơ]
```

Hồ sơ 360 1440 px

```text
[Avatar · tên · trạng thái · người phụ trách · nhóm]
[Định danh] [Cơ hội] [Tương tác] [Nhiệm vụ] [Hội thoại]
[Copilot · nguồn] [Tín hiệu · duyệt]
```

## Nguồn dữ liệu

| Khung | API và dữ liệu |
|---|---|
| Chào và điều hướng | `/auth/me`, mã tổ chức của phiên, `implementedNavigation` |
| Chỉ số hiện tại | `/dashboard/kpis`, A01, B02, E01, E02 |
| Phản hồi đầu tiên | `/dashboard/kpis`, E04 theo kênh, hai kỳ và đúng cùng kênh |
| Phễu Lead | `/dashboard/kpis`, A02, A03, A04, số hiện tại |
| Kênh tương tác | `/dashboard/kpis`, D01 theo kỳ |
| Việc hôm nay | `/dashboard/today`, scope của actor |
| Cơ hội mở gần đây | `/opportunities`, scope và thứ tự API |
| Hội thoại | `/conversations`, `/conversations/{id}/messages` |
| Hồ sơ 360, Copilot, tín hiệu | API Customer 360, Copilot và customer-signals theo scope từng hồ sơ và hội thoại |

Bộ chọn kỳ chỉ tác động E04, D01 và E05 nếu hiện. E04 chỉ so sánh khi hai giá trị cùng kênh có sẵn và kỳ trước khác 0. A01, A02–A04, B02, E01, E02 hiển thị «Hiện tại».

## Hiển thị theo quyền

| Khung | Admin | Manager | Sales | Care | Data Staff |
|---|---|---|---|---|---|
| Chào, menu | Theo phiên | Theo phiên | Theo phiên | Theo phiên | Theo phiên |
| Tổng hợp KPI | Theo dashboard.read | Theo phạm vi | Theo phạm vi | KPI áp dụng | Tổng hợp toàn tổ chức |
| Phễu Lead | Nếu KPI áp dụng | Nếu KPI áp dụng | Nếu KPI áp dụng | Ẩn khi ngoài phạm vi | Nếu KPI áp dụng |
| Kênh tương tác | Nếu KPI áp dụng | Nếu KPI áp dụng | Nếu KPI áp dụng | Ẩn khi ngoài phạm vi | Nếu KPI áp dụng |
| Việc hôm nay | Nếu applicable | Nếu applicable | Nếu applicable | Việc được phép | Ẩn khi applicable=false |
| Cơ hội | Theo opportunity.read và scope | Theo permission và scope | Theo permission và scope | Ẩn nếu không có quyền | Ẩn khi không có scope |
| Hội thoại | Theo permission và scope | Team/được giao | Được giao | Được giao | Ẩn |
| Tín hiệu, Copilot | Theo permission và scope | Theo permission và scope | Theo permission và scope | Theo permission và scope | Ẩn nội dung |

Quyền thực tế trong phiên và availability từ API quyết định hiển thị, bảng chỉ mô tả các trường hợp thông thường.

## Thành phần và rủi ro

Mở rộng StatCard, PageHeader, StatusPill, SegmentedTabs, Avatar và TodayWork. Dự kiến dùng chung PanelCard, ChannelChip, MessageBubble, IndustryBanner và bảng ánh xạ ngành. Giữ cuộn độc lập hộp thư theo QA-14/20, nhãn truy cập và nút cách nhau tối thiểu 8 px. Rủi ro gồm ảnh có vùng sáng, bucket KPI đa tiền tệ hoặc đa kênh, dữ liệu thiếu, lỗi mạng, focus khi chuyển hội thoại và thay đổi chiều cao tại 200% zoom. Ảnh cần kiểm thực tế trên dữ liệu demo; không coi kiểm tự động là chứng nhận WCAG.


## Tiến độ

Ngày 02/12/2026, nhánh Tài. Đã có commit `216743a` cho ánh xạ ngành và hàm so sánh E04, `de6d734` nối ảnh năm ngành, chọn kỳ và so sánh E04 vào Tổng quan. A01/B02/E01/E02 hiển thị «Hiện tại»; request kỳ trước chỉ yêu cầu E04. Typecheck và lint đạt, 20 test Tổng quan liên quan đạt.

Ưu tiên 1 chưa hoàn tất: bổ sung minh họa RET và gradient fallback theo thiết kế, làm nổi bật E02 đúng màu/tương phản, biểu thị tăng E04 là xấu, các khung phễu Lead, tương tác theo kênh, cơ hội mở, cấu trúc lưới, icon Việc hôm nay, skeleton và trạng thái rỗng. Kiểm thêm đầy đủ phép tính kỳ, so sánh đa kênh, quyền và ảnh. Sau đó chạy lại typecheck, lint, Vitest liên quan trước khi chuyển Ưu tiên 2. Ưu tiên 2–4, Vitest toàn bộ, E2E, ảnh trước/sau và evidence chưa thực hiện.
