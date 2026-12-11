# W16-D05 - SQL doc lap E04

## Trang thai

- D05 artifact: `PREPARED`.
- D05 SQL runtime: `PASS` tren sau tenant theo `docs/testing/w16-d05-runtime-summary.txt`; API reconciliation van `PENDING D07`.
- Pham vi: E04 `E04_FIRST_MESSAGE_RESPONSE_TIME` tren W13 canonical conversations/messages, schema V1-V14.
- Khong co PostgreSQL execution, API call, data change, seed, migration, Backend, Frontend hay Git integration.

## Nguon va schema da xac minh

- W13 canonical: `database/data/seed/w13_ai05/manifest.json` ghi 6 channel accounts, 300 conversations va 1,927 messages; khong tao dataset moi.
- V13 schema: `backend/src/main/resources/db/migration/V13__conversations.sql` tao `channel_accounts`, `conversations`, `conversation_messages`, tenant-safe composite FK va index theo conversation/time.
- Contract D02: `docs/implementation/w16-02-value-leakage-kpi-dictionary.md`, E04 matrix.
- Tài pin `78e4fe48e7a3f84e56cf608ab318796025051adc`: `ValueLeakageRepository.firstResponseByChannel` dung INBOUND dau tien tren full history, OUTBOUND `SENT` do user gui, `PERCENTILE_CONT(0.5)` va group `channel_type`; `ValueLeakageService` ap dung owner filter tren `conversations.assigned_user_id` va availability E04.
- Tai lieu/SQL E04 historical duoc task note neu ten khong co tai checkout hien tai; khong thay the schema hoac contract da doc.

## Artifact

| File | Muc dich |
|---|---|
| `database/scripts/w16_d05_e04_independent_readonly.sql` | SQL parameterized, aggregate E04 va detail rows khong chua noi dung tin nhan. Reuse fail-fast target guard D04. |

## Cong thuc doc lap

1. Chon `conversations` cua tenant, join `channel_accounts` bang ca `organization_id` va ID; `owner_user_id` neu co loc `assigned_user_id` hien tai.
2. Tinh `min(occurred_at)` cua INBOUND tren toan bo history tung conversation.
3. Chi chon conversation co first inbound trong `[period_start, period_end)` va `<= as_of`.
4. Tinh OUTBOUND dau tien co `sent_by_user_id IS NOT NULL`, `delivery_status='SENT'`, thoi diem tu first inbound den `as_of` inclusive.
5. Group theo `channelType`; median la `percentile_cont(0.5)` cua wall-clock seconds. Khong dung Interaction, mean, historical assignment hoac content tin nhan.

## Output va semantics

- Khong co conversation eligible: mot metric `dimensions={}`, `value=null`, `numerator=0`, `denominator=0`, `availability=NO_DATA_IN_PERIOD`, `reason=NO_DATA_IN_PERIOD`.
- Co conversation theo channel nhung khong co reply hop le: `value=null`, `numerator=0`, denominator > 0, `NOT_AVAILABLE_ZERO_DENOMINATOR`.
- Median bang 0 hop le: `ZERO`; median duong: `AVAILABLE`.
- SQL organization-wide; D07 moi kiem Manager/Sales/Care, team visibility, permission va API actor scope.

## Lenh Nhi chay thu cong

Khong chay neu `54329` chua duoc Nhi phe duyet cho W16. Script fail-fast khi target khong dung D04 guard; khong start server, restore, migrate hay ghi DB.

```powershell
Set-Location 'E:\POSE\Lab\POSE-W15-PUBLISH'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
$psql = (Get-Command psql.exe -ErrorAction Stop).Source

& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test -c "SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, current_setting('data_directory'), current_setting('server_encoding'), current_setting('client_encoding'), current_setting('transaction_read_only'); SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test `
  -v organization_id='0b47be39-3b3c-5195-a4e2-8a29ffbadcf0' `
  -v as_of='2026-11-16T17:00:00Z' `
  -v period_start='2026-11-09T17:00:00Z' `
  -v period_end='2026-11-16T17:00:00Z' `
  -v owner_user_id='' `
  -f 'database/scripts/w16_d05_e04_independent_readonly.sql'
```

Lap lai theo UUID W12: EDU `0b47be39-3b3c-5195-a4e2-8a29ffbadcf0`, REA `47dcbd1f-c1c3-5130-8596-58d76fd2676e`, TECH `001ba809-bda6-52d8-8645-5e4ba33533b4`, RET `83236f5d-2b8b-52bb-af64-ccde174487ab`, LOG `a477cbf4-afb4-5960-b165-41537f66ac13`, CLI `68809a13-d597-5c34-a5d8-0d18d9c6cc7a`.

## Boundary cases cho D07

- First inbound truoc `period_start` khong duoc thay bang inbound sau trong ky.
- First inbound dung `period_start` duoc tinh; dung `period_end` khong tinh; sau `as_of` khong tinh.
- Outbound truoc inbound, sau `as_of`, khong `SENT`, hoac `sent_by_user_id IS NULL` khong phai reply hop le.
- Median chan/le, zero delay, no-reply va empty period giu semantics rieng; khong lam tron truoc API reconciliation.

## Runtime evidence D05

Nguon: `docs/testing/w16-d05-runtime-summary.txt`. Cua so test la `[2026-11-10 00:00:00+07, 2026-11-17 00:00:00+07)` va `as_of=2026-11-17 00:00:00+07`; `owner_user_id` rong. Moi tenant co `TARGET_SAFETY_GUARD=PASS`, parameter status `READY`, 50 detail rows, `ROLLBACK` va `EXIT_CODE=0`.

| Organization | channelType | Median seconds | Numerator | Denominator | Availability |
|---|---|---:|---:|---:|---|
| EDU | ZALO_SIM | 480 | 50 | 50 | AVAILABLE |
| REA | ZALO_SIM | 420 | 50 | 50 | AVAILABLE |
| TECH | ZALO_SIM | 180 | 50 | 50 | AVAILABLE |
| RET | ZALO_SIM | 180 | 50 | 50 | AVAILABLE |
| LOG | ZALO_SIM | 180 | 50 | 50 | AVAILABLE |
| CLI | ZALO_SIM | 180 | 50 | 50 | AVAILABLE |

Tong runtime: 300 replied / 300 eligible conversations; chi tra ve bucket `ZALO_SIM` trong cua so nay. Day la SQL evidence, khong phai API reconciliation.

## Gioi han va next gate

- API reconciliation: `PENDING D07`; D05 runtime PASS khong xac nhan API match hoac actor-specific scope.
- Target guard yeu cau dung cluster D04, Flyway V1-V14, UTF-8, read-only va data directory da duyet.
- Stop before D06.
