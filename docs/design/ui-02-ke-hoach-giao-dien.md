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

Tổng quan đã có ảnh ngành cho EDU, REA, TECH, LOG, CLI và minh họa bán lẻ RET. Bộ chọn kỳ điều khiển số liệu theo kỳ. E04 so sánh cùng kênh theo DEC-44. Các chỉ số ảnh chụp và phễu Lead ghi «Hiện tại». Trang có thẻ E02 nổi bật khi có số liệu, khung kênh tương tác, Việc hôm nay, cơ hội mở cập nhật gần đây và hội thoại mới nhất.

Hộp thư đã có thẻ hội thoại, chip kênh dùng chung với Tổng quan, dấu phân cách ngày, bong bóng tin nhắn và khung Copilot. Avatar hội thoại lấy tên kênh vì API danh sách chưa có tên hồ sơ. Các vùng cuộn theo độ rộng phục vụ bố cục đã chốt ở QA-14 và QA-20.

Hồ sơ 360 có thẻ đầu với Avatar và tiêu đề mục có icon. Các trang danh sách đã có đầu bảng dính trong vùng cuộn ở nơi dùng bảng, hàng hover, căn số và liên kết tên dễ nhận biết. Lead, Khách hàng, Cơ hội và Nhiệm vụ dùng Avatar người phụ trách. Các trạng thái rỗng có nút hành động khi đủ điều kiện thao tác.

Sau đóng băng mới xem xét trang chi tiết, form và trang lỗi. Menu và topbar giữ giao diện hiện có. Tên hồ sơ cho Avatar Hộp thư cần nguồn dữ liệu phù hợp nếu được đưa vào phạm vi sau này.

Nhóm giao diện quản trị (DEC-48) đã bổ sung 5 màn hình theo hệ thiết kế UI-02 và quyền từ `/auth/me`: Người dùng (`/app/nguoi-dung`), Vai trò & quyền (`/app/vai-tro`), Nhật ký hệ thống (`/app/nhat-ky`), Kênh hội thoại (`/app/kenh`) và Quản trị AI (`/app/quan-tri-ai`). Màn hình Nhóm (`/app/nhom`) và giám sát Workflow chưa triển khai do chưa có endpoint quản trị tương ứng; Quản trị AI hiện dùng API tổng hợp `/ai/status` và `/ai/metrics` (chưa có endpoint danh sách từng lượt gọi `GET /api/v1/ai/invocations`).

Kết quả kiểm thử và bảng ảnh trước/sau ở [bằng chứng UI-02](../testing/ui-02-2026-12-02.md).
