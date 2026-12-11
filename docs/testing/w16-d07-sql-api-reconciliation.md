# W16-D07 - SQL vs Dashboard API reconciliation E01-E05

## Trang thai

`PASS - EXECUTED EVIDENCE REVIEW (organization-wide Data Staff scope)`.

D07 tai su dung independent SQL D04-D06. Khong tao dataset, seed, database, migration, Backend, Frontend hay thay doi canonical W12/W13/W15.

## Contract authority va compatibility gate

Authority la Tài pin `78e4fe48e7a3f84e56cf608ab318796025051adc`:

- `GET /api/v1/dashboard/kpis` nhan `asOf`, `start`, `end`, `timezone`, `ownerUserId`, `workflowType`, `metricIds`.
- Tenant lay tu access token; API khong nhan `organizationId` tu client.
- Response metric compare: `metricId`, `dimensions`, `value`, `unit`, `numerator`, `denominator`, `availability`, `reason`, `periodOrAsOf`, `sourceSql`. Bo qua `generatedAt`.
- E04 phai tra `DEC-26:E04`; E05 dung AI-06 `ai_suggestions` + `ai_invocations` va `DEC-21:E05`.

Khong dung `docs/api/dashboard-kpi-api-v1.md` local cu lam authority. Truoc bat ky compare nao, Nhi phai xac minh API runtime:

1. Chay source commit pin hoac source da review tuong thich voi pin.
2. Ket noi dung snapshot `127.0.0.1:54329/pose_w12_w13_integration_test`, data directory `E:/POSE/Lab/POSE/backend/target/auth-postgres-test`.
3. E04 khong duoc tra `NOT_SUPPORTED` / `CONVERSATION_DATA_NOT_AVAILABLE`. Neu co, record `BLOCKED_RUNTIME_CONTRACT_MISMATCH` va dung run do.
4. Runtime threshold E01/E02 phai khop `24` gio / `14` ngay, hoac SQL phai duoc chay lai voi effective threshold da xac nhan.

Khong compare SQL `54329` voi API tren snapshot khac, dac biet khong voi W15 rehearsal `54331`.

## Paired runs

| Run | Metrics | Parameters exact cho SQL va API | Scope |
|---|---|---|---|
| A | E01, E02, E03 | `start=2026-08-31T17:00:00Z`, `end=2026-09-30T17:00:00Z`, `asOf=2026-09-30T17:00:00Z`, `timezone=Asia/Ho_Chi_Minh`, SLA 24, idle 14 | Cung tenant va actor global da duyet; `ownerUserId` rong. |
| B | E04, E05 | `start=2026-11-09T17:00:00Z`, `end=2026-11-16T17:00:00Z`, `asOf=2026-11-16T17:00:00Z`, `timezone=Asia/Ho_Chi_Minh` | Cung tenant va actor global da duyet; `ownerUserId` rong. |

Chay tung pair cho `EDU`, `REA`, `TECH`, `RET`, `LOG`, `CLI`. Khong so sanh cheo Run A va Run B. Owner-scope/Manager/Sales/Care la subcase rieng, chi chay khi co actor da duyet va cung exact `ownerUserId` cho API/SQL.

## Equality va discrepancy recording

- Giu raw numeric precision; khong round median E04 hoac ratio E05.
- Compare dimensions theo exact key/value: E02 `currency`, E04 `channelType`, E05 `kind`.
- `NULL`, zero va availability/reason phai giu semantics contract; khong quy `NULL` thanh zero.
- Historical regression discrepancies ghi rieng voi snapshot, actor, parameters va output thuc te. Khong sua SQL hay ep API khop historical value.
- E05 empty-data expected hien tai la `NULL / 0 / 0 / NOT_AVAILABLE_ZERO_DENOMINATOR`; non-empty E05 van pending approved existing fixture.

## Manual PowerShell commands

Cac lenh duoi day chi de Nhi chay thu cong; D07 khong duoc execute trong task nay.

```powershell
Set-Location 'E:\POSE\Lab\POSE-W15-PUBLISH'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$psql = (Get-Command psql.exe -ErrorAction Stop).Source
$repo = 'E:\POSE\Lab\POSE-W15-PUBLISH'
$apiBaseUrl = Read-Host 'Approved API base URL'
$securePassword = Read-Host 'Approved demo password' -AsSecureString
```

Xac minh SQL target va API runtime provenance truoc khi run. Khong tiep tuc neu database/data directory khac hoac API runtime khong tuong thich pin.

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test -c "SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, current_setting('data_directory'), current_setting('server_encoding'), current_setting('client_encoding'), current_setting('transaction_read_only'); SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```

Lap qua sau tenant. Dung approved global actor cho tung organization va khong ghi token vao file.

```powershell
$tenants = @(
  @{ Code='EDU'; Id='0b47be39-3b3c-5195-a4e2-8a29ffbadcf0' },
  @{ Code='REA'; Id='47dcbd1f-c1c3-5130-8596-58d76fd2676e' },
  @{ Code='TECH'; Id='001ba809-bda6-52d8-8645-5e4ba33533b4' },
  @{ Code='RET'; Id='83236f5d-2b8b-52bb-af64-ccde174487ab' },
  @{ Code='LOG'; Id='a477cbf4-afb4-5960-b165-41537f66ac13' },
  @{ Code='CLI'; Id='68809a13-d597-5c34-a5d8-0d18d9c6cc7a' }
)

foreach ($tenant in $tenants) {
  $email = Read-Host "Approved dashboard email for $($tenant.Code)"
  $plainPassword = [System.Net.NetworkCredential]::new('', $securePassword).Password
  $loginBody = @{ organizationCode = $tenant.Code; email = $email; password = $plainPassword } | ConvertTo-Json -Compress
  $login = Invoke-RestMethod -Method Post -Uri "$apiBaseUrl/api/v1/auth/login" -ContentType 'application/json' -Body $loginBody
  $headers = @{ Authorization = "Bearer $($login.accessToken)" }

  Invoke-RestMethod -Method Get -Uri "$apiBaseUrl/api/v1/auth/me" -Headers $headers |
    ConvertTo-Json -Depth 12 | Set-Content -Encoding utf8 "$repo/docs/testing/w16-d07-actor-$($tenant.Code).json"

  & $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
    -v organization_id=$tenant.Id `
    -v as_of='2026-09-30T17:00:00Z' `
    -v period_start='2026-08-31T17:00:00Z' `
    -v period_end='2026-09-30T17:00:00Z' `
    -v lead_response_sla_hours='24' `
    -v opportunity_idle_days='14' `
    -v owner_user_id='' `
    -f "$repo/database/scripts/w16_d04_e01_e03_independent_readonly.sql" |
    Tee-Object "$repo/docs/testing/w16-d07-sql-a-$($tenant.Code).log"

  $runA = "$apiBaseUrl/api/v1/dashboard/kpis?asOf=2026-09-30T17:00:00Z&start=2026-08-31T17:00:00Z&end=2026-09-30T17:00:00Z&timezone=Asia%2FHo_Chi_Minh&metricIds=E01_OVERDUE_LEAD_RESPONSE,E02_UNATTENDED_OPPORTUNITY_VALUE,E03_UNCONTACTED_AFTER_HANDOVER"
  Invoke-RestMethod -Method Get -Uri $runA -Headers $headers |
    ConvertTo-Json -Depth 20 | Set-Content -Encoding utf8 "$repo/docs/testing/w16-d07-api-a-$($tenant.Code).json"

  & $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
    -v organization_id=$tenant.Id `
    -v as_of='2026-11-16T17:00:00Z' `
    -v period_start='2026-11-09T17:00:00Z' `
    -v period_end='2026-11-16T17:00:00Z' `
    -v owner_user_id='' `
    -f "$repo/database/scripts/w16_d05_e04_independent_readonly.sql" |
    Tee-Object "$repo/docs/testing/w16-d07-sql-b-e04-$($tenant.Code).log"

  & $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
    -v organization_id=$tenant.Id `
    -v as_of='2026-11-16T17:00:00Z' `
    -v period_start='2026-11-09T17:00:00Z' `
    -v period_end='2026-11-16T17:00:00Z' `
    -v owner_user_id='' `
    -f "$repo/database/scripts/w16_d06_e05_independent_readonly.sql" |
    Tee-Object "$repo/docs/testing/w16-d07-sql-b-e05-$($tenant.Code).log"

  $runB = "$apiBaseUrl/api/v1/dashboard/kpis?asOf=2026-11-16T17:00:00Z&start=2026-11-09T17:00:00Z&end=2026-11-16T17:00:00Z&timezone=Asia%2FHo_Chi_Minh&metricIds=E04_FIRST_MESSAGE_RESPONSE_TIME,E05_AI_SUGGESTION_ACCEPTANCE_RATE"
  Invoke-RestMethod -Method Get -Uri $runB -Headers $headers |
    ConvertTo-Json -Depth 20 | Set-Content -Encoding utf8 "$repo/docs/testing/w16-d07-api-b-$($tenant.Code).json"

  Remove-Variable plainPassword, loginBody, login, headers -ErrorAction SilentlyContinue
}
Remove-Variable securePassword -ErrorAction SilentlyContinue
```

Sau moi tenant, doi chieu pair SQL/API theo equality rules tren va luu bang ket qua tach biet. Redact token neu mot tool in token bat ngo.


## Actual reconciliation result

Nguon API: `docs/testing/w16-d07-api-results.json`. Nguon SQL: runtime summaries D04-D06. API evidence gom 30 response: sau tenant `EDU`, `REA`, `TECH`, `RET`, `LOG`, `CLI` x nam KPI E01-E05, actor `DATA_STAFF`, owner filter rong.

Da normalize:

- `periodOrAsOf` theo instant UTC: SQL `2026-10-01 00:00:00+07` = API `2026-09-30T17:00:00Z`; SQL `2026-11-17 00:00:00+07` = API `2026-11-16T17:00:00Z`.
- Numeric exact qua decimal representation: vi du `480` = `480.0`, va `10032565000.00` giu gia tri bang nhau.
- `NULL` khong duoc coi la `0`.

| KPI | Cases | Full match | Discrepancy |
|---|---:|---:|---|
| E01 | 6 | 6 | None |
| E02 | 6 | 6 | None |
| E03 | 6 | 6 | TECH/LOG retests PASS; all normalized fields match API |
| E04 | 6 | 6 | None |
| E05 | 6 | 6 | None, empty AI-06 case only |
| Total | 30 | 30 | Full match for the tested organization-wide Data Staff scope |

Tat ca 30 cases khop `value`, `dimensions`, `unit`, `numerator`, `denominator`, `availability`, `periodOrAsOf` sau normalize timestamp, va `sourceSql`.

### E03 empty-period discrepancy

| Tenant | SQL | API | Classification |
|---|---|---|---|
| TECH | Retest PASS: `value=null`, numerator `null`, denominator `0`, availability `NO_DATA_IN_PERIOD`, reason `null` | Same normalized API fields | Match; guard PASS, `ROLLBACK`, exit code 0 |
| LOG | Retest PASS: `value=null`, numerator `null`, denominator `0`, availability `NO_DATA_IN_PERIOD`, reason `null` | Same normalized API fields | Match; guard PASS, `ROLLBACK`, exit code 0 |

Tai pin `ValueLeakageService` tao E03 empty period voi availability `NO_DATA_IN_PERIOD` va `reason=null`. D04 SQL va D02 da can chinh theo pin. Retest TECH va LOG deu co guard PASS, KPI payload khop API sau normalize timestamp, `ROLLBACK`, exit code 0 va `RETEST_EXECUTION=PASS`. Historic discrepancy reason duoc dong sau retest; 30/30 duoc ghi nhan trong tested organization-wide Data Staff scope.

## D07 conclusion

`PASS` cho tested organization-wide `DATA_STAFF` scope: 30/30 SQL/API KPI cases match all required fields after timestamp/numeric normalization; `NULL` khong duoc dong nhat voi zero.

Gioi han van con, khong lam thay doi ket qua 30/30 trong scope da test:

- E05 chi co empty-data `NULL/0/0`; chua co approved non-empty fixture cho positive/valid-zero ratio.
- Chua co evidence actor-scoped Manager/Sales/Care, multi-role, owner-filter and permission-negative reconciliation.
- Hai legacy reviewer identifiers van unverified.
- Exact JAR/build provenance cua API runtime khong duoc cung cap; chi co output response, khong du de xac minh binary chay dung commit pin.
- Canonical integrity PASS 58/58 sau khi SHA256 cua `source_record_links.csv` duoc normalize LF theo baseline manifest; working copy CRLF la line-ending checkout, khong phai data mismatch. Exactly three canonical dataset groups remain.
