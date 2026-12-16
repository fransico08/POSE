# Báo cáo Rà soát Layout UI, Button & Font — Dashboard POSE CRM.AI (Pha A)

- **Ngày kiểm tra:** 16/12/2026
- **Nhánh / Môi trường:** nhánh `Tài` tại `D:\POSE`, chạy bản build production qua `scripts/e2e-env.ps1 -TestFile e2e/ui03-audit.spec.ts` (PostgreSQL 18 cô lập `127.0.0.1:54329`, backend `8081`, frontend `3011`, dữ liệu demo sạch EDU).
- **Phạm vi kiểm:** toàn bộ **36 route** trong `frontend/src/app/(app)/` × **5 vai trò** (`Quản trị / admin`, `Quản lý / mgr`, `Kinh doanh / s01`, `Chăm sóc / care`, `Dữ liệu / data`) × **5 bề rộng** (`1440`, `1280`, `1024`, `768`, `390` px) + **zoom 200%** (`720×450`, DPR 2) = **278 lượt kiểm tự động**.
- **Skill đã dùng:**
  - `ui-ux-pro-max` (tra cứu local `scripts/search.py`, không `--persist`/`--force` cho trạng thái button, focus, disabled, glow trên nền tối).
  - `frontend-ui-engineering` (chuẩn cấu trúc component, accessibility WCAG 2.2 AA, responsive).
  - `browser-testing-with-devtools` (do môi trường không có Chrome DevTools MCP, thay bằng Playwright Chromium 1.64.1 trên phiên thực tế).

---

## 1. Tóm tắt kết quả rà soát Pha A

| Nhóm kiểm tra | Kết quả hiện tại | Mức độ |
|---|---|---|
| **Chồng nút (`getBoundingClientRect` giao nhau)** | **0 lỗi** trên toàn bộ 278 lượt kiểm | Đạt |
| **Vùng chạm `< 24×24 px` (WCAG 2.2 2.5.8)** | **0 lỗi** trên toàn bộ 278 lượt kiểm | Đạt |
| **Tràn ngang trang (`scrollWidth > innerWidth`)** | **1 lỗi** trên `/app/bao-cao` tại `1024 px` (`1035 > 1024`, +11 px) | **Cao** |
| **Bố cục thanh thao tác trang chi tiết** | **6 lượt** trên `/app/khach-hang/[id]` (và tương tự `/app/lead/[id]`): 4 nút đặt trần trực tiếp trong grid `.offering-page`, giãn dài 100% chiều rộng trang | **Trung bình** |
| **Nút xuống nhiều dòng làm vỡ chiều cao (66–138 px)** | **13 lượt** tại `768 px`, `390 px` và `zoom 200%` trên `/app/san-pham/[id]`, `/app/co-hoi/[id]`, `/app/khach-hang-360/[id]` | **Trung bình** |
| **Trạng thái `disabled` nhầm sang `busy` (`cursor: wait`, `opacity: 1`)** | **104 lượt** trên 12 route (mọi nút phân trang, xóa dòng, đổi phụ trách bị khóa) | **Trung bình** |
| **Phân mảnh hệ thống Button** | **15 thẻ `<button>` thô** (13 file) và **54 chỗ tự viết `className="...button..."`** (35 file) ngoài landing; thiếu biến thể `ai`, `on-dark`, `IconButton`, hover của `danger`, active press và busy spinner giữ nguyên độ rộng | **Trung bình** |
| **Font & Dấu tiếng Việt** | `Be Vietnam Pro` **đã nạp đủ 4 weight 400/500/600/700** (Next.js `localFont` đăng ký tên nội bộ `vietnam`, không fallback sang font hệ thống); `Fraunces` chỉ dùng cho `.pose-page-header h1` và số liệu lớn (0 chỗ dùng sai trong nút/form/bảng); **0 lỗi cắt dấu (`line-height < 1.18`)**. Cần rà bổ sung `font-variant-numeric: tabular-nums` đồng bộ cho bảng/số liệu và thống nhất H1 trang chi tiết. | **Thấp** |

---

## 2. Bảng chi tiết lỗi phát hiện và nguyên nhân trong mã nguồn

| # | Route | Vai trò | Bề rộng | Lỗi phát hiện | Mức độ | Nguyên nhân trong code (`file:dòng`) | Ảnh minh chứng |
|---|---|---|---|---|---|---|---|
| 1 | `/app/bao-cao` | `mgr` | `1024` | Tràn ngang trang: `scrollWidth=1035px > innerWidth=1024px` (+11 px) | **Cao** | `frontend/src/styles/dashboard.css` (bộ lọc kỳ/nhóm hoặc thẻ KPI chưa co đủ khi sidebar 256 px mở ở 1024 px) | *(đã đo DOM)* |
| 2 | `/app/khach-hang/[id]` (và `/app/lead/[id]`) | `mgr` | `1440`, `1280`, `1024`, `768`, `390`, `zoom200` | 4 nút (`Xem hồ sơ 360`, `Thêm cơ hội`, `Thêm tương tác`, `Thêm nhiệm vụ`) đặt trần trực tiếp làm con của `.offering-page` (`display: grid`), kéo giãn thành 4 thanh rộng 100% xếp chồng dọc | **Trung bình** | `frontend/src/components/crm/CrmDetail.tsx:78-82` | [before-customer-detail-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-customer-detail-1440.png) |
| 3 | `/app/san-pham/[id]` | `mgr` | `768`, `390`, `zoom200` | Nút `"Tạo Lead cho sản phẩm này"` vỡ xuống nhiều dòng cao **138 px** ở `390 px` (`90 px` ở `768 px`, `66 px` ở `zoom200`); `"Danh sách"`, `"Chỉnh sửa"`, `"Ngừng kích hoạt"` cao `66 px` | **Trung bình** | `frontend/src/styles/offerings.css:184-185` (`.offering-detail-actions .button { flex: 1 }` ép cả 4 nút chen 1 hàng hẹp) và `frontend/src/components/offerings/OfferingDetail.tsx:55,64` | *(đã đo DOM)* |
| 4 | `/app/co-hoi/[id]` | `mgr` | `768`, `390`, `zoom200` | Nút `"Chốt thành công"` vỡ cao **90 px** ở `390 px` (`66 px` ở `768 px`, `zoom200`); `"Chỉnh sửa"`, `"Chốt thất bại"` cao `66 px` ở `390 px` | **Trung bình** | `frontend/src/styles/offerings.css:184-185` và `frontend/src/components/opportunities/OpportunityDetail.tsx:39` | *(đã đo DOM)* |
| 5 | `/app/khach-hang-360/[id]` | `mgr` | `390` | Nút `"Soạn hồ sơ bàn giao"` xuống 2 dòng cao `66 px` | **Trung bình** | `frontend/src/components/customer360/CustomerCopilotSection.tsx` + `frontend/src/styles/buttons.css:1` (thiếu `white-space: nowrap` có kiểm soát) | [before-customer-360-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-customer-360-1440.png) |
| 6 | 12 route danh sách & form (`/app/lead`, `/app/khach-hang`, `/app/co-hoi`, `/app/co-hoi/them`, `/app/co-hoi/[id]/chinh-sua`, `/app/tuong-tac`, `/app/nhiem-vu`, `/app/hoi-thoai`, `/app/san-pham`, `/app/phan-cong`, `/app/nguoi-dung`, `/app/khach-hang-360/[id]`) | `admin`, `mgr`, `s01`, `care` | Mọi bề rộng | Mọi nút `disabled` (`Trước`, `Trang trước`, `Xóa dòng 1`, `Đổi người phụ trách`...) đều có `cursor: wait` và `opacity: 1` — không phân biệt được với nút đang bấm được hay đang `busy` | **Trung bình** | `frontend/src/styles/globals.css:26` (`button:disabled { cursor: wait; }`) và `frontend/src/styles/buttons.css:10` (`.button:disabled { opacity: 1; cursor: wait; }`) | [before-lead-list-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-lead-list-1440.png) |
| 7 | Toàn vùng `(app)` (35 file) | Mọi vai trò | Mọi bề rộng | 15 `<button>` thô + 54 `className="...button..."` rời rạc; `.button-danger` thiếu `:hover`; thiếu trạng thái `:active`, thiếu spinner `busy` giữ nguyên độ rộng, thiếu `IconButton`, thiếu biến thể `ai` và `on-dark` | **Trung bình** | `frontend/src/components/ui/Button.tsx:1-5`, `frontend/src/styles/buttons.css:1-11` và 35 file component trong `frontend/src/components/` | [before-overview-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-overview-1440.png), [before-admin-users-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-admin-users-1440.png) |

---

## 3. Đặc tả Hệ thống Button đề xuất cho Pha B (chờ Tài chốt)

### 3.1. Token mới trong `frontend/src/styles/tokens.css` (đã kiểm tương phản WCAG 2.2 AA bằng sRGB)

| Token đề xuất | Giá trị | Tỉ lệ tương phản đã đo |
|---|---|---|
| `--radius-pill` | `9999px` | — |
| `--pose-primary-gradient` | `linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)` | Chữ `#fff`: **5,17:1** (đầu xanh) · **6,29:1** (cuối indigo) — Đạt AA |
| `--pose-primary-gradient-hover` | `linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%)` | Chữ `#fff`: **6,70:1** · **7,90:1** — Đạt AA |
| `--pose-ai-gradient` | `linear-gradient(135deg, #6d28d9 0%, #2563eb 100%)` | Chữ `#fff`: **7,10:1** (đầu tím) · **5,17:1** (cuối xanh) — Đạt AA |
| `--pose-ai-gradient-hover` | `linear-gradient(135deg, #5b21b6 0%, #1d4ed8 100%)` | Chữ `#fff`: **8,98:1** · **6,70:1** — Đạt AA |
| `--pose-danger-hover` | `#991b1b` | Chữ `#fff`: **8,31:1** (mặc định **6,47:1**) — Đạt AA |
| `--pose-glow-primary` | `0 6px 18px rgb(37 99 235 / 0.28), 0 1px 3px rgb(15 23 42 / 0.10)` | Chỉ dùng khi hover CTA chính (tối đa 1–2 điểm/màn) |
| `--pose-glow-ai` | `0 6px 20px rgb(109 40 217 / 0.30), 0 1px 3px rgb(15 23 42 / 0.10)` | Chỉ dùng khi hover nút AI Copilot |
| `--pose-glass-bg` / `-hover` | `rgb(255 255 255 / 0.10)` / `rgb(255 255 255 / 0.16)` | Chữ `#f8fafc` trên `#0b1220`: **13,79:1** / **11,25:1** |
| `--pose-glass-border` | `rgb(148 163 184 / 0.55)` | Viền trên `#0b1220`: **3,03:1** — Đạt ≥ 3:1 |
| `--pose-glow-dark` | `0 0 0 1px rgb(147 197 253 / 0.35), 0 6px 18px rgb(37 99 235 / 0.28)` | Hover nút `on-dark` |
| `--pose-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Chỉ animate `transform`, `opacity`, `box-shadow`, `background-position` (`150–200 ms`, tắt khi `prefers-reduced-motion: reduce`) |

### 3.2. API Component (`src/components/ui/Button.tsx`)
- `Button`: `variant = "primary" | "secondary" | "ghost" | "danger" | "ai" | "on-dark"`, `size = "sm" | "md" | "lg"`, `shape = "control" | "pill"` (CTA chính dùng `pill`; bảng/form dùng `control` 8 px), `busy?: boolean` (spinner giữ nguyên độ rộng bằng nhãn ẩn `visibility: hidden` để không nhảy layout), `leadingIcon`, `trailingIcon` (icon mũi tên dịch nhẹ `+3px` khi hover).
- `ButtonLink`: bọc `next/link` dùng chung style & props với `Button` để thay toàn bộ `<Link className="button button-...">` rời rạc.
- `IconButton`: nút chỉ có icon, bắt buộc `aria-label`, vùng chạm tối thiểu `40–44 px` (hoặc `32 px` cho `sm` trong bảng).

### 3.3. Ảnh demo bản đề xuất (Nền sáng & Nền tối)
- Bản tương tác HTML: [button-system-demo.html](assets/ui-03-button-layout-audit-2026-12-16/button-system-demo.html)
- Nền sáng (`--pose-canvas`): [demo-buttons-light.png](assets/ui-03-button-layout-audit-2026-12-16/demo-buttons-light.png)
- Nền tối (`--pose-sidebar-workspace` / banner): [demo-buttons-dark.png](assets/ui-03-button-layout-audit-2026-12-16/demo-buttons-dark.png)

---

## 4. Điểm cần Tài quyết định trước khi chạy Pha B & C

1. **Chốt hệ thống Button đề xuất** (6 biến thể `primary`, `secondary`, `ghost`, `danger`, `ai`, `on-dark`; kích thước `sm/md/lg`; bo `pill` cho CTA chính và AI, `--radius-control` cho nút bảng/form; hoạt họa 150–200 ms tắt theo `prefers-reduced-motion`).
2. **Đề xuất nhãn nút (không tự đổi chữ khi chưa duyệt):** Nút `"Tạo Lead cho sản phẩm này"` trên `/app/san-pham/[id]` dài 25 ký tự khiến bị vỡ 4 dòng ở 390 px khi dùng `flex: 1`.
   - **Phương án 1 (Khuyên dùng — giữ nguyên nhãn):** Giữ nguyên chữ `"Tạo Lead cho sản phẩm này"` để không ảnh hưởng test/accessible name, chỉ sửa CSS bỏ `flex: 1` ép hàng ở mobile để nút chiếm 1 hàng gọn đẹp.
   - **Phương án 2:** Rút gọn nhãn thành `"Tạo Lead"` (khi đó sẽ cập nhật kèm test Vitest/E2E).
3. **Bản nháp `DEC-49` (sau mốc khóa 11/12/2026):** Sẽ ghi vào `docs/meetings/decision-log.md` theo mẫu `DEC-38` khi Tài duyệt triển khai Pha B & C, và chạy lại đầy đủ kiểm chứng bản khóa (lint, typecheck, Vitest, build, E2E, Playwright audit 0 lỗi) + liệt kê các ảnh báo cáo Hình 5.3–5.37 cần chụp lại.

---

## 5. Kết quả sau triển khai Pha B & C (16/12/2026)

### 5.1. So sánh số lỗi trước / sau (278 lượt kiểm tự động trên 36 route × 5 vai trò × 5 bề rộng + zoom 200%)

| Nhóm lỗi | Trước sửa (Pha A) | Sau sửa (Pha B & C) | Cách sửa & File chính |
|---|---:|---:|---|
| Tràn ngang trang (`page-overflow`) | 1 (`/app/bao-cao` @ 1024 px, +11 px) | **0** | Thêm `min-width: 0`, hạ `minmax` KPI xuống `13rem`, cho `.pose-status` wrap hợp lý và đổi 1 cột panel dưới `68rem` (`frontend/src/styles/dashboard.css`) |
| Thanh thao tác trang chi tiết đặt trần (`header-layout`) | 6 (`/app/khach-hang/[id]`, `/app/lead/[id]`) | **0** | Gom 4–5 nút vào `<div className="offering-detail-actions" role="group" aria-label="Thao tác nhanh">` (`frontend/src/components/crm/CrmDetail.tsx`) |
| Nút vỡ xuống nhiều dòng (`button-wrap`) | 13 (`/app/san-pham/[id]`, `/app/co-hoi/[id]`, `/app/khach-hang-360/[id]`) | **0** | Thay `.offering-detail-actions .button { flex: 1 }` thành `flex: 0 1 auto; max-width: 100%` (`offerings.css`), giữ nguyên nhãn `"Tạo Lead cho sản phẩm này"` theo Phương án 1; thêm `.button-content` inline-flex (`Button.tsx`, `buttons.css`) |
| Trạng thái `disabled` dùng `cursor: wait` / `opacity: 1` | 104 (12 route) | **0** | Sửa `globals.css:26` và `buttons.css`: `disabled` đổi `opacity: 0.48`, `cursor: not-allowed` (giữ nguyên kích thước/vị trí); `busy` giữ nhãn chữ cạnh spinner với `aria-busy="true"`, `cursor: progress` |
| Chồng nút (`overlap`) & Vùng chạm `< 24×24 px` | 0 | **0** | Giữ nguyên ngưỡng chạm `≥ 32–44 px` |
| Phân mảnh Button & thiếu biến thể | 15 `<button>` thô + 54 `className="...button..."` | **Đã gom về `Button` / `ButtonLink` / `IconButton`** | Thêm 6 biến thể (`primary`, `secondary`, `ghost`, `danger`, `ai` kèm `SparklesIcon` đồng bộ `AiBadge`, `on-dark`), hiệu ứng vệt sáng lướt 1 lần (`600 ms`) khi hover `primary`/`ai` (tắt khi `prefers-reduced-motion: reduce`), scope `.app-shell` để **không đổi `/` và `/dang-nhap`** |
| **Tổng cộng** | **124** | **0** | — |

### 5.2. Ảnh đối chiếu trước / sau

| Màn hình | Ảnh trước (Pha A) | Ảnh sau (Pha B & C) |
|---|---|---|
| Chi tiết Khách hàng (1440 px) | [before-customer-detail-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-customer-detail-1440.png) | [after-customer-detail-1440.png](assets/ui-03-button-layout-audit-2026-12-16/after-customer-detail-1440.png) |
| Hồ sơ khách hàng 360 (1440 px) | [before-customer-360-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-customer-360-1440.png) | [after-customer-360-1440.png](assets/ui-03-button-layout-audit-2026-12-16/after-customer-360-1440.png) |
| Danh sách Lead (1440 px & Zoom 200%) | [before-lead-list-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-lead-list-1440.png) · [zoom200](assets/ui-03-button-layout-audit-2026-12-16/before-lead-list-zoom200.png) | [after-lead-list-1440.png](assets/ui-03-button-layout-audit-2026-12-16/after-lead-list-1440.png) · [zoom200](assets/ui-03-button-layout-audit-2026-12-16/after-lead-list-zoom200.png) |
| Tổng quan (1440 px & 390 px) | [before-overview-1440.png](assets/ui-03-button-layout-audit-2026-12-16/before-overview-1440.png) · [390px](assets/ui-03-button-layout-audit-2026-12-16/before-overview-390.png) | [after-overview-1440.png](assets/ui-03-button-layout-audit-2026-12-16/after-overview-1440.png) · [390px](assets/ui-03-button-layout-audit-2026-12-16/after-overview-390.png) |
| Báo cáo (1024 px — đã hết tràn ngang) | *(tràn +11 px)* | [after-dashboard-1024.png](assets/ui-03-button-layout-audit-2026-12-16/after-dashboard-1024.png) |
| Quản trị Người dùng / Vai trò / AI (1440 px) | [users](assets/ui-03-button-layout-audit-2026-12-16/before-admin-users-1440.png) · [roles](assets/ui-03-button-layout-audit-2026-12-16/before-admin-roles-1440.png) · [ai](assets/ui-03-button-layout-audit-2026-12-16/before-admin-ai-1440.png) | [users](assets/ui-03-button-layout-audit-2026-12-16/after-admin-users-1440.png) · [roles](assets/ui-03-button-layout-audit-2026-12-16/after-admin-roles-1440.png) · [ai](assets/ui-03-button-layout-audit-2026-12-16/after-admin-ai-1440.png) |

### 5.3. Kết quả kiểm thử sau sửa
- `npm run typecheck` (`next typegen && tsc --noEmit`): **Đạt** (0 lỗi).
- `npm run lint` (`eslint . --max-warnings=0`): **Đạt** (0 lỗi, 0 cảnh báo).
- `npm run test` (Vitest): **464/464 đạt** (47/47 file, gồm 4 test mới `tests/button-ui03.test.tsx`; 0 test cũ phải sửa).
- `npm run build` (`next build`): **Đạt** (`○ /` tĩnh, đủ toàn bộ route).
- `scripts/e2e-env.ps1 -TestFile e2e/ui03-audit.spec.ts` (`UI03_AUDIT_PHASE=after`): **Đạt — 0/278 lỗi**.
- `scripts/e2e-env.ps1` (toàn bộ E2E): **50/50 đạt** (8 bỏ qua: 7 `ui02-evidence` + 1 `ui03-audit` chủ đích), gồm `keyboard-mobile` 4/4, `layout-sanity` 9/9, `tenants-smoke` 6/6, `vertical-slice` 1/1.
- **Ảnh hưởng tới `/` (Landing) và `/dang-nhap`:** Không đổi màu/nút vì gradient/shimmer/glow mới được scope trong `.app-shell`; các test `landing*.test.tsx` và `login.test.tsx` đều đạt 100%.

### 5.4. Danh sách ảnh báo cáo (`POSE_CRM_REPORT`, Hình 5.3–5.37) khuyến nghị chụp lại nếu muốn đồng bộ giao diện nút mới
- **Ưu tiên cao (thay đổi rõ nhất về bố cục/nút):**
  - `03_Core_CRM/customer_detail.png` và `lead_detail.png` (thanh thao tác nhanh mới gọn 1 hàng thay vì 4 dải giãn 100%).
  - `05_AI/copilot_customer_summary.png`, `copilot_handover.png`, `copilot_reply_draft.png`, `customer_signals.png` (nút AI Copilot tím-xanh `SparklesIcon` + `AiBadge` đồng bộ).
  - `04_Conversation/conversation_detail.png`, `inbox.png` (nút AI `Soạn bản nháp` + nút `Gửi trả lời` có `PaperAirplaneIcon`).
- **Ưu tiên trung bình (CTA chính bo pill & nút sidebar `on-dark`):**
  - `01_Authentication/user_management.png`, `03_Core_CRM/lead_management.png`, `customer_management.png`, `opportunity.png`, `opportunity_detail.png`, `interaction.png`, `task.png`, `offering.png`.
- **Không cần chụp lại:** `01_Authentication/login.png`, `landing_page_online.png`, `06_System/telegram_bot_live.jpg`, `02_Dashboard/value_at_risk.png` (không thay đổi nhận diện nút chính).

### 5.5. Giới hạn kiểm thử
- Không có Chrome DevTools MCP trong phiên → đã dùng Playwright Chromium 1.64.1 qua `scripts/e2e-env.ps1`.
- Repo chưa cài `axe-core` và không tự cài thêm package theo quy tắc dự án; chưa kiểm trình đọc màn hình (NVDA/VoiceOver) thủ công → không tuyên bố đạt toàn bộ chuẩn WCAG 2.2 AA chỉ dựa trên kiểm tự động.
- Backend không thay đổi (0 dòng code Java/migration sửa) nên không chạy lại bộ Maven H2/PostgreSQL trong lượt này.

