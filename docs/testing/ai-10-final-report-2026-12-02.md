# AI-10 Final Evaluation Report

## Kết luận

Đánh giá AI-10 trên đúng tập test tổng hợp W15 gồm 197 tin, một lần chạy Claude Haiku 5.5 và một bộ prompt đã pin. A01–A04 được xác nhận PASS trong evidence trước đó; A05 dùng báo cáo Copilot của Tài và kết quả PostgreSQL thủ công do người dùng cung cấp. Không có model call hay database access mới trong A06.

Khuyến nghị chấp nhận báo cáo trong phạm vi và giới hạn dưới đây. E05 của snapshot hiện có là `N/A` vì mẫu số bằng 0; tỷ lệ chấp nhận ở demo không có dữ liệu non-empty nên `NOT MEASURED`, không được báo như 0% hoặc PASS. Không khẳng định tái lập provider inference, và không gộp cost/latency giữa workload extraction và Copilot.

## Phạm vi và nguồn

| Hạng mục | Evidence |
|---|---|
| Baseline checkout | HEAD `e7a1fbc77f744222463ff089e7ada334c0305905`; branch `w15-v1-02-publish`, tracking `origin/Nhi` (A01) |
| Tài execution source | `9213a982d6bd405ac2411545cf61a676367db2c9`; evaluator definitions in `backend/src/main/java/com/pose/backend/ai/eval/EvalMetrics.java` and `AiEvaluation.java` |
| Gold Dataset | `database/data/newitems/w15_ai05_evaluation/gold_test_annotations.csv`, 197 rows; SHA-256 `D6E0A82F177651D8A6825517ADE8BF0A7A6767FF9AD8244148169CCE21FBE51A`; W15 adjudication: 104 resolved, plus 93 agreement rows |
| Official input | `E:\POSE\Lab\ai10-claude-haiku-run-f18ec701 (1)\w15-gold-test.jsonl`; SHA-256 `82e43590febcde99de0169e64a84f4760921bccfab1f35a6fd4c024f4eaf8ede`; strict UTF-8, 197 unique test IDs, aligned with Gold and predictions (A02) |
| Official run | Run `f18ec701-f1ad-4a93-a598-782ae954578d`; execution commit above; `gitDirty=false`; `claude` / `claude-haiku-5-5`; prompt `signal-extract.v3.guard1`; 197/197 complete (A03) |
| Official report | `docs/testing/ai-10-claude-haiku-2026-11-30.md`, report commit `3900c924ed377f431dd41fa6b14565a2458d7a2c` |
| Independent A04 | `database/data/newitems/w15_ai05_evaluation/ai10_a04_recompute.py` and `ai10_a04_evidence.json`; used frozen Gold and `per-sample.jsonl`, not metrics as calculation input |

## Independent classification results

Pinned evaluator semantics were followed: all 197 samples remain in the accuracy denominator. Missing output is represented as `NO_PREDICTION`, counts incorrect, lowers coverage, and is not treated as an F1 class. Macro-F1 averages labels present in Gold. Confusion rows are gold labels and columns are predictions.

| Dimension | Metric | Independent | Official | Difference |
|---|---|---:|---:|---:|
| Intent | Accuracy | 0.695431 | 0.695431 | 0 |
| Intent | Macro-F1 | 0.651437 | 0.651437 | 0 |
| Intent | Coverage | 0.939086 | 0.939086 | 0 |
| Sentiment | Accuracy | 0.842640 | 0.842640 | 0 |
| Sentiment | Macro-F1 | 0.703016 | 0.703016 | 0 |
| Sentiment | Coverage | 0.928934 | 0.928934 | 0 |

Per-class support, precision, recall, F1 and both confusion matrices match `metrics.json` exactly. Tài's report rounds to three decimals (`.695/.651/.939` and `.843/.703/.929`); differences from that display are rounding only.

### Per-class scores

| Intent | Support | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| ASK_INFO | 68 | 0.692 | 0.926 | 0.792 |
| ASK_PRICE | 35 | 0.853 | 0.829 | 0.841 |
| BOOKING | 9 | 0.833 | 0.556 | 0.667 |
| COMPLAINT | 8 | 0.625 | 0.625 | 0.625 |
| OTHER | 62 | 0.960 | 0.387 | 0.552 |
| PURCHASE_READY | 13 | 0.750 | 0.692 | 0.720 |
| SUPPORT | 2 | 0.222 | 1.000 | 0.364 |

| Sentiment | Support | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| NEGATIVE | 29 | 0.758 | 0.862 | 0.806 |
| NEUTRAL | 166 | 0.979 | 0.837 | 0.903 |
| POSITIVE | 2 | 0.250 | 1.000 | 0.400 |

### Confusion matrices

Intent, rows=Gold and columns=prediction:

| Gold \\ Prediction | ASK_INFO | ASK_PRICE | BOOKING | COMPLAINT | OTHER | PURCHASE_READY | SUPPORT | NO_PREDICTION |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| ASK_INFO | 63 | 2 | 0 | 0 | 0 | 0 | 3 | 0 |
| ASK_PRICE | 3 | 29 | 0 | 1 | 1 | 0 | 0 | 1 |
| BOOKING | 2 | 0 | 5 | 0 | 0 | 1 | 0 | 1 |
| COMPLAINT | 0 | 2 | 0 | 5 | 0 | 0 | 0 | 1 |
| OTHER | 20 | 1 | 0 | 2 | 24 | 2 | 4 | 9 |
| PURCHASE_READY | 3 | 0 | 1 | 0 | 0 | 9 | 0 | 0 |
| SUPPORT | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 |

Sentiment:

| Gold \\ Prediction | NEGATIVE | NEUTRAL | POSITIVE | NO_PREDICTION |
|---|---:|---:|---:|---:|
| NEGATIVE | 25 | 3 | 0 | 1 |
| NEUTRAL | 8 | 139 | 6 | 13 |
| POSITIVE | 0 | 0 | 2 | 0 |

Among 62 gold OTHER samples, 24 were correct, 20 predicted ASK_INFO, and 9 had no intent prediction. The reverse confusion (gold ASK_INFO predicted OTHER) was zero. Missing outputs total 12 for intent and 14 for sentiment. SUPPORT and POSITIVE each have support 2, so their scores are unstable and descriptive only.

Kappa in the run (`0.4327` intent; `0.5337` sentiment) measures agreement involving the AI-assisted second annotation round under DEC-39. It is not human-human inter-annotator agreement.

## Copilot, E05, cost, and latency

### Copilot sample assessment

Inherited from Tài's report `docs/testing/ai-10-copilot-claude-2026-12-01.md`, commit `6fec3d90bb06822a250d149592f753aa192bb873`:

- Model: `claude-sonnet-5-5`.
- Prompts: `c360-summary.v2.guard1`, `handover-brief.v4.guard1`, `reply-draft.v1.guard1`.
- Sample: 8 Customer 360 summaries, 8 handover briefs, 8 reply drafts; one EDU tenant, synthetic data, first records in list order.
- Results reported: 15 successful outputs, 7 filtered for `NO_VALID_SOURCE`, 2 closed conversations not applicable. The report records no unsupported claims among 98 summary/brief points, no mismatches among 76 date/amount values, and no unsupported claims in the 3 successful drafts.
- Assessor: Claude Code. This is inherited AI assessment, not independently verified human review. Faithfulness is reported only for successful first-pass results; filtered outputs were not scored. Raw outputs/snapshots are external and no independent reproduction is claimed.

### E05 demo acceptance

Contract is AI-06 `ai_suggestions` only: `(ACCEPTED + EDITED) / (ACCEPTED + EDITED + REJECTED)`, filtered by `reviewed_at` in `[start,end)` with tenant-safe join to `ai_invocations`. AI-07 `customer_signals` are excluded.

The user reports manual read-only verification across EDU, REA, TECH, RET, LOG and CLI: safety guards 6/6 PASS; required tables 4/4; required columns 12/12; parameters READY; all tenant numerators and denominators 0; value `NULL`; availability `NOT_AVAILABLE_ZERO_DENOMINATOR`; server/client encoding UTF8; transactions read-only. E05 for this observed snapshot is **N/A (zero denominator)**. The non-empty demo acceptance rate is **NOT MEASURED**.

This is recorded as a user-provided manual result summary. Raw stdout/execution log lines were not supplied and are not recreated in this report. Historical detailed empty-case evidence is `docs/testing/w16-d06-runtime-summary.txt`; corrected manual instructions are in `docs/testing/ai-10-a05-copilot-e05-manual-verification.md`.

### Cost and p95 latency

| Run | Cost evidence | Latency evidence | Qualification |
|---|---|---|---|
| Haiku signal extraction, 197 messages | Estimated USD 0.0302914 total; USD 0.01537635 per 100 messages | p50 1,952 ms; p95 2,409 ms; 197 invocations | Reported in `metrics.json` from `ai_invocations`; not independently measured here and not a provider invoice |
| Sonnet Copilot, 22 valid first-pass calls | Estimated USD 0.2373 total; report states about USD 0.011/call | p50 5.3 s; p95 17.9 s among successful calls | Artifact-reported; no Copilot cost-per-100-messages measure. Do not combine with Haiku extraction workload |

## Reproduction and final manual checks

Open the report, A05 instructions and evidence in VS Code PowerShell:

```powershell
$repo = 'E:\POSE\Lab\POSE-W15-PUBLISH'
Set-Location $repo
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
code --reuse-window `
  docs/testing/ai-10-final-report-2026-12-02.md `
  docs/testing/ai-10-a05-copilot-e05-manual-verification.md `
  database/data/newitems/w15_ai05_evaluation/ai10_a04_evidence.json
```

Recompute A04 offline from frozen Gold and prediction output (writes only the derived evidence file):

```powershell
python database/data/newitems/w15_ai05_evaluation/ai10_a04_recompute.py `
  --gold database/data/newitems/w15_ai05_evaluation/gold_test_annotations.csv `
  --predictions 'E:\POSE\Lab\ai10-claude-haiku-run-f18ec701 (1)\per-sample.jsonl' `
  --official-metrics 'E:\POSE\Lab\ai10-claude-haiku-run-f18ec701 (1)\metrics.json' `
  --output database/data/newitems/w15_ai05_evaluation/ai10_a04_evidence.json
```

Expected: 197 aligned unique IDs; six headline metric differences are 0; per-class scores and confusion matrices match. This is offline metric reproduction only; it does not call or reproduce Claude inference.

Verify canonical manifest and Gold hashes without rewriting data:

```powershell
$expected = @{
  'database/data/seed/multisector_v2/manifest.json' = '7AECD2D50D19975209F50ACE65759AB25A370C5A54269557B9137FA0B78686B6'
  'database/data/seed/w13_ai05/manifest.json' = 'B15B1BCFB075CEBFE78F3387B0234C4DD8788BFA31193EA68257C8FA36585FFD'
  'database/data/newitems/w15_ai05_evaluation/manifest.json' = 'C3BD3C352E43F3418F46D7EBE26525175DF4BDC1FE4A971D8DC186CC1BA02011'
  'database/data/newitems/w15_ai05_evaluation/gold_test_annotations.csv' = 'D6E0A82F177651D8A6825517ADE8BF0A7A6767FF9AD8244148169CCE21FBE51A'
}
foreach ($path in $expected.Keys) {
  $actual = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
  if ($actual -ne $expected[$path]) { throw "Hash mismatch: $path ($actual)" }
  "PASS $path $actual"
}
```

The prior A01 canonical evidence is `docs/testing/w16-d08-canonical-integrity.txt`: 58/58 manifest artifacts checked, zero failures, PASS. The command above checks the three group manifests plus Gold, not all 58 artifacts.

For PostgreSQL manual verification, follow the guarded commands in `docs/testing/ai-10-a05-copilot-e05-manual-verification.md`. They set `$env:PGCLIENTENCODING='UTF8'`, inspect process/listener first, run a metadata-only read-only preflight, validate each tenant UUID before passing the quoted `organization_id` psql variable, then execute the existing SQL which has its own fail-fast database/data-directory guard and `BEGIN READ ONLY`. Do not proceed if the live target differs from the verified isolated cluster. Expected observed result supplied for this run: 6/6 guards, 4/4 tables, 12/12 columns, parameters READY; zero denominator for each tenant; `NULL` / `NOT_AVAILABLE_ZERO_DENOMINATOR`; UTF8; read-only. Record actual new console output only if the user reruns it.

## Limitations and acceptance recommendation

- One Claude Haiku extraction run, one prompt version and 197 synthetic test messages across six industries; no inference to real customer data or production accuracy.
- SUPPORT and POSITIVE each have only two Gold samples. AI-assisted annotation kappa is not human-human agreement.
- Copilot findings are inherited from Claude Code's assessment; no independent human review is claimed. The report's sample is small, single-tenant, synthetic, and first-pass faithfulness excludes filtered outputs.
- E05 has a zero denominator in the manually checked snapshot. Non-empty demo acceptance remains NOT MEASURED.
- Cost and latency figures are artifact-reported, not independently measured; estimates are not provider invoices.
- Offline reproduction verifies scoring from frozen Gold and predictions; it does not reproduce provider inference, its nondeterminism, or runtime/database measurements.

Recommendation: accept the documented measurements with these qualifications; record E05 as N/A for the zero-denominator snapshot and leave non-empty demo acceptance NOT MEASURED. Do not mark that unmeasured rate as PASS. PO/owner decides whether this satisfies the Trello card's acceptance gate.

## Proposed commit files

Only these task deliverables are proposed; no commit was made:

- `database/data/newitems/w15_ai05_evaluation/ai10_a04_recompute.py`
- `database/data/newitems/w15_ai05_evaluation/ai10_a04_evidence.json`
- `docs/testing/ai-10-a05-copilot-e05-manual-verification.md`
- `docs/testing/ai-10-final-report-2026-12-02.md`
- `docs/AI-USAGE.md`
