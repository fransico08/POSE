# W16-D04 - SQL doc lap E01-E03

## Trang thai

- D04 artifact: `PREPARED`.
- D04 SQL runtime: `PASS` tren sau tenant theo `docs/testing/w16-d04-runtime-summary.txt`; API reconciliation van `PENDING D07`.
- Pham vi: SQL doi soat doc lap cho E01, E02, E03 tren W12 canonical va schema V1-V14.
- Khong co PostgreSQL execution, API call, data change, seed, migration, Backend, Frontend hay Git integration trong D04.
- SQL co pham vi organization-wide. RBAC/Interaction visibility phu thuoc actor cua API phai duoc Nhi/Tai cap scope relation da duyet khi D07.

## Artifact

| File | Muc dich |
|---|---|
| `database/scripts/w16_d04_e01_e03_independent_readonly.sql` | Nhap tham so bang `psql -v`; safety guard; E01/E02/E03 aggregate va detail rows cho edge-case review. |

Script su dung `BEGIN READ ONLY`, `ROLLBACK`, `current_setting('transaction_read_only')` va chi tra ve status guard. Script khong dung `CASE ELSE 1/0`, khong goi API va khong chua DDL/DML.

## Schema va formula da xac minh

Nguon read-only Tài pin `78e4fe48e7a3f84e56cf608ab318796025051adc`:

| KPI | Bang/cot thuc te | Cong thuc doc lap |
|---|---|---|
| E01 | `leads(id, organization_id, owner_user_id, status, archived_at, created_at)`; `interactions(organization_id, lead_id, occurred_at)` | Lead `NEW`/`QUALIFIED`, chua archive, `created_at <= asOf - slaHours`; khong co Interaction cung tenant/lead toi `asOf`. |
| E02 | `opportunities(id, organization_id, owner_user_id, customer_id, lead_id, stage, expected_value, currency_code)`; `customers/ leads.archived_at`; `interactions(opportunity_id, customer_id, lead_id, occurred_at)` | Opportunity `NEW`/`QUALIFIED`/`PROPOSAL`; Customer/Lead linked khong archive; khong co Interaction lien quan trong `(asOf-idleDays, asOf]`; group currency va `coalesce(sum(expected_value), 0)`. |
| E03 | `handover_requests(id, organization_id, customer_id, handover_type, target_user_id, status, reviewed_at)`; `customers.archived_at`; `interactions(customer_id, recorded_by_user_id, occurred_at)` | Handover `SALES` + `APPROVED`, Customer chua archive, latest theo `(reviewed_at DESC, id DESC)` trong `[start,end)`; khong co Interaction cua dung `target_user_id` trong `[reviewed_at, asOf]`. |

Quyết định/contract: DEC-21 D1-D5, DEC-17 D1-D3, `ValueLeakageRepository.java`, va `dashboard-kpi-api-v1.md` tai commit Tài pin.

### Discrepancy da sua trong artefact D04

Dictionary D02 co ten cot viet tat `handover_type`/`target_user_id` dung trong phan matrix; D03 co mot so nhan profiling cu dung `type`/`reviewer_user_id`. Schema V1 thuc te va repository Tài dung `handover_type`, `target_user_id`, `reviewed_by_user_id`. D04 dung ten cot schema thuc te, khong sua canonical data va khong doi contract KPI.

## Tham so bat buoc

| Parameter | Y nghia |
|---|---|
| `organization_id` | UUID mot trong sau tenant W12. SQL phai chay lap lai tung tenant; API khong nhan parameter nay tu client. |
| `as_of` | `TIMESTAMPTZ` snapshot chung. |
| `period_start`, `period_end` | Ky E03 `[start,end)`; `start < end`. |
| `lead_response_sla_hours` | E01, range backend 1..876000; default DEC-21 la 24. |
| `opportunity_idle_days` | E02, range backend 1..36500; default DEC-21 la 14. |
| `owner_user_id` | UUID tuy chon; string rong nghia la khong loc owner. Script chi kiem tenant, API con kiem actor scope va tra 403 neu owner ngoai scope. |

Nguong, actor scope va Interaction visibility phai giong API khi D07. SQL organization-wide khong tu gia lap Manager/Sales visibility; Day la limitation co chu dinh de tranh doi RBAC backend.

## Lenh Nhi chay thu cong

Khong chay lenh nay neu `54329` chua duoc Nhi phe duyet cho W16. Xac minh target truoc, bao gom `data_directory`, UTF-8, Flyway V14 va khong co Flyway failure. Khong start server, migrate hay restore database.

```powershell
Set-Location 'E:\POSE\Lab\POSE-W15-PUBLISH'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
$psql = (Get-Command psql.exe -ErrorAction Stop).Source

& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test -c "SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, current_setting('data_directory'), current_setting('server_encoding'), current_setting('client_encoding'), current_setting('transaction_read_only'); SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```

Chay cho mot tenant voi default DEC-21. `owner_user_id` rong giu ket qua organization-wide.

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
  -v organization_id='0b47be39-3b3c-5195-a4e2-8a29ffbadcf0' `
  -v as_of='2026-09-30T17:00:00Z' `
  -v period_start='2026-08-31T17:00:00Z' `
  -v period_end='2026-09-30T17:00:00Z' `
  -v lead_response_sla_hours='24' `
  -v opportunity_idle_days='14' `
  -v owner_user_id='' `
  -f 'database/scripts/w16_d04_e01_e03_independent_readonly.sql'
```

Lap lai dung lenh tren cho sau UUID W12, chi thay `organization_id`:

```text
EDU  0b47be39-3b3c-5195-a4e2-8a29ffbadcf0
REA  47dcbd1f-c1c3-5130-8596-58d76fd2676e
TECH 001ba809-bda6-52d8-8645-5e4ba33533b4
RET  83236f5d-2b8b-52bb-af64-ccde174487ab
LOG  a477cbf4-afb4-5960-b165-41537f66ac13
CLI  68809a13-d597-5c34-a5d8-0d18d9c6cc7a
```

## Expected results va edge cases

- Guard: chi tiep tuc khi server `127.0.0.1`, port `54329`, database `pose_w12_w13_integration_test`, read-only `on`, Flyway V14 present va khong co Flyway failure. `data_directory` la manual approval gate cua Nhi.
- E01: boundary `created_at = asOf - SLA` duoc tinh; Interaction `occurred_at = asOf` loai Lead; future Interaction khong loai; archive, `CONVERTED`, `DISQUALIFIED` khong duoc tinh.
- E02: Interaction dung lower boundary `asOf - idleDays` khong loai; Interaction dung `asOf` loai; linked Customer/Lead archive loai Opportunity; `expected_value IS NULL` tang numerator nhung dong gop 0; khong quy doi currency. Moi currency co value bang 0 tra `ZERO`, value duong tra `AVAILABLE_SNAPSHOT`; empty result tra mot row `dimensions={}`, `value=0`, `numerator=0`, `availability=ZERO` de khop Dashboard API.
- E03: tie latest giai bang `reviewed_at DESC, id DESC`; Interaction truoc review, cua user khac, hoac SYSTEM (`recorded_by_user_id IS NULL`) khong tinh target contact; contact dung review time va dung `asOf` deu loai. Ky rong tra `value=null`, `denominator=0`, availability `NO_DATA_IN_PERIOD`, `reason=null` theo Tai pin.
- Historical regression reference duy nhat khi baseline/runtime tuong thich: `asOf=2026-09-30T17:00:00Z`, period `[2026-08-31T17:00:00Z, 2026-09-30T17:00:00Z)`, thresholds 24/14. Khong hard-code output va khong coi ket qua lich su la bang chung runtime D04.

## Runtime evidence D04

Nguon: `docs/testing/w16-d04-runtime-summary.txt`. Moi tenant co `TARGET_SAFETY_GUARD=PASS` va `ROLLBACK`; file summary khong ghi exit code, vi vay chi claim cac marker da co.

| Organization | E01 value | E02 VND value / numerator | E03 value / denominator | Availability E03 |
|---|---:|---:|---:|---|
| EDU | 1,723 | 10,032,565,000.00 / 455 | 3 / 4 | AVAILABLE_SNAPSHOT |
| REA | 1,863 | 54,631,334,000.00 / 755 | 5 / 5 | AVAILABLE_SNAPSHOT |
| TECH | 1,831 | 19,964,405,000.00 / 785 | null / 0 | NO_DATA_IN_PERIOD |
| RET | 2,760 | 19,703,247,750.00 / 830 | 12 / 13 | AVAILABLE_SNAPSHOT |
| LOG | 2,169 | 18,379,572,750.00 / 691 | null / 0 | NO_DATA_IN_PERIOD |
| CLI | 1,922 | 19,483,242,500.00 / 755 | 5 / 6 | AVAILABLE_SNAPSHOT |

Runtime parameters inferred directly from output only: `period_or_as_of=2026-10-01 00:00:00+07`. Khong suy dien period E03, threshold E01/E02, actor/API scope hoac exit code tu summary.

## Limitations va blockers

1. D07 phai doi chieu API tren cung actor/snapshot va ghi rieng cac chenh lech voi historical regression: E01 historical = 1 moi tenant; E02 historical numerator = 7 moi tenant, VND CLI 2,973,500, EDU 59,185,000, LOG 734,750, REA 38,540,000,000, RET 321,050, TECH 24,575,000; E03 historical EDU = 1/1, nam tenant con lai khong co ky. D04 runtime hien tai khac reference nay; day chi la baseline tham chieu cu, khong la expected output va khong duoc dung de ep SQL.
2. D03 profiling runtime van `NOT RUN`; W16-Q05 chua duoc dong bang evidence profiling rieng.
3. SQL doc lap nay organization-wide. D07 can actor-specific scope relation/fixture da duyet de doi soat Manager, Sales, Data Staff, Care-only, `dashboard.read`, owner 403 va Interaction visibility.
4. E03 contract khong tu dong ep `period_end <= as_of`; truong hop period sau `asOf` phai duoc ghi nhan khi D07, khong tu them filter.
5. E03 empty-period reason da can chinh theo Tai pin. Retest TECH va LOG chi cho E03 la `PENDING`; khong suy dien 30/30 truoc evidence moi.
6. API reconciliation aggregate con cac limitation E05 non-empty, RBAC va exact JAR provenance nhu D07/D08.


## Targeted E03 retest - TECH and LOG only

Chay sau khi Nhi xac minh API runtime va 54329 van dung snapshot da duyet. Khong
chay E01/E02, khong tao data va khong ghi DB. Kiem tra output E03 cua SQL va API
phai cung `value=NULL`, `denominator=0`, `availability=NO_DATA_IN_PERIOD`,
`reason=NULL`.

```powershell
Set-Location 'E:\POSE\Lab\POSE-W15-PUBLISH'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$psql = (Get-Command psql.exe -ErrorAction Stop).Source
$repo = 'E:\POSE\Lab\POSE-W15-PUBLISH'
$apiBaseUrl = Read-Host 'Approved API base URL'
$securePassword = Read-Host 'Approved DATA_STAFF demo password' -AsSecureString
$targets = @(
  @{ Code='TECH'; Id='001ba809-bda6-52d8-8645-5e4ba33533b4' },
  @{ Code='LOG'; Id='a477cbf4-afb4-5960-b165-41537f66ac13' }
)

foreach ($tenant in $targets) {
  & $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
    -v organization_id=$tenant.Id `
    -v as_of='2026-09-30T17:00:00Z' `
    -v period_start='2026-08-31T17:00:00Z' `
    -v period_end='2026-09-30T17:00:00Z' `
    -v lead_response_sla_hours='24' `
    -v opportunity_idle_days='14' `
    -v owner_user_id='' `
    -f "$repo/database/scripts/w16_d04_e01_e03_independent_readonly.sql" |
    Tee-Object "$repo/docs/testing/w16-d07-e03-retest-sql-$($tenant.Code).log"

  $email = Read-Host "Approved DATA_STAFF email for $($tenant.Code)"
  $plainPassword = [System.Net.NetworkCredential]::new('', $securePassword).Password
  $loginBody = @{ organizationCode = $tenant.Code; email = $email; password = $plainPassword } | ConvertTo-Json -Compress
  $login = Invoke-RestMethod -Method Post -Uri "$apiBaseUrl/api/v1/auth/login" -ContentType 'application/json' -Body $loginBody
  $headers = @{ Authorization = "Bearer $($login.accessToken)" }
  $uri = "$apiBaseUrl/api/v1/dashboard/kpis?asOf=2026-09-30T17:00:00Z&start=2026-08-31T17:00:00Z&end=2026-09-30T17:00:00Z&timezone=Asia%2FHo_Chi_Minh&metricIds=E03_UNCONTACTED_AFTER_HANDOVER"
  Invoke-RestMethod -Method Get -Uri $uri -Headers $headers |
    ConvertTo-Json -Depth 20 | Set-Content -Encoding utf8 "$repo/docs/testing/w16-d07-e03-retest-api-$($tenant.Code).json"
  Remove-Variable plainPassword, loginBody, login, headers -ErrorAction SilentlyContinue
}
Remove-Variable securePassword -ErrorAction SilentlyContinue
```
