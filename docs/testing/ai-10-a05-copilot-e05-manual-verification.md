# AI-10 A05 - Copilot faithfulness va E05

## Trang thai

`PARTIAL - official sample assessment and prior empty E05 check are documented; non-empty demo acceptance is N/A.`

Phạm vi dùng báo cáo AI-10 của Tài ngày 01/12/2026, evidence W16 D06 hiện có và phép đo AI-10 extraction đã xác minh ở A03. Không gọi model, không đọc/ghi database trong bước chuẩn bị này.

## Bằng chứng sẵn có

- Tài report: `docs/testing/ai-10-copilot-claude-2026-12-01.md`, commit `6fec3d90bb06822a250d149592f753aa192bb873`. Report ghi 8 mẫu Customer 360, 8 handover brief, 8 reply draft; 15 kết quả thành công, 7 bị bộ lọc loại và 2 hội thoại đóng không áp dụng. Đây là inherited Claude Code assessment, không phải đánh giá human độc lập.
- Report ghi 0 ý không có nguồn trong 98 ý của 12 summary/brief thành công, 0/76 ngày và số tiền sai, cùng 3 draft không có claim sai. Đây là số liệu sample-based đã báo cáo, không được tái chấm trong A05 này. Mẫu ở một tenant EDU, dữ liệu tổng hợp và lấy theo thứ tự đầu danh sách.
- Raw Copilot outputs/source snapshots được ghi là lưu ngoài repo; A05 này chỉ tái sử dụng kết quả tổng hợp trong report, không yêu cầu thêm artifact và không tuyên bố độc lập tái lập từng claim.
- E05 contract là AI-06 `ai_suggestions` + `ai_invocations`: `(ACCEPTED + EDITED) / (ACCEPTED + EDITED + REJECTED)`, theo `reviewed_at` trong `[start,end)`, tenant-safe join qua `(organization_id, invocation_id)`. AI-07 `customer_signals` không thuộc mẫu số.
- W16 D06 evidence `docs/testing/w16-d06-runtime-summary.txt` ghi cả sáu tenant trong cửa sổ 10/11/2026–17/11/2026 có 0 reviewed suggestions, numerator 0, denominator 0, `NULL`, `NOT_AVAILABLE_ZERO_DENOMINATOR`. Không có approved non-empty fixture; tỷ lệ chấp nhận không xác định, không phải 0%.
- Từ A03 AI-10 extraction run: chi phí ước tính USD 0.01537635/100 tin và p95 2,409 ms trên 197 invocation. Đây là phép đo trích tín hiệu Claude Haiku, không phải Copilot Sonnet. Báo cáo Copilot riêng ghi USD 0.2373 cho 22 lần gọi hợp lệ ở lượt đầu (xấp xỉ USD 1.08/100 lần gọi hợp lệ, không phải trên 100 tin) và p95 17.9 giây trên các lần thành công. Hai workload không gộp chung.

## Diễn giải scope

Faithfulness là kết quả sample-based kế thừa từ report Tài: 8 customer summaries, 8 handover briefs, 8 reply drafts; model `claude-sonnet-5-5`; prompt versions `c360-summary.v2.guard1`, `handover-brief.v4.guard1`, `reply-draft.v1.guard1`. Claude Code là assessor đã dùng. Không gắn thêm yêu cầu human review vào acceptance của A05; cũng không mô tả assessment này như human-verified. Giới hạn gồm một tenant, dữ liệu tổng hợp/lặp, mẫu lấy theo thứ tự đầu danh sách, một model và hai lượt stability nhưng faithfulness chỉ chấm lượt đầu.

## E05 manual read-only check

Trong VS Code mở PowerShell tại workspace này, xác định postgres process/listener trước. So sánh command line/data directory với cluster test được nhóm phê duyệt; không kết nối nếu không xác định được cluster. Các giá trị target dưới đây lấy từ D06 evidence cũ, phải được xác minh lại với instance đang chạy.

```powershell
$repo = 'E:\POSE\Lab\POSE-W15-PUBLISH'
Set-Location $repo
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
$env:PGCLIENTENCODING = 'UTF8'

$pg = Get-CimInstance Win32_Process -Filter "Name = 'postgres.exe'" |
  Select-Object ProcessId, CommandLine
$pg
$pgIds = @($pg | ForEach-Object { $_.ProcessId })
Get-NetTCPConnection -State Listen |
  Where-Object { $_.OwningProcess -in $pgIds } |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

Chỉ tiếp tục nếu xác nhận được listener loopback `127.0.0.1:54329`, database `pose_w12_w13_integration_test`, user `pose_auth_test` và data directory `E:/POSE/Lab/POSE/backend/target/auth-postgres-test`. Bước kết nối đầu tiên chỉ đọc metadata; dừng nếu bất kỳ giá trị nào lệch:

```powershell
$psql = (Get-Command psql -ErrorAction Stop).Source
$target = & $psql -X -w -h 127.0.0.1 -p 54329 -U pose_auth_test `
  -d pose_w12_w13_integration_test -v ON_ERROR_STOP=1 -At -F '|' `
  -c "BEGIN READ ONLY; SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, lower(replace(current_setting('data_directory'), chr(92), '/')), current_setting('server_encoding'), current_setting('client_encoding'); ROLLBACK;"
if ($LASTEXITCODE -ne 0) { throw 'Metadata preflight failed; do not query application tables.' }
$target
```

Sau khi preflight khớp, chạy query đã có fail-fast guard và `BEGIN READ ONLY`; không tạo fixture. Script kiểm tra đủ 14 migration, transaction read-only, UTF8, host/port/database/user/data_directory trước truy vấn E05. Cửa sổ dùng lại D06:

```powershell
$tenants = @(
  @{ Code = 'EDU'; Id = '0b47be39-3b3c-5195-a4e2-8a29ffbadcf0' },
  @{ Code = 'REA'; Id = '47dcbd1f-c1c3-5130-8596-58d76fd2676e' },
  @{ Code = 'TECH'; Id = '001ba809-bda6-52d8-8645-5e4ba33533b4' },
  @{ Code = 'RET'; Id = '83236f5d-2b8b-52bb-af64-ccde174487ab' },
  @{ Code = 'LOG'; Id = 'a477cbf4-afb4-5960-b165-41537f66ac13' },
  @{ Code = 'CLI'; Id = '68809a13-d597-5c34-a5d8-0d18d9c6cc7a' }
)
foreach ($tenant in $tenants) {
  $organizationId = [guid]::Empty
  if (-not [guid]::TryParse([string]$tenant.Id, [ref]$organizationId)) {
    throw "Invalid organization UUID for $($tenant.Code)"
  }
  $organizationId = $organizationId.ToString()
  & $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 `
    -U pose_auth_test -d pose_w12_w13_integration_test `
    -v "organization_id=$organizationId" `
    -v as_of='2026-11-16T17:00:00Z' `
    -v period_start='2026-11-09T17:00:00Z' `
    -v period_end='2026-11-16T17:00:00Z' `
    -v owner_user_id='' `
    -f "$repo/database/scripts/w16_d06_e05_independent_readonly.sql"
  if ($LASTEXITCODE -ne 0) { throw "E05 read-only check failed for $($tenant.Code)" }
}
```

Expected from the previously inspected snapshot: six `TARGET_SAFETY_GUARD=PASS`; each tenant has zero eligible detail rows and returns `value=NULL`, numerator 0, denominator 0, `NOT_AVAILABLE_ZERO_DENOMINATOR`, followed by `ROLLBACK`. The user has now reported manually observing this empty case; the result summary is recorded below. It cannot produce an acceptance rate; positive and valid-zero denominators remain untested. No raw stdout was supplied, so this note does not reconstruct console output.

## Files and limitations

### A05 manual PostgreSQL result

The user reports that the guarded read-only check was manually completed for EDU, REA, TECH, RET, LOG and CLI: safety guards 6/6 PASS; required tables 4/4; required columns 12/12; parameters READY; numerator/denominator 0 for all six; value `NULL`; availability `NOT_AVAILABLE_ZERO_DENOMINATOR`; server/client encoding UTF8; transactions read-only. This is recorded from the user's result summary. No raw stdout or execution log was provided, so none is reproduced or claimed as a repository artifact.

VS Code manual read-only check of the inherited Copilot report:

```powershell
git show 6fec3d90bb06822a250d149592f753aa192bb873:docs/testing/ai-10-copilot-claude-2026-12-01.md
```

The extraction cost per 100 messages and p95 are from the separate AI-10 Haiku run: USD 0.01537635/100 messages and 2,409 ms p95 across 197 invocations. Copilot's own report gives USD 0.2373 across 22 valid first-pass calls and 17.9 seconds p95 among successful calls; it does not provide a Copilot cost-per-100-messages measure. Do not combine the two workloads.

The existing W16 D06 result is historical evidence for the empty case; the manual result summary above is separately reported by the user. The manual commands recheck that case without creating data. E05 acceptance for the observed zero-denominator snapshot is `N/A (zero denominator)`. A non-empty demo acceptance rate is `NOT MEASURED`; do not infer it from AI-07 signals. No model/database call was made for this A05 preparation; no canonical dataset was modified.
