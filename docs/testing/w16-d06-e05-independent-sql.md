# W16-D06 - SQL doc lap E05

## Trang thai

- D06 SQL runtime: `PASS` cho empty-data case tren sau tenant; API reconciliation va non-empty validation van `PENDING D07`.
- Pham vi: E05 `E05_AI_SUGGESTION_ACCEPTANCE_RATE` theo current contract AI-06 only.
- Khong co API call, data change, seed, migration, Backend, Frontend hay Git integration trong cap nhat evidence nay.

## W16-Q03 - Quyết định contract

`W16-Q03` duoc chot cho D06: **E05 la AI-06 only**. Evidence tai commit Tài pin `78e4fe48e7a3f84e56cf608ab318796025051adc`:

- `ValueLeakageRepository.suggestions(...)` join `ai_suggestions s` voi `ai_invocations i` bang `organization_id` va `invocation_id`; chi loc `ACCEPTED`, `EDITED`, `REJECTED` theo `s.reviewed_at` trong `[start,end)`.
- `ValueLeakageService.append(...)` dung ket qua repository cho `E05_AI_SUGGESTION_ACCEPTANCE_RATE`, numerator ACCEPTED+EDITED va denominator total.
- V12 `ai_gateway` tao hai bang AI-06. V15 `customer_signals` la AI-07 va khong duoc repository E05 truy van.

Do do D06 khong union `customer_signals`, W15 gold, prediction, raw evaluation, `HUMAN`, `PROPOSED` hay `EXPIRED`. Bat ky extension AI-07 sau nay can contract/API implementation duoc phe duyet rieng; khong nam trong D06.

## Schema va formula da xac minh

- `backend/src/main/resources/db/migration/V12__ai_gateway.sql`: `ai_invocations(id, organization_id, actor_user_id, ...)`; `ai_suggestions(id, organization_id, invocation_id, kind, status, reviewed_at, ...)`, composite FK `(organization_id, invocation_id)`.
- Formula theo kind: `(ACCEPTED + EDITED) / (ACCEPTED + EDITED + REJECTED)` cho `reviewed_at >= start AND reviewed_at < end`.
- `owner_user_id` loc `ai_invocations.actor_user_id`. SQL organization-wide khong gia lap Manager team-membership scope theo runtime clock; actor-specific scope thuoc D07.
- `as_of` la `periodOrAsOf` metadata. Repository current contract khong them `reviewed_at <= asOf`; D06 giu dung behavior nay.

## Artifact

| File | Muc dich |
|---|---|
| `database/scripts/w16_d06_e05_independent_readonly.sql` | SQL parameterized E05 aggregate/detail, join tenant-safe, explicit casts va fail-fast guard D04/D05. |

## Output va semantics

- Khong co reviewed suggestion hop le: mot metric `dimensions={}`, `value=null`, `numerator=0`, `denominator=0`, `availability=NOT_AVAILABLE_ZERO_DENOMINATOR`.
- Co denominator duong va numerator 0: raw value `0`, `ZERO`.
- Raw ratio duong: `AVAILABLE`; khong lam tron truoc D07.
- Detail output chi co UUID/status/time/kind/actor; khong tra content, evidence hay prompt.

## Runtime evidence D06

Nguon: `docs/testing/w16-d06-runtime-summary.txt`.

- Target: `127.0.0.1:54329/pose_w12_w13_integration_test`.
- Window: `start=2026-11-10 00:00:00+07`, `end=2026-11-17 00:00:00+07`, `as_of=2026-11-17 00:00:00+07`; `owner_user_id` rong.
- Tat ca `EDU`, `REA`, `TECH`, `RET`, `LOG`, `CLI`: `TARGET_SAFETY_GUARD=PASS`, parameter `READY`, zero detail rows, `ROLLBACK`, `EXIT_CODE=0`.
- Tat ca ket qua: `value=NULL`, `unit=ratio`, `numerator=0`, `denominator=0`, `availability=NOT_AVAILABLE_ZERO_DENOMINATOR`, source `DEC-21:E05`.

Day la `PASS` cho NULL/zero-denominator semantics cua empty AI-06 data. Day khong chung minh raw positive ratio hoac valid-zero ratio voi denominator duong.

## Boundary cases cho D07

- `reviewed_at = start` duoc tinh; `reviewed_at = end` khong tinh.
- `PROPOSED`, `EXPIRED`, null `reviewed_at`, invocation khac tenant va owner khac khong duoc tinh.
- `ACCEPTED` va `EDITED` tang numerator va denominator; `REJECTED` chi tang denominator.
- Manager active-team membership dung runtime clock cua API; Data SQL organization-wide khong the tu minh xac nhan predicate nay.

## Gioi han va next gate

- D07 phai compare SQL/API tren cung snapshot `54329`, actor/scope, owner filter va window.
- Non-empty E05 validation chi duoc chay khi co approved existing fixture; khong tao data de co denominator.
- W15 dong va tach biet; E05 current contract khong la AI-07 acceptance rate.
- Stop before D07 runtime.
