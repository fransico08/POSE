-- W16-D04 independent read-only reconciliation for DEC-21 E01-E03.
-- Baseline: W12 canonical data on V1-V14-compatible PostgreSQL only.
-- This script is organization-wide. RBAC visibility must be supplied as a reviewed scope relation in D07.
-- No API call, DDL, DML, seed, migration, or calculated KPI hard-code is included.

\set ON_ERROR_STOP on
\pset pager off
\pset null '[NULL]'

-- Required psql parameters. Example values are supplied only by Nhi at execution time.
-- \set organization_id '00000000-0000-0000-0000-000000000000'
-- \set as_of '2026-09-30T17:00:00Z'
-- \set period_start '2026-08-31T17:00:00Z'
-- \set period_end '2026-09-30T17:00:00Z'
-- \set lead_response_sla_hours '24'
-- \set opportunity_idle_days '14'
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
\if :{?lead_response_sla_hours}
\else
    \echo 'Missing required psql parameter: lead_response_sla_hours'
    \quit
\endif
\if :{?opportunity_idle_days}
\else
    \echo 'Missing required psql parameter: opportunity_idle_days'
    \quit
\endif
\if :{?owner_user_id}
\else
    \set owner_user_id ''
\endif

BEGIN READ ONLY;

-- Read-only target identity is displayed before the query. Nhi must compare data_directory manually.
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

-- Guard uses boolean status rows, never CASE ELSE 1/0. Stop manually if any result is not PASS.
WITH guard AS (
    SELECT
        inet_server_addr() = '127.0.0.1'::inet AS server_address_ok,
        inet_server_port() = 54329 AS server_port_ok,
        current_database() = 'pose_w12_w13_integration_test' AS database_ok,
        current_setting('transaction_read_only') = 'on' AS read_only_ok,
        EXISTS (
            SELECT 1
            FROM flyway_schema_history
            WHERE version = '14' AND success
        ) AS flyway_v14_ok,
        NOT EXISTS (
            SELECT 1
            FROM flyway_schema_history
            WHERE NOT success
        ) AS no_failed_flyway_rows
)
SELECT check_name, result
FROM guard
CROSS JOIN LATERAL (
    VALUES
        ('server_address', CASE WHEN server_address_ok THEN 'PASS' ELSE 'STOP_WRONG_SERVER' END),
        ('server_port', CASE WHEN server_port_ok THEN 'PASS' ELSE 'STOP_WRONG_PORT' END),
        ('database', CASE WHEN database_ok THEN 'PASS' ELSE 'STOP_WRONG_DATABASE' END),
        ('transaction_read_only', CASE WHEN read_only_ok THEN 'PASS' ELSE 'STOP_NOT_READ_ONLY' END),
        ('flyway_v14', CASE WHEN flyway_v14_ok THEN 'PASS' ELSE 'STOP_V14_NOT_APPLIED' END),
        ('flyway_failures', CASE WHEN no_failed_flyway_rows THEN 'PASS' ELSE 'STOP_FLYWAY_FAILURE' END)
) AS checks(check_name, result)
ORDER BY check_name;
-- Fail-fast safety guard.
SELECT COALESCE(
    inet_server_addr() = '127.0.0.1'::inet
    AND inet_server_port() = 54329
    AND current_database() = 'pose_w12_w13_integration_test'
    AND current_user = 'pose_auth_test'
    AND lower(
        replace(current_setting('data_directory'), chr(92), '/')
    ) = 'e:/pose/lab/pose/backend/target/auth-postgres-test'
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
        RAISE EXCEPTION 'D04 aborted: unsafe database target';
    END;
    $$;
\endif

-- Referenced physical relations and columns must be present before interpreting KPI output.
SELECT required.relation_name,
       to_regclass('public.' || required.relation_name) AS relation_present
FROM (VALUES
    ('organizations'), ('users'), ('leads'), ('opportunities'),
    ('customers'), ('handover_requests'), ('interactions')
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
    ('organizations', 'id'), ('organizations', 'code'),
    ('leads', 'id'), ('leads', 'organization_id'), ('leads', 'owner_user_id'),
    ('leads', 'status'), ('leads', 'archived_at'), ('leads', 'created_at'),
    ('opportunities', 'id'), ('opportunities', 'organization_id'), ('opportunities', 'owner_user_id'),
    ('opportunities', 'customer_id'), ('opportunities', 'lead_id'), ('opportunities', 'stage'),
    ('opportunities', 'expected_value'), ('opportunities', 'currency_code'),
    ('customers', 'id'), ('customers', 'organization_id'), ('customers', 'archived_at'),
    ('handover_requests', 'id'), ('handover_requests', 'organization_id'),
    ('handover_requests', 'customer_id'), ('handover_requests', 'handover_type'),
    ('handover_requests', 'target_user_id'), ('handover_requests', 'status'),
    ('handover_requests', 'reviewed_at'),
    ('interactions', 'id'), ('interactions', 'organization_id'), ('interactions', 'customer_id'),
    ('interactions', 'lead_id'), ('interactions', 'opportunity_id'),
    ('interactions', 'recorded_by_user_id'), ('interactions', 'occurred_at')
) AS required(table_name, column_name)
ORDER BY required.table_name, required.column_name;

-- Echo normalized parameters. Invalid parameter relationships return an explicit BLOCKED status row.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        :'lead_response_sla_hours'::bigint AS lead_response_sla_hours,
        :'opportunity_idle_days'::bigint AS opportunity_idle_days,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
)
SELECT
    organization_id,
    as_of,
    period_start,
    period_end,
    lead_response_sla_hours,
    opportunity_idle_days,
    owner_user_id,
    CASE
        WHEN period_start >= period_end THEN 'BLOCKED_INVALID_PERIOD'
        WHEN lead_response_sla_hours NOT BETWEEN 1 AND 876000 THEN 'BLOCKED_INVALID_LEAD_SLA_HOURS'
        WHEN opportunity_idle_days NOT BETWEEN 1 AND 36500 THEN 'BLOCKED_INVALID_OPPORTUNITY_IDLE_DAYS'
        WHEN owner_user_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM users u
            WHERE u.organization_id = params.organization_id
              AND u.id = params.owner_user_id
        ) THEN 'BLOCKED_OWNER_OUTSIDE_TENANT'
        ELSE 'READY'
    END AS parameter_status
FROM params;

-- E01: snapshot at as_of. Owner filter applies to leads.owner_user_id after actor scope in the API.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'lead_response_sla_hours'::bigint AS lead_response_sla_hours,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), eligible_leads AS (
    SELECT
        l.id,
        l.organization_id,
        l.owner_user_id,
        l.status,
        l.created_at,
        p.as_of,
        p.lead_response_sla_hours
    FROM leads l
    CROSS JOIN params p
    WHERE l.organization_id = p.organization_id
      AND l.archived_at IS NULL
      AND l.status IN ('NEW', 'QUALIFIED')
      AND l.created_at <= p.as_of - make_interval(hours => p.lead_response_sla_hours::integer)
      AND (p.owner_user_id IS NULL OR l.owner_user_id = p.owner_user_id)
), overdue_leads AS (
    SELECT e.*
    FROM eligible_leads e
    WHERE NOT EXISTS (
        SELECT 1
        FROM interactions i
        WHERE i.organization_id = e.organization_id
          AND i.lead_id = e.id
          AND i.occurred_at <= e.as_of
    )
)
SELECT
    'E01_OVERDUE_LEAD_RESPONSE' AS metric_id,
    jsonb_build_object() AS dimensions,
    count(*)::numeric AS value,
    'count' AS unit,
    NULL::bigint AS numerator,
    NULL::bigint AS denominator,
    CASE WHEN count(*) = 0 THEN 'ZERO' ELSE 'AVAILABLE_SNAPSHOT' END AS availability,
    NULL::text AS reason,
    max(as_of) AS period_or_as_of,
    'DEC-21:E01' AS source_sql
FROM overdue_leads;

-- E01 detail assists manual edge-case review; it is not a second KPI result.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'lead_response_sla_hours'::bigint AS lead_response_sla_hours,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), eligible_leads AS (
    SELECT l.id, l.owner_user_id, l.status, l.created_at, p.as_of
    FROM leads l
    CROSS JOIN params p
    WHERE l.organization_id = p.organization_id
      AND l.archived_at IS NULL
      AND l.status IN ('NEW', 'QUALIFIED')
      AND l.created_at <= p.as_of - make_interval(hours => p.lead_response_sla_hours::integer)
      AND (p.owner_user_id IS NULL OR l.owner_user_id = p.owner_user_id)
)
SELECT
    e.id AS lead_id,
    e.owner_user_id,
    e.status,
    e.created_at,
    (
        SELECT max(i.occurred_at)
        FROM interactions i
        WHERE i.organization_id = :'organization_id'::uuid
          AND i.lead_id = e.id
          AND i.occurred_at <= e.as_of
    ) AS last_visible_interaction_at_or_before_as_of
FROM eligible_leads e
WHERE NOT EXISTS (
    SELECT 1
    FROM interactions i
    WHERE i.organization_id = :'organization_id'::uuid
      AND i.lead_id = e.id
      AND i.occurred_at <= e.as_of
)
ORDER BY e.created_at, e.id;

-- E02: per currency. Lower interaction boundary is open and upper boundary is inclusive.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'opportunity_idle_days'::bigint AS opportunity_idle_days,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), eligible_opportunities AS (
    SELECT
        op.id,
        op.organization_id,
        op.owner_user_id,
        op.customer_id,
        op.lead_id,
        op.expected_value,
        op.currency_code,
        p.as_of,
        p.opportunity_idle_days
    FROM opportunities op
    CROSS JOIN params p
    LEFT JOIN customers c
        ON c.organization_id = op.organization_id
       AND c.id = op.customer_id
    LEFT JOIN leads l
        ON l.organization_id = op.organization_id
       AND l.id = op.lead_id
    WHERE op.organization_id = p.organization_id
      AND op.stage IN ('NEW', 'QUALIFIED', 'PROPOSAL')
      AND (op.customer_id IS NULL OR c.archived_at IS NULL)
      AND (op.lead_id IS NULL OR l.archived_at IS NULL)
      AND (p.owner_user_id IS NULL OR op.owner_user_id = p.owner_user_id)
), idle_opportunities AS (
    SELECT e.*
    FROM eligible_opportunities e
    WHERE NOT EXISTS (
        SELECT 1
        FROM interactions i
        WHERE i.organization_id = e.organization_id
          AND (
              i.opportunity_id = e.id
              OR (e.customer_id IS NOT NULL AND i.customer_id = e.customer_id)
              OR (e.lead_id IS NOT NULL AND i.lead_id = e.lead_id)
          )
          AND i.occurred_at > e.as_of - make_interval(days => e.opportunity_idle_days::integer)
          AND i.occurred_at <= e.as_of
    )
), metric_rows AS (
    SELECT
        currency_code,
        coalesce(sum(expected_value), 0)::numeric AS value,
        count(*)::bigint AS numerator
    FROM idle_opportunities
    GROUP BY currency_code
), empty_metric AS (
    SELECT
        NULL::char(3) AS currency_code,
        0::numeric AS value,
        0::bigint AS numerator
    WHERE NOT EXISTS (SELECT 1 FROM metric_rows)
)
SELECT
    'E02_UNATTENDED_OPPORTUNITY_VALUE' AS metric_id,
    CASE
        WHEN currency_code IS NULL THEN jsonb_build_object()
        ELSE jsonb_build_object('currency', btrim(currency_code))
    END AS dimensions,
    value,
    'currency' AS unit,
    numerator,
    NULL::bigint AS denominator,
    CASE WHEN value = 0 THEN 'ZERO' ELSE 'AVAILABLE_SNAPSHOT' END AS availability,
    NULL::text AS reason,
    :'as_of'::timestamptz AS period_or_as_of,
    'DEC-21:E02' AS source_sql
FROM metric_rows
UNION ALL
SELECT
    'E02_UNATTENDED_OPPORTUNITY_VALUE',
    jsonb_build_object(),
    value,
    'currency',
    numerator,
    NULL::bigint,
    CASE WHEN value = 0 THEN 'ZERO' ELSE 'AVAILABLE_SNAPSHOT' END,
    NULL::text,
    :'as_of'::timestamptz,
    'DEC-21:E02'
FROM empty_metric
ORDER BY dimensions;

-- E02 detail exposes value NULL semantics and the latest related interaction at or before as_of.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'opportunity_idle_days'::bigint AS opportunity_idle_days,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), eligible_opportunities AS (
    SELECT op.id, op.owner_user_id, op.customer_id, op.lead_id, op.expected_value,
           op.currency_code, p.as_of, p.opportunity_idle_days
    FROM opportunities op
    CROSS JOIN params p
    LEFT JOIN customers c ON c.organization_id = op.organization_id AND c.id = op.customer_id
    LEFT JOIN leads l ON l.organization_id = op.organization_id AND l.id = op.lead_id
    WHERE op.organization_id = p.organization_id
      AND op.stage IN ('NEW', 'QUALIFIED', 'PROPOSAL')
      AND (op.customer_id IS NULL OR c.archived_at IS NULL)
      AND (op.lead_id IS NULL OR l.archived_at IS NULL)
      AND (p.owner_user_id IS NULL OR op.owner_user_id = p.owner_user_id)
)
SELECT
    e.id AS opportunity_id,
    e.owner_user_id,
    e.currency_code,
    e.expected_value,
    e.customer_id,
    e.lead_id,
    (
        SELECT max(i.occurred_at)
        FROM interactions i
        WHERE i.organization_id = :'organization_id'::uuid
          AND (
              i.opportunity_id = e.id
              OR (e.customer_id IS NOT NULL AND i.customer_id = e.customer_id)
              OR (e.lead_id IS NOT NULL AND i.lead_id = e.lead_id)
          )
          AND i.occurred_at <= e.as_of
    ) AS last_related_interaction_at_or_before_as_of
FROM eligible_opportunities e
WHERE NOT EXISTS (
    SELECT 1
    FROM interactions i
    WHERE i.organization_id = :'organization_id'::uuid
      AND (
          i.opportunity_id = e.id
          OR (e.customer_id IS NOT NULL AND i.customer_id = e.customer_id)
          OR (e.lead_id IS NOT NULL AND i.lead_id = e.lead_id)
      )
      AND i.occurred_at > e.as_of - make_interval(days => e.opportunity_idle_days::integer)
      AND i.occurred_at <= e.as_of
)
ORDER BY e.currency_code, e.expected_value NULLS LAST, e.id;

-- E03: latest SALES/APPROVED handover per customer in [period_start, period_end), then target contact through as_of.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), ranked_handovers AS (
    SELECT
        h.id,
        h.organization_id,
        h.customer_id,
        h.target_user_id,
        h.reviewed_at,
        row_number() OVER (
            PARTITION BY h.organization_id, h.customer_id
            ORDER BY h.reviewed_at DESC, h.id DESC
        ) AS handover_rank
    FROM handover_requests h
    CROSS JOIN params p
    JOIN customers c
        ON c.organization_id = h.organization_id
       AND c.id = h.customer_id
    WHERE h.organization_id = p.organization_id
      AND h.handover_type = 'SALES'
      AND h.status = 'APPROVED'
      AND h.reviewed_at >= p.period_start
      AND h.reviewed_at < p.period_end
      AND c.archived_at IS NULL
      AND (p.owner_user_id IS NULL OR h.target_user_id = p.owner_user_id)
), latest_handovers AS (
    SELECT *
    FROM ranked_handovers
    WHERE handover_rank = 1
), uncontacted_handovers AS (
    SELECT h.*
    FROM latest_handovers h
    CROSS JOIN params p
    WHERE NOT EXISTS (
        SELECT 1
        FROM interactions i
        WHERE i.organization_id = h.organization_id
          AND i.customer_id = h.customer_id
          AND i.recorded_by_user_id = h.target_user_id
          AND i.occurred_at >= h.reviewed_at
          AND i.occurred_at <= p.as_of
    )
), totals AS (
    SELECT
        (SELECT count(*)::bigint FROM latest_handovers) AS denominator,
        (SELECT count(*)::numeric FROM uncontacted_handovers) AS value
)
SELECT
    'E03_UNCONTACTED_AFTER_HANDOVER' AS metric_id,
    jsonb_build_object() AS dimensions,
    CASE WHEN denominator = 0 THEN NULL::numeric ELSE value END AS value,
    'count' AS unit,
    NULL::bigint AS numerator,
    denominator,
    CASE
        WHEN denominator = 0 THEN 'NO_DATA_IN_PERIOD'
        WHEN value = 0 THEN 'ZERO'
        ELSE 'AVAILABLE_SNAPSHOT'
    END AS availability,
    CASE WHEN denominator = 0 THEN 'NO_DATA_IN_PERIOD' ELSE NULL END AS reason,
    :'as_of'::timestamptz AS period_or_as_of,
    'DEC-21:E03' AS source_sql
FROM totals;

-- E03 detail supports manual review of latest tie-breaking and target-contact edge cases.
WITH params AS (
    SELECT
        :'organization_id'::uuid AS organization_id,
        :'as_of'::timestamptz AS as_of,
        :'period_start'::timestamptz AS period_start,
        :'period_end'::timestamptz AS period_end,
        NULLIF(:'owner_user_id', '')::uuid AS owner_user_id
), ranked_handovers AS (
    SELECT
        h.id,
        h.organization_id,
        h.customer_id,
        h.target_user_id,
        h.reviewed_at,
        row_number() OVER (
            PARTITION BY h.organization_id, h.customer_id
            ORDER BY h.reviewed_at DESC, h.id DESC
        ) AS handover_rank
    FROM handover_requests h
    CROSS JOIN params p
    JOIN customers c ON c.organization_id = h.organization_id AND c.id = h.customer_id
    WHERE h.organization_id = p.organization_id
      AND h.handover_type = 'SALES'
      AND h.status = 'APPROVED'
      AND h.reviewed_at >= p.period_start
      AND h.reviewed_at < p.period_end
      AND c.archived_at IS NULL
      AND (p.owner_user_id IS NULL OR h.target_user_id = p.owner_user_id)
), latest_handovers AS (
    SELECT * FROM ranked_handovers WHERE handover_rank = 1
)
SELECT
    h.id AS handover_id,
    h.customer_id,
    h.target_user_id,
    h.reviewed_at,
    (
        SELECT max(i.occurred_at)
        FROM interactions i
        WHERE i.organization_id = h.organization_id
          AND i.customer_id = h.customer_id
          AND i.recorded_by_user_id = h.target_user_id
          AND i.occurred_at >= h.reviewed_at
          AND i.occurred_at <= (SELECT as_of FROM params)
    ) AS target_contact_at_or_before_as_of,
    CASE WHEN EXISTS (
        SELECT 1
        FROM interactions i
        WHERE i.organization_id = h.organization_id
          AND i.customer_id = h.customer_id
          AND i.recorded_by_user_id = h.target_user_id
          AND i.occurred_at >= h.reviewed_at
          AND i.occurred_at <= (SELECT as_of FROM params)
    ) THEN 'CONTACTED' ELSE 'UNCONTACTED' END AS contact_status
FROM latest_handovers h
ORDER BY h.reviewed_at, h.id;

ROLLBACK;
