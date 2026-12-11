"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { can } from "@/config/navigation";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DateInput } from "@/components/ui/DateInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { StatusPill } from "@/components/ui/StatusPill";
import { TextField } from "@/components/ui/TextField";
import { useModal } from "@/components/ui/use-modal";
import { formatInstantAsDdMmYyyyHhMm, parseDdMmYyyy } from "@/lib/date-format";
import {
  AUDIT_ACTOR_TYPE_LABELS,
  adminErrorMessage,
  adminKey,
  auditActionLabel,
  auditEntityLabel,
  auditResultLabel,
  auditResultTone,
  getAuditLogs,
  getUsers,
  safeAuditEntries,
  type AuditEvent,
} from "@/lib/admin";

const ENTITY_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "INTERACTION", label: "Tương tác" },
  { value: "CRM_TASK", label: "Nhiệm vụ" },
];

function shortId(id: string | null): string {
  if (!id) return "—";
  return id.length > 10 ? `${id.slice(0, 8)}…` : id;
}

function AuditDetailDialog({
  event,
  actorName,
  onClose,
}: {
  event: AuditEvent | null;
  actorName: string;
  onClose: () => void;
}) {
  const id = useId();
  const modal = useModal(Boolean(event), onClose);
  const metaEntries = safeAuditEntries(event?.safeMetadata);
  const changedKeys = useMemo(() => {
    if (!event) return [];
    const keys = new Set<string>([
      ...Object.keys(event.beforeData ?? {}),
      ...Object.keys(event.afterData ?? {}),
    ]);
    return [...keys];
  }, [event]);

  return (
    <dialog {...modal} className="dialog admin-dialog" aria-modal="true" aria-labelledby={id}>
      <h2 id={id}>Chi tiết nhật ký</h2>
      {event && (
        <div className="admin-form">
          <dl className="admin-detail-grid">
            <div>
              <dt>Thời điểm</dt>
              <dd>{formatInstantAsDdMmYyyyHhMm(event.occurredAt)}</dd>
            </div>
            <div>
              <dt>Người thực hiện</dt>
              <dd>{actorName}</dd>
            </div>
            <div>
              <dt>Hành động</dt>
              <dd>{auditActionLabel(event.action)}</dd>
            </div>
            <div>
              <dt>Kết quả</dt>
              <dd>
                <StatusPill tone={auditResultTone(event.result)}>
                  {auditResultLabel(event.result)}
                </StatusPill>
              </dd>
            </div>
            <div>
              <dt>Đối tượng</dt>
              <dd>{auditEntityLabel(event.entityType)}</dd>
            </div>
            <div>
              <dt>Mã đối tượng</dt>
              <dd className="admin-code">{event.entityId}</dd>
            </div>
          </dl>

          {changedKeys.length > 0 && (
            <div>
              <strong style={{ display: "block", marginBottom: "var(--space-1)", fontSize: "var(--font-small)" }}>
                Trường ghi nhận thay đổi
              </strong>
              <div className="admin-pill-row">
                {changedKeys.map(key => (
                  <Badge key={key}>{key}</Badge>
                ))}
              </div>
            </div>
          )}

          {metaEntries.length > 0 && (
            <div>
              <strong style={{ display: "block", marginBottom: "var(--space-1)", fontSize: "var(--font-small)" }}>
                Thông tin bổ sung (an toàn)
              </strong>
              <dl className="admin-detail-grid">
                {metaEntries.map(([key, value]) => (
                  <div key={key}>
                    <dt className="admin-code">{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <p className="helper" style={{ margin: 0 }}>
            Nhật ký chỉ hiển thị siêu dữ liệu an toàn; không lưu hay hiển thị nội dung nhạy cảm.
          </p>

          <footer className="dialog-actions">
            <Button variant="secondary" data-autofocus onClick={onClose}>
              Đóng
            </Button>
          </footer>
        </div>
      )}
    </dialog>
  );
}

export function AuditLogViewer() {
  const { user } = useSession();
  const canReadAudit = can(user.permissions, "audit.read");
  const canReadUsers = can(user.permissions, ["identity.user.read", "identity.user.manage"]);

  const [page, setPage] = useState(0);
  const [entityType, setEntityType] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [actorUserId, setActorUserId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);

  const dateValidationError = useMemo(() => {
    const parsedFrom = fromDate.trim() ? parseDdMmYyyy(fromDate.trim()) : null;
    const parsedTo = toDate.trim() ? parseDdMmYyyy(toDate.trim()) : null;
    if (fromDate.trim() && !parsedFrom) return "Ngày bắt đầu chưa đúng định dạng dd/MM/yyyy.";
    if (toDate.trim() && !parsedTo) return "Ngày kết thúc chưa đúng định dạng dd/MM/yyyy.";
    if (parsedFrom && parsedTo && parsedFrom > parsedTo) return "Ngày bắt đầu không được lớn hơn ngày kết thúc.";
    return null;
  }, [fromDate, toDate]);

  const usersQuery = useQuery({
    queryKey: [...adminKey("users-lookup", user)],
    enabled: canReadAudit && canReadUsers,
    queryFn: () => getUsers(new URLSearchParams({ page: "0", size: "100" })),
  });

  const users = useMemo(() => usersQuery.data?.items ?? [], [usersQuery.data?.items]);
  const userNameById = useMemo(
    () => new Map(users.map(item => [item.id, item.fullName])),
    [users],
  );

  const auditQuery = useQuery({
    queryKey: [...adminKey("audit", user), page, entityType, actionFilter.trim(), actorUserId, fromDate, toDate],
    enabled: canReadAudit && !dateValidationError,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), size: "20" });
      if (entityType) params.set("entityType", entityType);
      if (actionFilter.trim()) params.set("action", actionFilter.trim());
      if (actorUserId) params.set("actorUserId", actorUserId);
      const parsedFrom = fromDate.trim() ? parseDdMmYyyy(fromDate.trim()) : null;
      const parsedTo = toDate.trim() ? parseDdMmYyyy(toDate.trim()) : null;
      if (parsedFrom) params.set("occurredFrom", `${parsedFrom}T00:00:00Z`);
      if (parsedTo) params.set("occurredTo", `${parsedTo}T23:59:59Z`);
      return getAuditLogs(params);
    },
  });

  if (!canReadAudit) {
    return (
      <EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">
        Tài khoản hiện tại không có quyền xem nhật ký hệ thống.
      </EmptyState>
    );
  }

  function resolveActor(event: AuditEvent): string {
    if (event.actorUserId) {
      const name = userNameById.get(event.actorUserId);
      if (name) return name;
      return `${AUDIT_ACTOR_TYPE_LABELS[event.actorType] ?? event.actorType} (${shortId(event.actorUserId)})`;
    }
    return AUDIT_ACTOR_TYPE_LABELS[event.actorType] ?? event.actorType;
  }

  function clearFilters() {
    setEntityType("");
    setActionFilter("");
    setActorUserId("");
    setFromDate("");
    setToDate("");
    setPage(0);
  }

  const items = auditQuery.data?.items ?? [];
  const totalPages = Math.max(1, auditQuery.data?.totalPages ?? 1);
  const totalItems = auditQuery.data?.totalItems ?? 0;

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="Quản trị"
        title="Nhật ký hệ thống"
        description={`Tra cứu nhật ký thao tác chỉ đọc trong phạm vi quyền của bạn tại ${user.organization.name}.`}
      />

      <PanelCard id="admin-audit-panel" title="Danh sách sự kiện nhật ký" note={`${totalItems} bản ghi`}>
        <div className="admin-toolbar">
          <SegmentedTabs
            label="Lọc theo loại đối tượng"
            options={ENTITY_OPTIONS}
            value={entityType}
            onChange={value => {
              setEntityType(value);
              setPage(0);
            }}
          />
          <TextField
            id="audit-action-filter"
            label="Hành động"
            placeholder="Ví dụ: CREATE, UPDATE…"
            value={actionFilter}
            onChange={event => {
              setActionFilter(event.target.value);
              setPage(0);
            }}
          />
          {users.length > 0 && (
            <div className="field">
              <label htmlFor="audit-actor-filter">Người thực hiện</label>
              <select
                id="audit-actor-filter"
                className="input"
                value={actorUserId}
                onChange={event => {
                  setActorUserId(event.target.value);
                  setPage(0);
                }}
              >
                <option value="">Tất cả người dùng</option>
                {users.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="audit-from-date">Từ ngày</label>
            <DateInput
              id="audit-from-date"
              value={fromDate}
              onChange={value => {
                setFromDate(value);
                setPage(0);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="audit-to-date">Đến ngày</label>
            <DateInput
              id="audit-to-date"
              value={toDate}
              onChange={value => {
                setToDate(value);
                setPage(0);
              }}
            />
          </div>
          <Button type="button" variant="secondary" onClick={clearFilters}>
            Xóa bộ lọc
          </Button>
        </div>

        {dateValidationError && (
          <div style={{ marginTop: "var(--space-3)" }}>
            <Alert tone="danger">{dateValidationError}</Alert>
          </div>
        )}

        {auditQuery.isPending ? (
          <p role="status" className="helper" style={{ marginTop: "var(--space-4)" }}>
            Đang tải nhật ký hệ thống…
          </p>
        ) : auditQuery.isError ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <ErrorState
              inline
              message={adminErrorMessage(auditQuery.error, "Không thể tải nhật ký hệ thống.")}
              reset={() => void auditQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <EmptyState title="Chưa có bản ghi nhật ký phù hợp">
              Thử mở rộng khoảng thời gian hoặc xóa bộ lọc đang áp dụng.
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="offering-table-scroll" style={{ marginTop: "var(--space-4)" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Thời điểm</th>
                    <th scope="col">Người thực hiện</th>
                    <th scope="col">Hành động</th>
                    <th scope="col">Đối tượng</th>
                    <th scope="col">Kết quả</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {formatInstantAsDdMmYyyyHhMm(item.occurredAt)}
                      </td>
                      <td>{resolveActor(item)}</td>
                      <td>
                        <Badge>{auditActionLabel(item.action)}</Badge>
                      </td>
                      <td>
                        <div>{auditEntityLabel(item.entityType)}</div>
                        <div className="admin-code">{shortId(item.entityId)}</div>
                      </td>
                      <td>
                        <StatusPill tone={auditResultTone(item.result)}>
                          {auditResultLabel(item.result)}
                        </StatusPill>
                      </td>
                      <td className="cell-actions">
                        <Button variant="secondary" className="button-sm" onClick={() => setSelectedEvent(item)}>
                          Chi tiết
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-pagination">
              <span className="helper">
                Trang {page + 1} / {totalPages} (tổng {totalItems} bản ghi)
              </span>
              <div className="admin-actions">
                <Button
                  variant="secondary"
                  disabled={page <= 0}
                  onClick={() => setPage(current => Math.max(0, current - 1))}
                >
                  Trang trước
                </Button>
                <Button
                  variant="secondary"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage(current => current + 1)}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          </>
        )}
      </PanelCard>

      <AuditDetailDialog
        event={selectedEvent}
        actorName={selectedEvent ? resolveActor(selectedEvent) : ""}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
}
