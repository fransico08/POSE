-- W16-D06 independent read-only reconciliation for DEC-21 E05.
-- Current contract is AI-06 only: ai_suggestions joined to ai_invocations.
-- AI-07 customer_signals, W15 evaluation, gold, prediction, and review artifacts are excluded.
-- This script is organization-wide. Manager/Sales actor scope requires D07 evidence.

\set ON_ERROR_STOP on
\pset pager off
\pset null '[NULL]'

-- Required psql parameters.
-- \set organization_id '00000000-0000-0000-0000-000000000000'
-- \set as_of '2026-11-17T00:00:00Z'
-- \set period_start '2026-11-10T00:00:00Z'
-- \set period_end '2026-11-17T00:00:00Z'
-- \set owner_user_id ''

\if :{?organization_id}
\else
    \echo 'Missing required psql parameter: organization_id'
    \quit
\endif
\if :{?as_of}
\else
    \echo 'Missing required psql parameter: as_of'
    \quit
\endif
\if :{?period_start}
\else
    \echo 'Missing required psql parameter: period_start'
    \quit
\endif
\if :{?period_end}
\else
    \echo 'Missing required psql parameter: period_end'
    \quit
\endif
\if :{?owner_user_id}
\else
    \set owner_user_id ''
\endif

BEGIN READ ONLY;

SELECT
    inet_server_addr() AS server_address,
    inet_server_port() AS server_port,
    current_database() AS database_name,
    current_user AS database_user,
    current_setting('data_directory') AS data_directory,
    current_setting('server_encoding') AS server_encoding,
    current_setting('client_encoding') AS client_encoding,
    current_setting('transaction_read_only') AS transaction_read_only,
    current_setting('server_version_num') AS server_version_num;

-- Reuse the reviewed D04/D05 fail-fast target guard.
SELECT COALESCE(
    inet_server_addr() = '127.0.0.1'::inet
    AND inet_server_port() = 54329
    AND current_database() = 'pose_w12_w13_integration_test'
    AND current_user = 'pose_auth_test'
    AND lower(replace(current_setting('data_directory'), chr(92), '/'))
        = 'e:/pose/lab/pose/backend/target/auth-postgres-test'
    AND current_setting('transaction_read_only') = 'on'
    AND current_setting('server_encoding') = 'UTF8'
    AND current_setting('client_encoding') = 'UTF8'
    AND (
        SELECT count(*)
        FROM public.flyway_schema_history
        WHERE success IS TRUE
    ) = 14
    AND (
        SELECT count(DISTINCT version)
        FROM public.flyway_schema_history
        WHERE success IS TRUE
          AND version IN (
              '1', '2', '3', '4', '5', '6', '7',
              '8', '9', '10', '11', '12', '13', '14'
          )
    ) = 14
    AND NOT EXISTS (
        SELECT 1
        FROM public.flyway_schema_history
        WHERE success IS NOT TRUE
    ),
    FALSE
) AS target_guard
\gset

\if :target_guard
    \echo TARGET_SAFETY_GUARD=PASS
\else
    \echo TARGET_SAFETY_GUARD=FAIL
    DO $$
    BEGIN
        RAISE EXCEPTION 'D06 aborted: unsafe database target';
    END;
    $$;
\endif

SELECT
    required.relation_name,
    to_regclass('public.' || required.relation_name) AS relation_present
FROM (VALUES
    ('organizations'), ('users'), ('ai_invocations'), ('ai_suggestions')
) AS required(relation_name)
ORDER BY required.relation_name;

SELECT
    required.table_name,
    required.column_name,
    EXISTS (
        SELECT 1
        FROM information_schema.columns c
        WHERE c.table_schema = 'public'
          AND c.table_name = required.table_name
          AND c.column_name = required.column_name
    ) AS column_present
FROM (VALUES
    ('organizations', 'id'),
    ('users', 'id'), ('users', 'organization_id'),
    ('ai_invocations', 'id'), ('ai_invocations', 'organization_id'),
    ('ai_invocations', 'actor_user_id'),
    ('ai_suggestions', 'id'), ('ai_suggestions', 'organization_id'),
    ('ai_suggestions', 'invocation_id'), ('ai_suggestions', 'kind'),
    ('ai_suggestions', 'status'), ('ai_suggestions', 'reviewed_at')
) AS required(table_name, column_name)
ORDER BY required.table_name, required.column_name;

WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
)
SELECT
    organization_id,
    as_of,
    period_start,
    period_end,
    owner_user_id,
    CASE
        WHEN period_start >= period_end THEN 'BLOCKED_INVALID_PERIOD'
        WHEN owner_user_id IS NOT NULL AND NOT EXISTS (
            SELECT 1
            FROM users u
            WHERE u.organization_id = params.organization_id
              AND u.id = params.owner_user_id
        ) THEN 'BLOCKED_OWNER_OUTSIDE_TENANT'
        ELSE 'READY'
    END AS parameter_status
FROM params;

-- E05: reviewed AI-06 suggestions only. as_of is response metadata and does not
-- constrain reviewed_at because the current API repository filters only [start,end).
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), reviewed_suggestions AS (
    SELECT
        s.id,
        s.organization_id,
        s.kind,
        s.status,
        s.reviewed_at,
        i.actor_user_id
    FROM ai_suggestions s
    JOIN ai_invocations i
        ON i.organization_id = s.organization_id
       AND i.id = s.invocation_id
    CROSS JOIN params p
    WHERE s.organization_id = p.organization_id
      AND s.reviewed_at >= p.period_start
      AND s.reviewed_at < p.period_end
      AND s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')
      AND (p.owner_user_id IS NULL OR i.actor_user_id = p.owner_user_id)
), kind_metrics AS (
    SELECT
        kind,
        count(*)::bigint AS denominator,
        count(*) FILTER (WHERE status IN ('ACCEPTED', 'EDITED'))::bigint AS numerator
    FROM reviewed_suggestions
    GROUP BY kind
), empty_metric AS (
    SELECT
        NULL::varchar(40) AS kind,
        NULL::numeric AS value,
        0::bigint AS numerator,
        0::bigint AS denominator
    WHERE NOT EXISTS (SELECT 1 FROM kind_metrics)
)
SELECT
    'E05_AI_SUGGESTION_ACCEPTANCE_RATE' AS metric_id,
    jsonb_build_object('kind', kind) AS dimensions,
    numerator::numeric / denominator::numeric AS value,
    'ratio' AS unit,
    numerator,
    denominator,
    CASE
        WHEN numerator = 0 THEN 'ZERO'
        ELSE 'AVAILABLE'
    END AS availability,
    NULL::text AS reason,
    :'as_of'::timestamptz AS period_or_as_of,
    'DEC-21:E05' AS source_sql
FROM kind_metrics
UNION ALL
SELECT
    'E05_AI_SUGGESTION_ACCEPTANCE_RATE',
    jsonb_build_object(),
    value,
    'ratio',
    numerator,
    denominator,
    'NOT_AVAILABLE_ZERO_DENOMINATOR',
    NULL::text,
    :'as_of'::timestamptz,
    'DEC-21:E05'
FROM empty_metric
ORDER BY dimensions;

-- Detail rows are metadata-only and support review of period/status/owner boundaries.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
)
SELECT
    s.id AS suggestion_id,
    s.kind,
    s.status,
    s.reviewed_at,
    i.actor_user_id
FROM ai_suggestions s
JOIN ai_invocations i
    ON i.organization_id = s.organization_id
   AND i.id = s.invocation_id
CROSS JOIN params p
WHERE s.organization_id = p.organization_id
  AND s.reviewed_at >= p.period_start
  AND s.reviewed_at < p.period_end
  AND s.status IN ('ACCEPTED', 'EDITED', 'REJECTED')
  AND (p.owner_user_id IS NULL OR i.actor_user_id = p.owner_user_id)
ORDER BY s.kind, s.reviewed_at, s.id;

ROLLBACK;
