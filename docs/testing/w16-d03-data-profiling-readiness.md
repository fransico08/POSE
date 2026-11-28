# W16-D03 - Chuan bi profiling du lieu va readiness KPI

## Trang thai

- Pham vi: D03 only, chuan bi static va script PostgreSQL read-only.
- D03: `PREPARED - NOT RUN`.
- PostgreSQL profiling runtime: `NOT RUN`; D04/D05 runtime summaries khong thay the output profiling D03.
- W16-Q03: `OPEN - cho Tai xac nhan AI-07 extension va W15 review`.
- Khong thay doi canonical dataset, manifest, validation evidence, schema, migration, seed, database, branch, commit hay push.

## Ba nhom dataset authoritative

| Nhom | Canonical path | Static evidence tai `d33dd5dc801e2d64dc1972af0703faf5d9b72a08` |
|---|---|---|
| W12 CRM Master | `database/data/seed/multisector_v2/` | `manifest.json`: 6 organizations, 36 users, 10,000 customers, 15,000 leads, 8,347 opportunities, 45,006 interactions, 18,000 tasks, 2,000 handover requests. |
| W13 Customer Conversation | `database/data/seed/w13_ai05/` | `manifest.json` va `validation_evidence.json`: 300 conversations, 1,927 messages, 1,002 inbound round-1 annotations; 240 dev / 60 test. |
| W15 AI Annotation & Evaluation | `database/data/newitems/w15_ai05_evaluation/` | `w15_ai05_evaluation_manifest.json`: 1,002 round-1 annotations, 197 test, 197 round-2, 104 disagreement/human decisions, 197 gold; 386 raw predictions va 8 missing pairs. |

KPI SQL, tai lieu va bang chung D03 duoc luu rieng tai `database/scripts/` va `docs/testing/`; khong nam trong ba dataset canonical.

## Static findings da xac minh

1. W12/W13 runtime reference la `127.0.0.1:54329`, database `pose_w12_w13_integration_test`, Flyway V1-V14 theo `database/scripts/verify_w12_w13_integration.ps1`.
2. W13 annotation la canonical file evidence, khong phai bang PostgreSQL runtime. Script D03 kiem 300 conversations va 1,927 messages theo tenant; moc 1,002 annotations van phai doi chieu manifest/evidence.
3. W12 co dung hai `handover_requests.reviewer_user_id` cross-tenant legacy anomalies da duoc chap nhan trong manifest. Script bao dung so luong 2, khong tu coi la loi FK can sua.
4. W15 manifest ghi AI-07 signal decisions la `PENDING_NO_ELIGIBLE_REVIEWED_DECISIONS`; historical W15 rehearsal evidence co the co zero `customer_signals`, `customer_signal_extractions` va `ai_invocations`. Zero rows la finding, khong phai PASS E05.
5. E05 source hien tai la AI-06 `ai_suggestions` ket hop `ai_invocations`, theo dictionary D02 va Tai pin `78e4fe48e7a3f84e56cf608ab318796025051adc`. AI-07 la contract rieng, chi profile tach biet.

## Artefacts D03

| File | Muc dich |
|---|---|
| `database/scripts/w16_d03_profile_w12_w13_readonly.sql` | Guard `54329`, counts, UUID/NULL/duplicates, FK/tenant, enum, timestamp, distribution va source readiness E01-E04. |
| `database/scripts/w16_d03_profile_w15_ai06_readonly.sql` | Guard `54331`, profile AI-06 cho E05 va profile AI-07 hoan toan tach biet. |

Ca hai script deu bat dau bang `BEGIN READ ONLY`, dung target guard va ket thuc bang `ROLLBACK`. Khong script nao tinh KPI Dashboard, chon owner, hay thay the RBAC cua API.

## Readiness E01-E05

| KPI | Static source readiness | Runtime check D03 | Ket luan hien tai |
|---|---|---|---|
| E01 Lead stale | W12 `leads`, `interactions`, `users`, `organizations`; D02 chot status `NEW`, `QUALIFIED` va anti-interaction. | `54329`: count, null `created_at`, tenant relation lead-owner va interaction source. | `PENDING_RUNTIME_54329`. |
| E02 Opportunity idle | W12 `opportunities`, `interactions`, `customers`, `leads`, `users`; D02 chot stage va currency grouping. | `54329`: count, null currency/time, tenant FK va enum/stage distribution. | `PENDING_RUNTIME_54329`. |
| E03 Handover quality | W12 `handover_requests`, `interactions`, `customers`, `users`; D02 chot `SALES`/`APPROVED` va review window. | `54329`: count, `reviewed_at`, reviewer relation, actor type va timestamp consistency. | `PENDING_RUNTIME_54329`; giu nhan dien 2 legacy reviewer anomalies. |
| E04 First response | W13 co baseline 300/1,927, inbound annotation evidence 1,002; D02 chot inbound/outbound va median theo channel. | `54329`: conversation/message count, direction/delivery distribution, subject/tenant FK, chronology. | `PENDING_RUNTIME_54329`; 1,002 annotation chi xac minh static. |
| E05 AI suggestion acceptance | D02 chot `ai_suggestions` + `ai_invocations`, reviewed statuses `ACCEPTED`/`EDITED`/`REJECTED`; RBAC theo Dashboard API. | `54331`: schema/Flyway V15, tenant composite FK, review-state/timestamp/status distribution; AI-07 profile rieng. | `PENDING_RUNTIME_54331` va `PENDING_TAI_CONFIRMATION` cho AI-07 extension/W15 review. |

## Lenh Nhi chay thu cong

Chay tu PowerShell, dung workspace nay. Khong khoi dong server va khong ghi password vao repo.

```powershell
Set-Location 'E:\POSE\Lab\POSE-W15-PUBLISH'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$psql = (Get-Command psql.exe -ErrorAction Stop).Source
```

Buoc 1 - xac minh `54329` truoc khi chay profile W12/W13. So sanh `data_directory` voi cluster W12/W13 da duoc phe duyet; chi tiep tuc neu host, port, database, encoding va Flyway dung.

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test -c "SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, current_setting('data_directory'), current_setting('server_encoding'), current_setting('client_encoding'), version(); SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```

Buoc 2 - xac minh `54331` truoc khi chay profile W15/AI-06. So sanh `data_directory` voi rehearsal cluster W15 da duoc phe duyet; chi tiep tuc neu Flyway V15 thanh cong va khong co migration failed.

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54331 -U pose_w15_rehearsal_admin -d pose_w15_v14_v15_rehearsal -c "SELECT inet_server_addr(), inet_server_port(), current_database(), current_user, current_setting('data_directory'), current_setting('server_encoding'), current_setting('client_encoding'), version(); SELECT installed_rank, version, description, success FROM flyway_schema_history ORDER BY installed_rank;"
```

Buoc 3 - chi sau khi ca hai identity checks dung, chay script read-only.

```powershell
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54329 -U pose_auth_test -d pose_w12_w13_integration_test -f 'database/scripts/w16_d03_profile_w12_w13_readonly.sql'
& $psql -X -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54331 -U pose_w15_rehearsal_admin -d pose_w15_v14_v15_rehearsal -f 'database/scripts/w16_d03_profile_w15_ai06_readonly.sql'
```

Buoc 4 - doi chieu static W13 va W15 sau runtime. Cac lenh nay chi doc artefact canonical.

```powershell
Get-Content 'database/data/seed/w13_ai05/manifest.json' -Raw
Get-Content 'database/data/seed/w13_ai05/validation_evidence.json' -Raw
Get-Content 'database/data/newitems/w15_ai05_evaluation/w15_ai05_evaluation_manifest.json' -Raw
```

## Expected results va blockers

- `54329`: target guard, V1-V14 guard va 11 relation guard phai pass. Counts can khop 6/36/10,000/15,000/8,347/45,006/18,000/2,000/6/300/1,927. W13 per organization phai khop baseline trong script. Moc 1,002 annotations duoc xac nhan tu manifest/evidence, khong tu SQL.
- `54331`: target guard, V15 guard va 6 relation guard phai pass truoc khi doc AI-06. `ai_suggestions` phai duoc danh gia rieng theo tenant, status, reviewed timestamp va invocation composite FK. Zero reviewed rows hoac zero AI-06 rows la data availability finding, khong tu y doi cong thuc E05.
- AI-07 profile co the tra zero rows. Ket qua nay khong duoc dung de tinh E05 va khong duoc doi ten thanh AI-06 suggestion.
- Dung neu identity, data directory, database, encoding, Flyway, required relation, W12/W13 baseline count hoac tenant/FK profile co sai lech. Luu output thu cong lam validation evidence rieng, khong sua canonical datasets.
- Blockers con lai: D03 profiling runtime chua co evidence rieng; W16-Q03 mo. W15 da dong va khong la blocker de mo lai trong D03. D03 khong duoc danh dau PASS truoc khi Nhi chay va review output profiling.
