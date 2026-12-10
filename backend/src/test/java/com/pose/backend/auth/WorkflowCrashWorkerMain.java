package com.pose.backend.auth;

import com.pose.workflow.jdbc.JdbcWorkflowProcessor;
import com.pose.workflow.jdbc.WorkflowTaskTemplate;
import com.pose.workflow.jdbc.WorkflowTransactionRunner;
import org.postgresql.ds.PGSimpleDataSource;

import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/** Test-only worker entry point used to exercise recovery after terminating a worker JVM mid-transaction. */
public final class WorkflowCrashWorkerMain {
    static final String READY_MARKER_PREFIX = "IN_TRANSACTION pid=";

    private WorkflowCrashWorkerMain() {}

    public static void main(String[] args) {
        try {
            System.out.println("WORKER_STARTING");
            System.out.flush();

            PGSimpleDataSource dataSource = new PGSimpleDataSource();
            dataSource.setURL(required("POSE_DATABASE_URL"));
            dataSource.setUser(required("POSE_DATABASE_USERNAME"));
            dataSource.setPassword(System.getenv().getOrDefault("POSE_DATABASE_PASSWORD", ""));
            dataSource.setApplicationName("w08-crash-worker");

            String clockEnv = System.getenv("POSE_WORKER_CLOCK_INSTANT");
            Clock clock = (clockEnv != null && !clockEnv.isBlank())
                    ? Clock.fixed(Instant.parse(clockEnv), ZoneOffset.UTC)
                    : Clock.systemUTC();
            AtomicBoolean enteredTransaction = new AtomicBoolean(false);

            WorkflowTransactionRunner transactions = new WorkflowTransactionRunner() {
                @Override
                public <T> T execute(Work<T> work) {
                    try (var connection = dataSource.getConnection()) {
                        connection.setAutoCommit(false);
                        try {
                            T result = work.run(connection);
                            connection.commit();
                            return result;
                        } catch (java.sql.SQLException | RuntimeException failure) {
                            try { connection.rollback(); } catch (java.sql.SQLException ignored) { }
                            throw new IllegalStateException("Workflow transaction failed", failure);
                        }
                    } catch (java.sql.SQLException failure) {
                        throw new IllegalStateException("Unable to open workflow transaction", failure);
                    }
                }
            };
            JdbcWorkflowProcessor processor = new JdbcWorkflowProcessor(
                    transactions,
                    (connection, organizationId, outboxId) -> {
                        try (PreparedStatement query = connection.prepareStatement(
                                "SELECT CAST(payload->>'qualifiedByUserId' AS uuid) FROM outbox_events WHERE organization_id=? AND id=?")) {
                            query.setObject(1, organizationId);
                            query.setObject(2, outboxId);
                            try (var row = query.executeQuery()) {
                                return row.next() ? row.getObject(1, UUID.class) : null;
                            }
                        }
                    },
                    (event, now) -> new WorkflowTaskTemplate.Details(
                            "W08 crash recovery check", null, "MEDIUM", now.plus(1, ChronoUnit.DAYS)),
                    (connection, organizationId, outboxId, executionId, taskId) -> {
                        String after = "{\"outboxId\":\"" + outboxId + "\",\"executionId\":\"" + executionId + "\"}";
                        try (PreparedStatement insert = connection.prepareStatement("""
                                INSERT INTO audit_logs(id,organization_id,actor_user_id,actor_type,actor_system_key,
                                    action,entity_type,entity_id,before_data,after_data,safe_metadata,result,occurred_at)
                                VALUES (?,?,NULL,'SYSTEM','workflow-lead-qualified','TASK_CREATED','CRM_TASK',?,
                                    CAST('{}' AS jsonb),CAST(? AS jsonb),CAST('{}' AS jsonb),'SUCCESS',?)
                                """)) {
                            insert.setObject(1, UUID.randomUUID());
                            insert.setObject(2, organizationId);
                            insert.setObject(3, taskId);
                            insert.setString(4, after);
                            insert.setTimestamp(5, Timestamp.from(clock.instant()));
                            insert.executeUpdate();
                        }
                        int backendPid;
                        try (PreparedStatement pidQuery = connection.prepareStatement("SELECT pg_backend_pid()");
                             var row = pidQuery.executeQuery()) {
                            row.next();
                            backendPid = row.getInt(1);
                        }
                        enteredTransaction.set(true);
                        System.out.println(READY_MARKER_PREFIX + backendPid + " taskId=" + taskId);
                        System.out.flush();
                        try {
                            // Hold the uncommitted transaction open until the parent test forcibly kills this JVM.
                            new CountDownLatch(1).await(5, TimeUnit.MINUTES);
                        } catch (InterruptedException interrupted) {
                            Thread.currentThread().interrupt();
                        }
                        throw new IllegalStateException("Worker JVM was not terminated while holding uncommitted transaction");
                    },
                    clock,
                    3);
            int processed = processor.processPendingBatch(10);
            if (!enteredTransaction.get()) {
                System.err.println("WORKER_EXITED_WITHOUT_TRANSACTION processed=" + processed + " clock=" + clock.instant());
                logDiagnostics(dataSource);
                System.err.flush();
                System.exit(3);
            }
        } catch (Throwable failure) {
            failure.printStackTrace(System.err);
            System.err.flush();
            System.exit(2);
        }
    }

    private static void logDiagnostics(PGSimpleDataSource dataSource) {
        try (var connection = dataSource.getConnection()) {
            StringBuilder outboxSummary = new StringBuilder();
            try (PreparedStatement ps = connection.prepareStatement(
                    "SELECT event_type, delivery_status, count(*), max(last_error) FROM outbox_events GROUP BY event_type, delivery_status ORDER BY event_type, delivery_status");
                 var rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (!outboxSummary.isEmpty()) outboxSummary.append("; ");
                    outboxSummary.append(rs.getString(1)).append('/')
                            .append(rs.getString(2)).append('=').append(rs.getInt(3));
                    if (rs.getString(4) != null) outboxSummary.append(" lastError=").append(rs.getString(4));
                }
            }
            int locks = 0;
            try (PreparedStatement ps = connection.prepareStatement(
                    "SELECT count(*) FROM pg_locks WHERE relation = 'outbox_events'::regclass AND granted");
                 var rs = ps.executeQuery()) {
                if (rs.next()) locks = rs.getInt(1);
            }
            System.err.println("DIAGNOSTICS outbox=[" + outboxSummary + "] outboxLocks=" + locks);
        } catch (Exception ignored) {
            // Best-effort diagnostics only.
        }
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) throw new IllegalStateException("Missing " + name);
        return value;
    }
}
