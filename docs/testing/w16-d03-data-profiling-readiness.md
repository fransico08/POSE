# W16-D03 - Profiling du lieu va readiness KPI

## Trang thai

- Pham vi: D03 only, profiling PostgreSQL read-only va tong hop evidence runtime.
- D03: `PASS` cho evidence profiling W12/W13 va W15 AI-06/AI-07 tach biet.
- W16-Q03: `RESOLVED FOR W16 CURRENT CONTRACT`: E05 la AI-06 only; AI-07 khong duoc union.
- Khong thay doi canonical dataset, manifest, validation evidence, schema, migration, seed, database, branch, commit hay push.

## Ba nhom dataset authoritative

| Nhom | Canonical path | Static evidence tai `d33dd5dc801e2d64dc1972af0703faf5d9b72a08` |
|---|---|---|
| W12 CRM Master | `database/data/seed/multisector_v2/` | `manifest.json`: 6 organizations, 36 users, 10,000 customers, 15,000 leads, 8,347 opportunities, 45,006 interactions, 18,000 tasks, 2,000 handover requests. |
| W13 Customer Conversation | `database/data/seed/w13_ai05/` | `manifest.json` va `validation_evidence.json`: 300 conversations, 1,927 messages, 1,002 inbound round-1 annotations; 240 dev / 60 test. |
| W15 AI Annotation & Evaluation | `database/data/newitems/w15_ai05_evaluation/` | `w15_ai05_evaluation_manifest.json`: 1,002 round-1 annotations, 197 test, 197 round-2, 104 disagreement/human decisions, 197 gold; 386 raw predictions va 8 missing pairs. |

KPI SQL, tai lieu va bang chung D03 duoc luu rieng tai `database/scripts/` va `docs/testing/`; khong nam trong ba dataset canonical.

## Runtime evidence da xac minh

### W12/W13 - `54329`

- Target `127.0.0.1:54329/pose_w12_w13_integration_test`, data directory `E:/POSE/Lab/POSE/backend/target/auth-postgres-test`, UTF8/read-only, Flyway V1-V14: `PASS`.
- `TARGET_GUARD`, `FLYWAY_GUARD`, `REQUIRED_RELATIONS_GUARD` va `ALL_SAFETY_GUARDS`: `PASS`.
- Counts canonical `11/11`: organizations 6, users 36, customers 10,000, leads 15,000, opportunities 8,347, interactions 45,006, tasks 18,000, handovers 2,000, channel accounts 6, conversations 300, messages 1,927.
- Sau tenant deu dung 50 conversations; tong message CLI/EDU/LOG/REA/RET/TECH lan luot 346/288/300/310/331/352. E01-E04 source readiness deu `SOURCE_CANDIDATES_PRESENT` va khong co missing required source field.
- Known legacy `handover_requests.reviewer_cross_tenant_legacy`: actual `2`, orphan reviewer `0`, `LEGACY_COUNT_MATCH_VERIFY_IDS`. IDs legacy khong xuat hien trong output duoc cung cap, nen van `UNVERIFIED`.
- Log co `ROLLBACK` va `W12_W13_PROFILE_EXECUTION_COMPLETE`, nhung khong co marker `EXIT_CODE`; khong suy dien exit code.

### W15 AI-06/AI-07 - `54331`

- Target rehearsal `127.0.0.1:54331/pose_w15_v14_v15_rehearsal`, UTF8/read-only, Flyway V1-V15 va tat ca safety guards: `PASS`.
- AI-06: `ai_invocations=199`, `ai_suggestions=0`; sau tenant deu `NO_REVIEWED_AI06_DATA`.
- AI-07 profile tach biet: `customer_signals=386`, gom `374 PROPOSED`, `8 ACCEPTED`, `4 EDITED`; `reviewed_missing_metadata=0`.
- Log co `ROLLBACK` va `W15_AI06_PROFILE_EXECUTION_COMPLETE`, nhung khong co marker `EXIT_CODE`; khong suy dien exit code.
- W15 da dong. Evidence nay chi dung cho profiling va khong mo lai W15; `customer_signals` khong duoc dung thay AI-06 E05.

## Artefacts D03

| File | Muc dich |
|---|---|
| `database/scripts/w16_d03_profile_w12_w13_readonly.sql` | Guard `54329`, counts, UUID/NULL/duplicates, FK/tenant, enum, timestamp, distribution va source readiness E01-E04. |
| `database/scripts/w16_d03_profile_w15_ai06_readonly.sql` | Guard `54331`, profile AI-06 cho E05 va profile AI-07 hoan toan tach biet. |

Ca hai script deu bat dau bang `BEGIN READ ONLY`, dung target guard va ket thuc bang `ROLLBACK`. Khong script nao tinh KPI Dashboard, chon owner, hay thay the RBAC cua API.

## Readiness E01-E05

| KPI | Runtime check | Ket luan hien tai |
|---|---|---|
| E01 Lead stale | `54329`: count, null `created_at`, tenant relation lead-owner va interaction source. | `PASS_PROFILE_54329`; API match pending D07. |
| E02 Opportunity idle | `54329`: count, null currency/time, tenant FK va enum/stage distribution. | `PASS_PROFILE_54329`; API match pending D07. |
| E03 Handover quality | `54329`: count, `reviewed_at`, reviewer relation, actor type va timestamp consistency. | `PASS_PROFILE_54329`; 2 legacy IDs van unverified; API match pending D07. |
| E04 First response | `54329`: conversation/message count, direction/delivery distribution, subject/tenant FK, chronology. | `PASS_PROFILE_54329`; API match pending D07. |
| E05 AI suggestion acceptance | AI-06 profile tach biet, `ai_suggestions=0`; AI-07 profile khong la E05 source. | `PASS_PROFILE_EMPTY_AI06`; non-empty va API match pending D07. |

## Limitations va next gate

- D03 chi xac nhan profile/runtime facts, khong thay the D07 SQL-vs-API reconciliation.
- D07 phai dung cung snapshot `54329`, cung actor scope, `ownerUserId`, thoi gian, nguong va metric dimensions; khong so sanh voi rehearsal W15 `54331`.
- Historical discrepancies la evidence D07, khong phai expected values de ep SQL.
- W15 da dong va khong la blocker de mo lai.
