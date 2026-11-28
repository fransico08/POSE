-- W16-D03 read-only profiling: W12 CRM Master + W13 Customer Conversation.
-- Run only after Nhi manually verifies the approved 127.0.0.1:54329 target.
-- No DDL, DML, seed, migration, or data changes are permitted in this script.

\set ON_ERROR_STOP on
\pset pager off
\pset null '[NULL]'

BEGIN READ ONLY;

-- ============================================================
-- 01. DATABASE IDENTITY
-- ============================================================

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


-- ============================================================
-- 02. TARGET SAFETY GUARD
-- ============================================================

SELECT COALESCE(
    inet_server_addr() = '127.0.0.1'::inet
    AND inet_server_port() = 54329
    AND current_database() = 'pose_w12_w13_integration_test'
    AND current_user = 'pose_auth_test'
    AND lower(
        replace(current_setting('data_directory'), chr(92), '/')
    ) = 'e:/pose/lab/pose/backend/target/auth-postgres-test'
    AND current_setting('server_encoding') = 'UTF8'
    AND current_setting('client_encoding') = 'UTF8'
    AND current_setting('transaction_read_only') = 'on',
    FALSE
) AS target_guard
\gset

\if :target_guard
    \echo TARGET_GUARD=PASS
\else
    \echo TARGET_GUARD=FAIL
    DO $$ BEGIN RAISE EXCEPTION 'TARGET_GUARD failed'; END; $$;
\endif


-- ============================================================
-- 03. FLYWAY MIGRATION HISTORY
-- ============================================================

SELECT
    installed_rank,
    version,
    description,
    type,
    checksum,
    success
FROM public.flyway_schema_history
ORDER BY installed_rank;


-- ============================================================
-- 04. FLYWAY V1-V14 SAFETY GUARD
-- ============================================================

SELECT (
    count(*) FILTER (
        WHERE success IS TRUE
    ) = 14

    AND count(*) FILTER (
        WHERE success IS NOT TRUE
    ) = 0

    AND count(DISTINCT version) FILTER (
        WHERE success IS TRUE
          AND version IN (
              '1',
              '2',
              '3',
              '4',
              '5',
              '6',
              '7',
              '8',
              '9',
              '10',
              '11',
              '12',
              '13',
              '14'
          )
    ) = 14

) AS flyway_v1_to_v14_guard
FROM public.flyway_schema_history
\gset

\if :flyway_v1_to_v14_guard
    \echo FLYWAY_GUARD=PASS
\else
    \echo FLYWAY_GUARD=FAIL
    DO $$ BEGIN RAISE EXCEPTION 'FLYWAY_GUARD failed'; END; $$;
\endif


-- ============================================================
-- 05. REQUIRED RELATIONS
-- ============================================================

SELECT
    table_name,
    to_regclass('public.' || table_name) AS relation
FROM (
    VALUES
        ('organizations'),
        ('users'),
        ('customers'),
        ('leads'),
        ('opportunities'),
        ('interactions'),
        ('crm_tasks'),
        ('handover_requests'),
        ('channel_accounts'),
        ('conversations'),
        ('conversation_messages')
) AS required(table_name)
ORDER BY table_name;

SELECT (
    count(*) FILTER (
        WHERE to_regclass('public.' || table_name) IS NOT NULL
    ) = 11
) AS required_relations_guard
FROM (
    VALUES
        ('organizations'),
        ('users'),
        ('customers'),
        ('leads'),
        ('opportunities'),
        ('interactions'),
        ('crm_tasks'),
        ('handover_requests'),
        ('channel_accounts'),
        ('conversations'),
        ('conversation_messages')
) AS required(table_name)
\gset

\if :required_relations_guard
    \echo REQUIRED_RELATIONS_GUARD=PASS
\else
    \echo REQUIRED_RELATIONS_GUARD=FAIL
    DO $$ BEGIN RAISE EXCEPTION 'REQUIRED_RELATIONS_GUARD failed'; END; $$;
\endif

\echo ALL_SAFETY_GUARDS=PASS

WITH expected AS (
    SELECT * FROM (VALUES
        ('organizations', 6::bigint),
        ('users', 36::bigint),
        ('customers', 10000::bigint),
        ('leads', 15000::bigint),
        ('opportunities', 8347::bigint),
        ('interactions', 45006::bigint),
        ('crm_tasks', 18000::bigint),
        ('handover_requests', 2000::bigint),
        ('channel_accounts', 6::bigint),
        ('conversations', 300::bigint),
        ('conversation_messages', 1927::bigint)
    ) AS v(dataset, expected_rows)
), actual AS (
    SELECT 'organizations' AS dataset, count(*)::bigint AS actual_rows FROM organizations
    UNION ALL SELECT 'users', count(*)::bigint FROM users
    UNION ALL SELECT 'customers', count(*)::bigint FROM customers
    UNION ALL SELECT 'leads', count(*)::bigint FROM leads
    UNION ALL SELECT 'opportunities', count(*)::bigint FROM opportunities
    UNION ALL SELECT 'interactions', count(*)::bigint FROM interactions
    UNION ALL SELECT 'crm_tasks', count(*)::bigint FROM crm_tasks
    UNION ALL SELECT 'handover_requests', count(*)::bigint FROM handover_requests
    UNION ALL SELECT 'channel_accounts', count(*)::bigint FROM channel_accounts
    UNION ALL SELECT 'conversations', count(*)::bigint FROM conversations
    UNION ALL SELECT 'conversation_messages', count(*)::bigint FROM conversation_messages
)
SELECT
    e.dataset,
    e.expected_rows,
    a.actual_rows,
    CASE WHEN e.expected_rows = a.actual_rows THEN 'PASS' ELSE 'MISMATCH' END AS result
FROM expected e
JOIN actual a USING (dataset)
ORDER BY e.dataset;

-- W13 sector baseline. UUIDs from canonical W12 organizations.csv at d33dd5d.
-- Annotation rows are static evidence; inbound messages are runtime rows.
WITH expected AS (
    SELECT * FROM (VALUES
        ('EDU', '0b47be39-3b3c-5195-a4e2-8a29ffbadcf0'::uuid, 50, 288, 144),
        ('REA', '47dcbd1f-c1c3-5130-8596-58d76fd2676e'::uuid, 50, 310, 155),
        ('CLI', '68809a13-d597-5c34-a5d8-0d18d9c6cc7a'::uuid, 50, 346, 194),
        ('TECH', '001ba809-bda6-52d8-8645-5e4ba33533b4'::uuid, 50, 352, 200),
        ('RET', '83236f5d-2b8b-52bb-af64-ccde174487ab'::uuid, 50, 331, 159),
        ('LOG', 'a477cbf4-afb4-5960-b165-41537f66ac13'::uuid, 50, 300, 150)
    ) AS v(organization_code, organization_id, expected_conversations,
           expected_messages, expected_inbound_annotations)
), actual AS (
    SELECT
        o.id AS organization_id,
        o.code AS stored_code,
        (SELECT count(*) FROM conversations c
         WHERE c.organization_id = o.id) AS actual_conversations,
        (SELECT count(*) FROM conversation_messages m
         WHERE m.organization_id = o.id) AS actual_messages,
        (SELECT count(*) FROM conversation_messages m
         WHERE m.organization_id = o.id AND m.direction = 'INBOUND') AS actual_inbound
    FROM organizations o
)
SELECT
    e.organization_code,
    e.organization_id,
    a.stored_code,
    CASE WHEN upper(a.stored_code) = e.organization_code
        THEN 'PASS' ELSE 'MISMATCH' END AS organization_result,
    e.expected_conversations,
    a.actual_conversations,
    CASE WHEN e.expected_conversations = a.actual_conversations
        THEN 'PASS' ELSE 'MISMATCH' END AS conversations_result,
    e.expected_messages,
    a.actual_messages,
    CASE WHEN e.expected_messages = a.actual_messages
        THEN 'PASS' ELSE 'MISMATCH' END AS messages_result,
    e.expected_inbound_annotations AS static_annotation_expected,
    a.actual_inbound,
    CASE WHEN e.expected_inbound_annotations = a.actual_inbound
        THEN 'PASS' ELSE 'MISMATCH' END AS inbound_count_result,
    'CHECK_W13_MANIFEST_AND_VALIDATION_EVIDENCE' AS annotation_result
FROM expected e
LEFT JOIN actual a USING (organization_id)
ORDER BY e.organization_code;

-- UUID shape, NULLs, and primary-key duplicate diagnostics for E01-E04 source entities.
SELECT table_name, column_name, data_type, udt_name, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name IN ('id', 'organization_id', 'user_id', 'customer_id', 'lead_id', 'opportunity_id', 'conversation_id', 'channel_account_id')
  AND table_name IN (
      'organizations', 'users', 'customers', 'leads', 'opportunities',
      'interactions', 'crm_tasks', 'handover_requests', 'channel_accounts', 'conversations',
      'conversation_messages'
  )
ORDER BY table_name, column_name;

SELECT * FROM (
    SELECT 'organizations' AS entity, count(*) AS rows, count(id) AS non_null_id,
           count(DISTINCT id) AS distinct_id, count(*) - count(id) AS null_id,
           count(id) - count(DISTINCT id) AS duplicate_id
    FROM organizations
    UNION ALL SELECT 'users', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM users
    UNION ALL SELECT 'customers', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM customers
    UNION ALL SELECT 'leads', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM leads
    UNION ALL SELECT 'opportunities', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM opportunities
    UNION ALL SELECT 'interactions', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM interactions
    UNION ALL SELECT 'crm_tasks', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM crm_tasks
    UNION ALL SELECT 'handover_requests', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM handover_requests
    UNION ALL SELECT 'channel_accounts', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM channel_accounts
    UNION ALL SELECT 'conversations', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM conversations
    UNION ALL SELECT 'conversation_messages', count(*), count(id), count(DISTINCT id), count(*) - count(id), count(id) - count(DISTINCT id) FROM conversation_messages
) AS profile
ORDER BY entity;

SELECT 'organizations.code' AS business_key, code AS key_value, count(*) AS duplicate_rows
FROM organizations
GROUP BY code
HAVING count(*) > 1
UNION ALL
SELECT
    'channel_accounts.organization/channel/external_account',
    organization_id::text || '|' || channel_type || '|' || external_account_id,
    count(*)
FROM channel_accounts
GROUP BY organization_id, channel_type, external_account_id
HAVING count(*) > 1
UNION ALL
SELECT
    'conversations.channel_account/external_thread',
    channel_account_id::text || '|' || external_thread_id,
    count(*)
FROM conversations
GROUP BY channel_account_id, external_thread_id
HAVING count(*) > 1
UNION ALL
SELECT
    'conversation_messages.conversation/direction/external_message',
    conversation_id::text || '|' || direction || '|' || external_message_id,
    count(*)
FROM conversation_messages
GROUP BY conversation_id, direction, external_message_id
HAVING count(*) > 1
ORDER BY business_key, key_value;


-- Tenant/FK integrity for E01-E04 source relationships.
SELECT 'leads.owner_user' AS check_name, count(*) AS violations
FROM leads l
LEFT JOIN users u ON u.id = l.owner_user_id AND u.organization_id = l.organization_id
WHERE u.id IS NULL
UNION ALL
SELECT 'opportunities.owner_user', count(*)
FROM opportunities o
LEFT JOIN users u ON u.id = o.owner_user_id AND u.organization_id = o.organization_id
WHERE u.id IS NULL
UNION ALL
SELECT 'opportunities.customer', count(*)
FROM opportunities o
LEFT JOIN customers c ON c.id = o.customer_id AND c.organization_id = o.organization_id
WHERE o.customer_id IS NOT NULL AND c.id IS NULL
UNION ALL
SELECT 'opportunities.lead', count(*)
FROM opportunities o
LEFT JOIN leads l ON l.id = o.lead_id AND l.organization_id = o.organization_id
WHERE o.lead_id IS NOT NULL AND l.id IS NULL
UNION ALL
SELECT 'interactions.customer', count(*)
FROM interactions i
LEFT JOIN customers c ON c.id = i.customer_id AND c.organization_id = i.organization_id
WHERE i.customer_id IS NOT NULL AND c.id IS NULL
UNION ALL
SELECT 'interactions.lead', count(*)
FROM interactions i
LEFT JOIN leads l ON l.id = i.lead_id AND l.organization_id = i.organization_id
WHERE i.lead_id IS NOT NULL AND l.id IS NULL
UNION ALL
SELECT 'interactions.opportunity', count(*)
FROM interactions i
LEFT JOIN opportunities o ON o.id = i.opportunity_id AND o.organization_id = i.organization_id
WHERE i.opportunity_id IS NOT NULL AND o.id IS NULL
UNION ALL
SELECT 'channel_accounts.default_assignee', count(*)
FROM channel_accounts a
LEFT JOIN users u ON u.id = a.default_assignee_user_id AND u.organization_id = a.organization_id
WHERE a.default_assignee_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'conversations.channel_account', count(*)
FROM conversations c
LEFT JOIN channel_accounts a ON a.id = c.channel_account_id AND a.organization_id = c.organization_id
WHERE a.id IS NULL
UNION ALL
SELECT 'conversations.assigned_user', count(*)
FROM conversations c
LEFT JOIN users u ON u.id = c.assigned_user_id AND u.organization_id = c.organization_id
WHERE c.assigned_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'conversations.customer', count(*)
FROM conversations c
LEFT JOIN customers cu ON cu.id = c.customer_id AND cu.organization_id = c.organization_id
WHERE c.customer_id IS NOT NULL AND cu.id IS NULL
UNION ALL
SELECT 'conversations.lead', count(*)
FROM conversations c
LEFT JOIN leads l ON l.id = c.lead_id AND l.organization_id = c.organization_id
WHERE c.lead_id IS NOT NULL AND l.id IS NULL
UNION ALL
SELECT 'conversations.both_subjects_set', count(*)
FROM conversations c
WHERE c.customer_id IS NOT NULL AND c.lead_id IS NOT NULL
UNION ALL
SELECT 'conversation_messages.conversation', count(*)
FROM conversation_messages m
LEFT JOIN conversations c ON c.id = m.conversation_id AND c.organization_id = m.organization_id
WHERE c.id IS NULL
UNION ALL
SELECT 'conversation_messages.sender_user', count(*)
FROM conversation_messages m
LEFT JOIN users u ON u.id = m.sent_by_user_id AND u.organization_id = m.organization_id
WHERE m.sent_by_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'conversation_messages.interaction', count(*)
FROM conversation_messages m
LEFT JOIN interactions i ON i.id = m.interaction_id AND i.organization_id = m.organization_id
WHERE m.interaction_id IS NOT NULL AND i.id IS NULL
ORDER BY check_name;

-- Two W12 cross-tenant reviewer IDs are accepted historical legacy anomalies.
SELECT
    'handover_requests.reviewer_cross_tenant_legacy' AS check_name,
    2::bigint AS expected_rows,
    count(*) FILTER (WHERE u.id IS NOT NULL AND u.organization_id <> h.organization_id) AS actual_rows,
    count(*) FILTER (WHERE u.id IS NULL) AS orphan_reviewer_rows,
    CASE WHEN count(*) FILTER (WHERE u.id IS NOT NULL AND u.organization_id <> h.organization_id) = 2
          AND count(*) FILTER (WHERE u.id IS NULL) = 0
         THEN 'LEGACY_COUNT_MATCH_VERIFY_IDS' ELSE 'REVIEW' END AS result
FROM handover_requests h
LEFT JOIN users u ON u.id = h.reviewed_by_user_id
WHERE h.reviewed_by_user_id IS NOT NULL;

-- Stored enum values and distributions used by E01-E04 source data.
SELECT 'organizations.status' AS dimension, status::text AS value, count(*) AS rows
FROM organizations GROUP BY status
UNION ALL SELECT 'leads.status', status::text, count(*) FROM leads GROUP BY status
UNION ALL SELECT 'opportunities.stage', stage::text, count(*) FROM opportunities GROUP BY stage
UNION ALL SELECT 'handover_requests.handover_type', handover_type::text, count(*) FROM handover_requests GROUP BY handover_type
UNION ALL SELECT 'handover_requests.status', status::text, count(*) FROM handover_requests GROUP BY status
UNION ALL SELECT 'interactions.channel', channel::text, count(*) FROM interactions GROUP BY channel
UNION ALL SELECT 'interactions.visibility', visibility::text, count(*) FROM interactions GROUP BY visibility
UNION ALL SELECT 'interactions.recorded_by_actor_type', recorded_by_actor_type::text, count(*) FROM interactions GROUP BY recorded_by_actor_type
UNION ALL SELECT 'channel_accounts.channel_type', channel_type::text, count(*) FROM channel_accounts GROUP BY channel_type
UNION ALL SELECT 'channel_accounts.status', status::text, count(*) FROM channel_accounts GROUP BY status
UNION ALL SELECT 'conversations.status', status::text, count(*) FROM conversations GROUP BY status
UNION ALL SELECT 'conversation_messages.direction', direction::text, count(*) FROM conversation_messages GROUP BY direction
UNION ALL SELECT 'conversation_messages.delivery_status', delivery_status::text, count(*) FROM conversation_messages GROUP BY delivery_status
ORDER BY dimension, value;

-- Organization distribution is deliberately independent per source table to avoid join multiplication.
SELECT
    o.code AS organization_code,
    (SELECT count(*) FROM leads l WHERE l.organization_id = o.id) AS leads,
    (SELECT count(*) FROM opportunities op WHERE op.organization_id = o.id) AS opportunities,
    (SELECT count(*) FROM interactions i WHERE i.organization_id = o.id) AS interactions,
    (SELECT count(*) FROM conversations c WHERE c.organization_id = o.id) AS conversations,
    (SELECT count(*) FROM conversation_messages m WHERE m.organization_id = o.id) AS messages
FROM organizations o
ORDER BY o.code;

-- Field-level availability: NULL can be legitimate; interpret by D02.
SELECT 'leads' AS entity, 'owner_user_id' AS field,
       count(*) AS total_rows, count(*) FILTER (WHERE owner_user_id IS NULL) AS null_rows
FROM leads
UNION ALL SELECT 'leads', 'created_at', count(*), count(*) FILTER (WHERE created_at IS NULL) FROM leads
UNION ALL SELECT 'opportunities', 'expected_value', count(*), count(*) FILTER (WHERE expected_value IS NULL) FROM opportunities
UNION ALL SELECT 'opportunities', 'currency_code', count(*), count(*) FILTER (WHERE currency_code IS NULL) FROM opportunities
UNION ALL SELECT 'opportunities', 'owner_user_id', count(*), count(*) FILTER (WHERE owner_user_id IS NULL) FROM opportunities
UNION ALL SELECT 'handover_requests', 'reviewed_at', count(*), count(*) FILTER (WHERE reviewed_at IS NULL) FROM handover_requests
UNION ALL SELECT 'handover_requests', 'reviewed_by_user_id', count(*), count(*) FILTER (WHERE reviewed_by_user_id IS NULL) FROM handover_requests
UNION ALL SELECT 'handover_requests', 'target_user_id', count(*), count(*) FILTER (WHERE target_user_id IS NULL) FROM handover_requests
UNION ALL SELECT 'conversations', 'created_at', count(*), count(*) FILTER (WHERE created_at IS NULL) FROM conversations
UNION ALL SELECT 'conversations', 'assigned_user_id', count(*), count(*) FILTER (WHERE assigned_user_id IS NULL) FROM conversations
UNION ALL SELECT 'conversation_messages', 'occurred_at', count(*), count(*) FILTER (WHERE occurred_at IS NULL) FROM conversation_messages
UNION ALL SELECT 'conversation_messages', 'sent_by_user_id', count(*), count(*) FILTER (WHERE sent_by_user_id IS NULL) FROM conversation_messages
ORDER BY entity, field;

SELECT 'leads.updated_before_created' AS check_name, count(*) AS rows
FROM leads WHERE updated_at < created_at
UNION ALL SELECT 'opportunities.updated_before_created', count(*) FROM opportunities WHERE updated_at < created_at
UNION ALL SELECT 'interactions.occurred_after_transaction_time', count(*) FROM interactions WHERE occurred_at > transaction_timestamp()
UNION ALL SELECT 'handover_approved_without_reviewed_at', count(*) FROM handover_requests WHERE status = 'APPROVED' AND reviewed_at IS NULL
UNION ALL SELECT 'handover_nonfinal_with_reviewed_at', count(*) FROM handover_requests WHERE status NOT IN ('APPROVED', 'REJECTED') AND reviewed_at IS NOT NULL
UNION ALL SELECT 'messages.occurred_after_transaction_time', count(*) FROM conversation_messages WHERE occurred_at > transaction_timestamp()
UNION ALL SELECT 'messages.sent_without_sender', count(*) FROM conversation_messages WHERE direction = 'OUTBOUND' AND delivery_status = 'SENT' AND sent_by_user_id IS NULL
UNION ALL SELECT 'messages.received_with_sender', count(*) FROM conversation_messages WHERE direction = 'INBOUND' AND sent_by_user_id IS NOT NULL
ORDER BY check_name;

WITH message_rollup AS (
    SELECT
        organization_id,
        conversation_id,
        max(occurred_at) AS max_message_at,
        max(occurred_at) FILTER (WHERE direction = 'INBOUND') AS max_inbound_at
    FROM conversation_messages
    GROUP BY organization_id, conversation_id
)
SELECT 'conversations.last_message_at_mismatch' AS check_name, count(*) AS rows
FROM conversations c
LEFT JOIN message_rollup r ON r.conversation_id = c.id AND r.organization_id = c.organization_id
WHERE c.last_message_at IS DISTINCT FROM r.max_message_at
UNION ALL
SELECT 'conversations.last_inbound_at_mismatch', count(*)
FROM conversations c
LEFT JOIN message_rollup r ON r.conversation_id = c.id AND r.organization_id = c.organization_id
WHERE c.last_inbound_at IS DISTINCT FROM r.max_inbound_at;

-- Additional tenant-safe references required by KPI sources.
SELECT 'customers.owner_user' AS check_name, count(*) AS violations
FROM customers c LEFT JOIN users u ON u.id = c.owner_user_id AND u.organization_id = c.organization_id
WHERE u.id IS NULL
UNION ALL
SELECT 'handover_requests.customer', count(*)
FROM handover_requests h LEFT JOIN customers c ON c.id = h.customer_id AND c.organization_id = h.organization_id
WHERE c.id IS NULL
UNION ALL
SELECT 'handover_requests.target_user', count(*)
FROM handover_requests h LEFT JOIN users u ON u.id = h.target_user_id AND u.organization_id = h.organization_id
WHERE h.target_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'handover_requests.requested_by_user', count(*)
FROM handover_requests h LEFT JOIN users u ON u.id = h.requested_by_user_id AND u.organization_id = h.organization_id
WHERE u.id IS NULL
UNION ALL
SELECT 'interactions.recorded_by_user', count(*)
FROM interactions i LEFT JOIN users u ON u.id = i.recorded_by_user_id AND u.organization_id = i.organization_id
WHERE i.recorded_by_user_id IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'interactions.conversation', count(*)
FROM interactions i LEFT JOIN conversations c ON c.id = i.conversation_id AND c.organization_id = i.organization_id
WHERE i.conversation_id IS NOT NULL AND c.id IS NULL
ORDER BY check_name;

-- Known allowed values from V1, V10, V13, V14; unconstrained values above are distributions only.
SELECT 'leads.status' AS check_name, count(*) AS invalid_rows
FROM leads WHERE status NOT IN ('NEW','QUALIFIED','CONVERTED','DISQUALIFIED') OR status IS NULL
UNION ALL SELECT 'opportunities.stage', count(*) FROM opportunities
WHERE stage NOT IN ('NEW','QUALIFIED','PROPOSAL','WON','LOST','CANCELLED') OR stage IS NULL
UNION ALL SELECT 'handover_requests.handover_type', count(*) FROM handover_requests
WHERE handover_type NOT IN ('SALES','CARE') OR handover_type IS NULL
UNION ALL SELECT 'handover_requests.status', count(*) FROM handover_requests
WHERE status NOT IN ('PENDING','APPROVED','REJECTED') OR status IS NULL
UNION ALL SELECT 'channel_accounts.channel_type', count(*) FROM channel_accounts
WHERE channel_type NOT IN ('TELEGRAM','MESSENGER','ZALO_SIM') OR channel_type IS NULL
UNION ALL SELECT 'conversations.status', count(*) FROM conversations
WHERE status NOT IN ('OPEN','PENDING','CLOSED') OR status IS NULL
UNION ALL SELECT 'conversation_messages.direction', count(*) FROM conversation_messages
WHERE direction NOT IN ('INBOUND','OUTBOUND') OR direction IS NULL
UNION ALL SELECT 'interactions.visibility', count(*) FROM interactions
WHERE visibility NOT IN ('CARE_VISIBLE','SALES_ONLY') OR visibility IS NULL
UNION ALL SELECT 'interactions.actor_pair', count(*) FROM interactions
WHERE NOT ((recorded_by_actor_type = 'USER' AND recorded_by_user_id IS NOT NULL)
        OR (recorded_by_actor_type = 'SYSTEM' AND recorded_by_user_id IS NULL))
ORDER BY check_name;

SELECT organization_id, currency_code, count(*) AS opportunity_rows,
       count(*) FILTER (WHERE expected_value IS NULL) AS null_expected_value
FROM opportunities
GROUP BY organization_id, currency_code
ORDER BY organization_id, currency_code;

-- Source readiness by tenant, not final KPI values or RBAC verification.
-- E02 archive status belongs to linked profiles, not opportunities.
WITH e01 AS (
    SELECT organization_id, count(*) AS candidate_rows,
           count(*) FILTER (WHERE created_at IS NULL) AS missing_required
    FROM leads
    WHERE status IN ('NEW','QUALIFIED') AND archived_at IS NULL
    GROUP BY organization_id
), e02 AS (
    SELECT op.organization_id, count(*) AS candidate_rows,
           count(*) FILTER (WHERE op.currency_code IS NULL) AS missing_required
    FROM opportunities op
    LEFT JOIN customers c ON c.id = op.customer_id AND c.organization_id = op.organization_id
    LEFT JOIN leads l ON l.id = op.lead_id AND l.organization_id = op.organization_id
    WHERE op.stage IN ('NEW','QUALIFIED','PROPOSAL')
      AND (op.customer_id IS NULL OR (c.id IS NOT NULL AND c.archived_at IS NULL))
      AND (op.lead_id IS NULL OR (l.id IS NOT NULL AND l.archived_at IS NULL))
    GROUP BY op.organization_id
), e03 AS (
    SELECT h.organization_id, count(*) AS candidate_rows,
           count(*) FILTER (WHERE h.reviewed_at IS NULL OR h.target_user_id IS NULL) AS missing_required
    FROM handover_requests h
    JOIN customers c ON c.id = h.customer_id AND c.organization_id = h.organization_id
    WHERE h.handover_type = 'SALES' AND h.status = 'APPROVED' AND c.archived_at IS NULL
    GROUP BY h.organization_id
), e04 AS (
    SELECT c.organization_id, count(*) AS candidate_rows,
           count(*) FILTER (WHERE c.first_inbound_at IS NULL) AS missing_required
    FROM (
        SELECT organization_id, conversation_id, min(occurred_at) AS first_inbound_at
        FROM conversation_messages WHERE direction = 'INBOUND'
        GROUP BY organization_id, conversation_id
    ) c
    GROUP BY c.organization_id
), candidates AS (
    SELECT 'E01' AS metric, * FROM e01
    UNION ALL SELECT 'E02', * FROM e02
    UNION ALL SELECT 'E03', * FROM e03
    UNION ALL SELECT 'E04', * FROM e04
)
SELECT upper(o.code) AS organization_code, o.id AS organization_id, k.metric,
       coalesce(c.candidate_rows, 0) AS candidate_rows,
       coalesce(c.missing_required, 0) AS missing_required,
       CASE WHEN c.missing_required > 0 THEN 'REVIEW_MISSING_SOURCE'
            WHEN coalesce(c.candidate_rows, 0) = 0 THEN 'NO_CANDIDATES_ALL_HISTORY'
            ELSE 'SOURCE_CANDIDATES_PRESENT' END AS readiness
FROM organizations o
CROSS JOIN (VALUES ('E01'), ('E02'), ('E03'), ('E04')) k(metric)
LEFT JOIN candidates c ON c.organization_id = o.id AND c.metric = k.metric
ORDER BY organization_code, k.metric;

-- Reproducible profiling windows; do not shift timestamps or compute final KPIs here.
SELECT 'HISTORICAL_BASELINE' AS window_name,
       '2026-08-31T17:00:00Z'::timestamptz AS period_start,
       '2026-09-30T17:00:00Z'::timestamptz AS period_end,
       '2026-09-30T17:00:00Z'::timestamptz AS as_of
UNION ALL
SELECT 'W13_OBSERVED_MESSAGE_RANGE', min(occurred_at),
       max(occurred_at) + interval '1 microsecond', max(occurred_at)
FROM conversation_messages;

ROLLBACK;
\echo W12_W13_PROFILE_EXECUTION_COMPLETE
