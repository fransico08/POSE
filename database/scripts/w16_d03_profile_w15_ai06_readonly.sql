-- W16-D03 read-only profiling: W15 runtime and AI-06 source tables.
-- Run only after Nhi manually verifies the approved 127.0.0.1:54331 rehearsal target.
-- AI-07 signal tables are profiled separately and never treated as AI-06 suggestions.
-- No DDL, DML, seed, migration, or data changes are permitted in this script.

\set ON_ERROR_STOP on
\pset pager off
\pset null '[NULL]'

BEGIN READ ONLY;

SELECT
    inet_server_addr() AS server_address,
    inet_server_port() AS server_port,
    current_database() AS database_name,
    current_user AS database_user,
    version() AS server_version,
    current_setting('data_directory') AS data_directory,
    current_setting('server_encoding') AS server_encoding,
    current_setting('client_encoding') AS client_encoding,
    current_setting('transaction_read_only') AS transaction_read_only;

-- Require the independently verified rehearsal data directory via psql -v.
\if :{?expected_data_directory}
\else
    \echo ERROR: supply expected_data_directory from verified rehearsal configuration
    SELECT 1 / 0;
\endif

SELECT COALESCE(
    inet_server_addr() = '127.0.0.1'::inet
    AND inet_server_port() = 54331
    AND current_database() = 'pose_w15_v14_v15_rehearsal'
    AND current_user = 'pose_w15_rehearsal_admin'
    AND lower(replace(current_setting('data_directory'), chr(92), '/'))
        = lower(replace(:'expected_data_directory', chr(92), '/'))
    AND current_setting('server_encoding') = 'UTF8'
    AND current_setting('client_encoding') = 'UTF8'
    AND current_setting('transaction_read_only') = 'on', FALSE
) AS target_guard
\gset
\if :target_guard
    \echo TARGET_GUARD=PASS
\else
    \echo TARGET_GUARD=FAIL
    SELECT 1 / 0;
\endif

SELECT installed_rank, version, description, type, checksum, success
FROM public.flyway_schema_history
ORDER BY installed_rank;

SELECT (
    count(*) FILTER (WHERE success IS TRUE) = 15
    AND count(*) FILTER (WHERE success IS NOT TRUE) = 0
    AND count(DISTINCT version) FILTER (
        WHERE success IS TRUE AND version IN (
            '1','2','3','4','5','6','7','8','9','10','11','12','13','14','15'
        )
    ) = 15
) AS flyway_guard
FROM public.flyway_schema_history
\gset
\if :flyway_guard
    \echo FLYWAY_GUARD=PASS
\else
    \echo FLYWAY_GUARD=FAIL
    SELECT 1 / 0;
\endif

SELECT table_name, to_regclass('public.' || table_name) AS relation
FROM (VALUES
    ('organizations'), ('users'), ('ai_invocations'), ('ai_suggestions'),
    ('customer_signal_extractions'), ('customer_signals'),
    ('conversation_messages'), ('leads'), ('customers')
) AS required(table_name)
ORDER BY table_name;

SELECT count(*) FILTER (WHERE to_regclass('public.' || table_name) IS NOT NULL) = 9
    AS required_relations_guard
FROM (VALUES
    ('organizations'), ('users'), ('ai_invocations'), ('ai_suggestions'),
    ('customer_signal_extractions'), ('customer_signals'),
    ('conversation_messages'), ('leads'), ('customers')
) AS required(table_name)
\gset
\if :required_relations_guard
    \echo REQUIRED_RELATIONS_GUARD=PASS
\else
    \echo REQUIRED_RELATIONS_GUARD=FAIL
    SELECT 1 / 0;
\endif
\echo ALL_SAFETY_GUARDS=PASS

-- AI-06 source profile. Suggestion content and evidence text are intentionally not selected.
SELECT * FROM (
    SELECT
        'ai_invocations' AS entity,
        count(*) AS rows,
        count(id) AS non_null_id,
        count(DISTINCT id) AS distinct_id,
        count(*) - count(id) AS null_id,
        count(id) - count(DISTINCT id) AS duplicate_id,
        count(*) FILTER (WHERE organization_id IS NULL) AS null_organization_id,
        count(*) FILTER (WHERE created_at IS NULL) AS null_created_at
    FROM ai_invocations
    UNION ALL
    SELECT
        'ai_suggestions',
        count(*),
        count(id),
        count(DISTINCT id),
        count(*) - count(id),
        count(id) - count(DISTINCT id),
        count(*) FILTER (WHERE organization_id IS NULL),
        count(*) FILTER (WHERE created_at IS NULL)
    FROM ai_suggestions
) AS profile
ORDER BY entity;

SELECT table_name, column_name, data_type, udt_name, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('ai_invocations', 'ai_suggestions', 'customer_signal_extractions', 'customer_signals')
  AND column_name IN (
      'id', 'organization_id', 'invocation_id', 'actor_user_id',
      'reviewed_by', 'reviewed_by_user_id', 'created_at', 'reviewed_at', 'message_id'
  )
ORDER BY table_name, ordinal_position;

-- Tenant and composite-FK integrity for the actual AI-06 E05 contract.
SELECT 'ai_invocations.organization' AS check_name, count(*) AS violations
FROM ai_invocations i
LEFT JOIN organizations o ON o.id = i.organization_id
WHERE o.id IS NULL
UNION ALL
SELECT 'ai_invocations.actor_user_when_present', count(*)
FROM ai_invocations i
LEFT JOIN users u ON u.id = i.actor_user_id AND u.organization_id = i.organization_id
WHERE i.actor_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'ai_suggestions.organization', count(*)
FROM ai_suggestions s
LEFT JOIN organizations o ON o.id = s.organization_id
WHERE o.id IS NULL
UNION ALL
SELECT 'ai_suggestions.invocation_same_tenant', count(*)
FROM ai_suggestions s
LEFT JOIN ai_invocations i ON i.id = s.invocation_id AND i.organization_id = s.organization_id
WHERE i.id IS NULL
UNION ALL
SELECT 'ai_suggestions.reviewed_by_same_tenant_when_present', count(*)
FROM ai_suggestions s
LEFT JOIN users u ON u.id = s.reviewed_by AND u.organization_id = s.organization_id
WHERE s.reviewed_by IS NOT NULL AND u.id IS NULL
ORDER BY check_name;

SELECT 'ai_invocations.use_case' AS dimension, use_case::text AS value, count(*) AS rows
FROM ai_invocations GROUP BY use_case
UNION ALL SELECT 'ai_invocations.status', status::text, count(*) FROM ai_invocations GROUP BY status
UNION ALL SELECT 'ai_invocations.actor_type', actor_type::text, count(*) FROM ai_invocations GROUP BY actor_type
UNION ALL SELECT 'ai_suggestions.kind', kind::text, count(*) FROM ai_suggestions GROUP BY kind
UNION ALL SELECT 'ai_suggestions.status', status::text, count(*) FROM ai_suggestions GROUP BY status
UNION ALL SELECT 'ai_suggestions.subject_type', subject_type::text, count(*) FROM ai_suggestions GROUP BY subject_type
ORDER BY dimension, value;

SELECT 'reviewed_status_without_reviewed_at' AS check_name, count(*) AS rows
FROM ai_suggestions
WHERE status IN ('ACCEPTED', 'EDITED', 'REJECTED') AND reviewed_at IS NULL
UNION ALL
SELECT 'proposed_with_reviewed_at', count(*)
FROM ai_suggestions
WHERE status = 'PROPOSED' AND reviewed_at IS NOT NULL
UNION ALL
SELECT 'reviewed_at_before_created_at', count(*)
FROM ai_suggestions
WHERE reviewed_at IS NOT NULL AND reviewed_at < created_at
UNION ALL
SELECT 'reviewed_status_without_reviewer', count(*)
FROM ai_suggestions
WHERE status IN ('ACCEPTED', 'EDITED', 'REJECTED') AND reviewed_by IS NULL
UNION ALL
SELECT 'invocation_actor_inconsistent', count(*)
FROM ai_invocations
WHERE (actor_type = 'USER' AND actor_user_id IS NULL)
   OR (actor_type = 'SYSTEM' AND actor_user_id IS NOT NULL)
ORDER BY check_name;

SELECT
    o.code AS organization_code,
    count(s.id) AS suggestions_all_time,
    count(s.id) FILTER (WHERE s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')) AS reviewed_all_time,
    count(s.id) FILTER (WHERE s.status IN ('ACCEPTED', 'EDITED')) AS accepted_or_edited_all_time,
    count(s.id) FILTER (WHERE s.status = 'REJECTED') AS rejected_all_time,
    min(s.created_at) AS first_suggestion_created_at,
    max(s.created_at) AS last_suggestion_created_at,
    min(s.reviewed_at) FILTER (WHERE s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')) AS first_reviewed_at,
    max(s.reviewed_at) FILTER (WHERE s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')) AS last_reviewed_at
FROM organizations o
LEFT JOIN ai_suggestions s ON s.organization_id = o.id
GROUP BY o.code
ORDER BY o.code;

-- AI-07 is a separate V15 subject-signal contract. It is never joined with ai_suggestions.
SELECT * FROM (
    SELECT
        'customer_signal_extractions' AS entity,
        count(*) AS rows,
        count(id) AS non_null_id,
        count(DISTINCT id) AS distinct_id,
        count(*) - count(id) AS null_id,
        count(id) - count(DISTINCT id) AS duplicate_id,
        count(*) FILTER (WHERE organization_id IS NULL) AS null_organization_id,
        count(*) FILTER (WHERE created_at IS NULL) AS null_created_at
    FROM customer_signal_extractions
    UNION ALL
    SELECT
        'customer_signals',
        count(*),
        count(id),
        count(DISTINCT id),
        count(*) - count(id),
        count(id) - count(DISTINCT id),
        count(*) FILTER (WHERE organization_id IS NULL),
        count(*) FILTER (WHERE created_at IS NULL)
    FROM customer_signals
) AS profile
ORDER BY entity;

SELECT 'customer_signal_extractions.organization' AS check_name, count(*) AS violations
FROM customer_signal_extractions e
LEFT JOIN organizations o ON o.id = e.organization_id
WHERE o.id IS NULL
UNION ALL
SELECT 'customer_signals.organization', count(*)
FROM customer_signals s
LEFT JOIN organizations o ON o.id = s.organization_id
WHERE o.id IS NULL
UNION ALL
SELECT 'customer_signal_extractions.message_same_tenant', count(*)
FROM customer_signal_extractions e
LEFT JOIN conversation_messages m
    ON m.id = e.message_id AND m.organization_id = e.organization_id
WHERE m.id IS NULL
UNION ALL
SELECT 'customer_signal_extractions.invocation_same_tenant', count(*)
FROM customer_signal_extractions e
LEFT JOIN ai_invocations i
    ON i.id = e.invocation_id AND i.organization_id = e.organization_id
WHERE e.invocation_id IS NOT NULL AND i.id IS NULL
UNION ALL
SELECT 'customer_signals.message_same_tenant', count(*)
FROM customer_signals s
LEFT JOIN conversation_messages m
    ON m.id = s.message_id AND m.organization_id = s.organization_id
WHERE m.id IS NULL
UNION ALL
SELECT 'customer_signals.invocation_same_tenant', count(*)
FROM customer_signals s
LEFT JOIN ai_invocations i
    ON i.id = s.invocation_id AND i.organization_id = s.organization_id
WHERE s.invocation_id IS NOT NULL AND i.id IS NULL
UNION ALL
SELECT 'customer_signals.reviewer_same_tenant', count(*)
FROM customer_signals s
LEFT JOIN users u
    ON u.id = s.reviewed_by_user_id AND u.organization_id = s.organization_id
WHERE s.reviewed_by_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'customer_signals.lead_same_tenant', count(*)
FROM customer_signals s
LEFT JOIN leads l
    ON l.id = s.lead_id AND l.organization_id = s.organization_id
WHERE s.lead_id IS NOT NULL AND l.id IS NULL
UNION ALL
SELECT 'customer_signals.customer_same_tenant', count(*)
FROM customer_signals s
LEFT JOIN customers c
    ON c.id = s.customer_id AND c.organization_id = s.organization_id
WHERE s.customer_id IS NOT NULL AND c.id IS NULL
ORDER BY check_name;

SELECT 'customer_signal_extractions.status' AS dimension, status::text AS value, count(*) AS rows
FROM customer_signal_extractions GROUP BY status
UNION ALL SELECT 'customer_signals.status', status::text, count(*) FROM customer_signals GROUP BY status
UNION ALL SELECT 'customer_signals.signal_type', signal_type::text, count(*) FROM customer_signals GROUP BY signal_type
ORDER BY dimension, value;

SELECT
    o.code AS organization_code,
    (SELECT count(*) FROM customer_signal_extractions e WHERE e.organization_id = o.id) AS signal_extractions,
    (SELECT count(*) FROM customer_signals s WHERE s.organization_id = o.id) AS signals
FROM organizations o
ORDER BY o.code;

-- AI-06 readiness by organization and kind, not the E05 period calculation.
-- Only rows joined to an invocation of the same tenant and with reviewed_at
-- are eligible for later period filtering. No AI-07 signals are included.
WITH eligible AS (
    SELECT s.organization_id, s.kind,
        count(*) AS reviewed_rows,
        count(*) FILTER (WHERE s.status IN ('ACCEPTED', 'EDITED')) AS accepted_or_edited,
        min(s.reviewed_at) AS first_reviewed_at,
        max(s.reviewed_at) AS last_reviewed_at
    FROM ai_suggestions s
    JOIN ai_invocations i
        ON i.id = s.invocation_id AND i.organization_id = s.organization_id
    WHERE s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')
      AND s.reviewed_at IS NOT NULL
    GROUP BY s.organization_id, s.kind
)
SELECT upper(o.code) AS organization_code, e.kind,
    coalesce(e.reviewed_rows, 0) AS reviewed_rows,
    coalesce(e.accepted_or_edited, 0) AS accepted_or_edited,
    e.first_reviewed_at, e.last_reviewed_at,
    CASE WHEN e.reviewed_rows IS NULL THEN 'NO_REVIEWED_AI06_DATA'
         ELSE 'REVIEWED_AI06_DATA_PRESENT' END AS readiness
FROM organizations o
LEFT JOIN eligible e ON e.organization_id = o.id
ORDER BY organization_code, e.kind;

-- AI-07 review coverage is independent of E05.
SELECT upper(o.code) AS organization_code,
    count(s.id) AS signals,
    count(s.id) FILTER (WHERE s.status = 'PROPOSED') AS proposed,
    count(s.id) FILTER (WHERE s.status = 'ACCEPTED') AS accepted,
    count(s.id) FILTER (WHERE s.status = 'EDITED') AS edited,
    count(s.id) FILTER (WHERE s.status = 'REJECTED') AS rejected,
    count(s.id) FILTER (WHERE s.status IN ('ACCEPTED','EDITED','REJECTED')
        AND (s.reviewed_at IS NULL OR s.reviewed_by_user_id IS NULL)) AS reviewed_missing_metadata
FROM organizations o
LEFT JOIN customer_signals s ON s.organization_id = o.id
GROUP BY o.id, o.code
ORDER BY organization_code;

ROLLBACK;
\echo W15_AI06_PROFILE_EXECUTION_COMPLETE
