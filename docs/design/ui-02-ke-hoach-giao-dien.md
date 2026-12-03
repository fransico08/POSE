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

Ngày 02/12/2026, nhánh Tài.

Ưu tiên 1 (Tổng quan) đã xong về mã: ảnh ngành năm tổ chức, minh họa bán lẻ RET dùng chung `RetailArt`, nền gradient navy-amber cho mã khác, thẻ E02 nổi bật chỉ khi có dữ liệu, so sánh E04 theo kênh (tăng là xấu, có biểu tượng và chữ), khung Phễu Lead, Tương tác theo kênh, Việc hôm nay có icon, Cơ hội mở cập nhật gần đây, Hội thoại mới nhất dùng chung thẻ với Hộp thư, skeleton đúng hình khung và trạng thái rỗng. Khung cơ hội đặt tên «cập nhật gần đây» vì API sắp theo `updated_at` giảm dần, không sắp theo giá trị.

Ưu tiên 2 (Hộp thư) đã xong về mã: thẻ hội thoại có Avatar, chip kênh, xem trước tối đa hai dòng, thời gian tương đối kèm `title`, nhãn «Chờ phản hồi» nổi bật, viền trái cho thẻ đang chọn; bong bóng tin nhắn khách/nhân viên với dấu phân cách ngày; khối Copilot có nhãn AI; thẻ hồ sơ liên quan. Danh sách hội thoại chưa có tên hồ sơ nên Avatar lấy chữ cái của tên kênh.

Ưu tiên 3–4 làm ở mức tinh chỉnh: thẻ đầu Hồ sơ 360 có Avatar, icon cho tiêu đề mục, nhấn amber cho khối Copilot; bảng danh sách có tiêu đề cột nền nhạt và tên in đậm. Menu trái giữ nguyên vì đã có vạch amber và nền chọn từ trước; không làm ô «Tổ chức» tùy chọn. Chưa thêm Avatar người phụ trách vào từng bảng danh sách và chưa đổi vị trí nút «Thêm …».

Kiểm thử và ảnh trước/sau xem `docs/testing/ui-02-2026-12-02.md`.

Ngày 03/12/2026: đã sửa lớp phủ dải chào (gradient, ảnh hiện rõ bên phải), thẻ KPI dài và bổ sung ảnh trước/sau. Chưa làm, để sau đóng băng: Avatar người phụ trách trong bảng Lead và Cơ hội, đầu bảng dính khi cuộn; các trang chi tiết, form và trang lỗi vẫn giữ giao diện cũ.
