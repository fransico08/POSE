-- W16-D05 independent read-only reconciliation for DEC-26 E04.
-- Baseline: W13 canonical conversations/messages on V1-V14-compatible PostgreSQL only.
-- This script is organization-wide. Actor-specific conversation visibility belongs to D07.
-- No API call, DDL, DML, seed, migration, or calculated KPI hard-code is included.

\set ON_ERROR_STOP on
\pset pager off
\pset null '[NULL]'

-- Required psql parameters.
-- \set organization_id '00000000-0000-0000-0000-000000000000'
-- \set as_of '2026-09-30T17:00:00Z'
-- \set period_start '2026-08-31T17:00:00Z'
-- \set period_end '2026-09-30T17:00:00Z'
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

-- Reuse the reviewed D04 fail-fast target guard. Do not run if it reports FAIL.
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
        RAISE EXCEPTION 'D05 aborted: unsafe database target';
    END;
    $$;
\endif

SELECT
    required.relation_name,
    to_regclass('public.' || required.relation_name) AS relation_present
FROM (VALUES
    ('organizations'), ('users'), ('channel_accounts'),
    ('conversations'), ('conversation_messages')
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
    ('channel_accounts', 'id'), ('channel_accounts', 'organization_id'),
    ('channel_accounts', 'channel_type'), ('channel_accounts', 'team_id'),
    ('conversations', 'id'), ('conversations', 'organization_id'),
    ('conversations', 'channel_account_id'), ('conversations', 'assigned_user_id'),
    ('conversation_messages', 'id'), ('conversation_messages', 'organization_id'),
    ('conversation_messages', 'conversation_id'), ('conversation_messages', 'direction'),
    ('conversation_messages', 'sent_by_user_id'), ('conversation_messages', 'delivery_status'),
    ('conversation_messages', 'occurred_at')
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

-- E04: first inbound is selected across full history before period filtering.
-- Responses are only human OUTBOUND messages with SENT delivery at or after first inbound.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), scoped_conversations AS (
    SELECT
        c.id,
        c.organization_id,
        c.assigned_user_id,
        ca.channel_type
    FROM conversations c
    JOIN channel_accounts ca
        ON ca.organization_id = c.organization_id
       AND ca.id = c.channel_account_id
    CROSS JOIN params p
    WHERE c.organization_id = p.organization_id
      AND (p.owner_user_id IS NULL OR c.assigned_user_id = p.owner_user_id)
), first_inbound AS (
    SELECT
        m.organization_id,
        m.conversation_id,
        min(m.occurred_at) AS first_inbound_at
    FROM conversation_messages m
    JOIN scoped_conversations c
        ON c.organization_id = m.organization_id
       AND c.id = m.conversation_id
    WHERE m.direction = 'INBOUND'
    GROUP BY m.organization_id, m.conversation_id
), selected_conversations AS (
    SELECT
        c.id,
        c.organization_id,
        c.channel_type,
        f.first_inbound_at
    FROM scoped_conversations c
    JOIN first_inbound f
        ON f.organization_id = c.organization_id
       AND f.conversation_id = c.id
    CROSS JOIN params p
    WHERE f.first_inbound_at >= p.period_start
      AND f.first_inbound_at < p.period_end
      AND f.first_inbound_at <= p.as_of
), first_reply AS (
    SELECT
        m.organization_id,
        m.conversation_id,
        min(m.occurred_at) AS first_reply_at
    FROM conversation_messages m
    JOIN selected_conversations s
        ON s.organization_id = m.organization_id
       AND s.id = m.conversation_id
    CROSS JOIN params p
    WHERE m.direction = 'OUTBOUND'
      AND m.sent_by_user_id IS NOT NULL
      AND m.delivery_status = 'SENT'
      AND m.occurred_at >= s.first_inbound_at
      AND m.occurred_at <= p.as_of
    GROUP BY m.organization_id, m.conversation_id
), channel_metrics AS (
    SELECT
        s.channel_type,
        count(*)::bigint AS denominator,
        count(r.first_reply_at)::bigint AS numerator,
        percentile_cont(0.5) WITHIN GROUP (
            ORDER BY extract(epoch FROM (r.first_reply_at - s.first_inbound_at))
        )::numeric AS value
    FROM selected_conversations s
    LEFT JOIN first_reply r
        ON r.organization_id = s.organization_id
       AND r.conversation_id = s.id
    GROUP BY s.channel_type
), empty_metric AS (
    SELECT
        NULL::varchar(30) AS channel_type,
        NULL::numeric AS value,
        0::bigint AS numerator,
        0::bigint AS denominator
    WHERE NOT EXISTS (SELECT 1 FROM channel_metrics)
)
SELECT
    'E04_FIRST_MESSAGE_RESPONSE_TIME' AS metric_id,
    CASE
        WHEN channel_type IS NULL THEN jsonb_build_object()
        ELSE jsonb_build_object('channelType', channel_type)
    END AS dimensions,
    value,
    'seconds' AS unit,
    numerator,
    denominator,
    CASE
        WHEN denominator = 0 THEN 'NO_DATA_IN_PERIOD'
        WHEN numerator = 0 THEN 'NOT_AVAILABLE_ZERO_DENOMINATOR'
        WHEN value = 0 THEN 'ZERO'
        ELSE 'AVAILABLE'
    END AS availability,
    CASE WHEN denominator = 0 THEN 'NO_DATA_IN_PERIOD' ELSE NULL END AS reason,
    :'as_of'::timestamptz AS period_or_as_of,
    'DEC-26:E04' AS source_sql
FROM channel_metrics
UNION ALL
SELECT
    'E04_FIRST_MESSAGE_RESPONSE_TIME',
    jsonb_build_object(),
    value,
    'seconds',
    numerator,
    denominator,
    'NO_DATA_IN_PERIOD',
    'NO_DATA_IN_PERIOD',
    :'as_of'::timestamptz,
    'DEC-26:E04'
FROM empty_metric
ORDER BY dimensions;

-- Detail rows make first-inbound and first-reply choices auditable without returning content.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), scoped_conversations AS (
    SELECT c.id, c.organization_id, c.assigned_user_id, ca.channel_type
    FROM conversations c
    JOIN channel_accounts ca
        ON ca.organization_id = c.organization_id
       AND ca.id = c.channel_account_id
    CROSS JOIN params p
    WHERE c.organization_id = p.organization_id
      AND (p.owner_user_id IS NULL OR c.assigned_user_id = p.owner_user_id)
), first_inbound AS (
    SELECT m.organization_id, m.conversation_id, min(m.occurred_at) AS first_inbound_at
    FROM conversation_messages m
    JOIN scoped_conversations c
        ON c.organization_id = m.organization_id
       AND c.id = m.conversation_id
    WHERE m.direction = 'INBOUND'
    GROUP BY m.organization_id, m.conversation_id
), selected_conversations AS (
    SELECT c.id, c.organization_id, c.assigned_user_id, c.channel_type, f.first_inbound_at
    FROM scoped_conversations c
    JOIN first_inbound f
        ON f.organization_id = c.organization_id
       AND f.conversation_id = c.id
    CROSS JOIN params p
    WHERE f.first_inbound_at >= p.period_start
      AND f.first_inbound_at < p.period_end
      AND f.first_inbound_at <= p.as_of
), first_reply AS (
    SELECT m.organization_id, m.conversation_id, min(m.occurred_at) AS first_reply_at
    FROM conversation_messages m
    JOIN selected_conversations s
        ON s.organization_id = m.organization_id
       AND s.id = m.conversation_id
    CROSS JOIN params p
    WHERE m.direction = 'OUTBOUND'
      AND m.sent_by_user_id IS NOT NULL
      AND m.delivery_status = 'SENT'
      AND m.occurred_at >= s.first_inbound_at
      AND m.occurred_at <= p.as_of
    GROUP BY m.organization_id, m.conversation_id
)
SELECT
    s.id AS conversation_id,
    s.assigned_user_id,
    s.channel_type,
    s.first_inbound_at,
    r.first_reply_at,
    extract(epoch FROM (r.first_reply_at - s.first_inbound_at))::numeric AS response_seconds,
    CASE WHEN r.first_reply_at IS NULL THEN 'UNREPLIED' ELSE 'REPLIED' END AS response_status
FROM selected_conversations s
LEFT JOIN first_reply r
    ON r.organization_id = s.organization_id
   AND r.conversation_id = s.id
ORDER BY s.channel_type, s.first_inbound_at, s.id;

ROLLBACK;
