"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { can } from "@/config/navigation";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import { PasswordField } from "@/components/ui/PasswordField";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { StatusPill } from "@/components/ui/StatusPill";
import { TextField } from "@/components/ui/TextField";
import { useModal } from "@/components/ui/use-modal";
import { ApiError } from "@/lib/api/client";
import {
  adminErrorMessage,
  adminKey,
  createUser,
  getRoles,
  getTeams,
  getUsers,
  roleDisplayName,
  updateUser,
  updateUserRoles,
  userStatusLabel,
  userStatusTone,
  type AdminUser,
  type RoleSummary,
  type TeamSummary,
} from "@/lib/admin";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "INACTIVE", label: "Tạm khóa" },
  { value: "ARCHIVED", label: "Lưu trữ" },
];

type FieldErrors = Record<string, string>;

function extractFieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || !error.fieldErrors) return {};
  const map: FieldErrors = {};
  for (const item of error.fieldErrors) {
    if (item.field && item.message && !map[item.field]) {
      map[item.field] = item.message;
    }
  }
  return map;
}

function ModalFrame({
  open,
  onClose,
  title,
  busy = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  busy?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  const modal = useModal(open, () => {
    if (!busy) onClose();
  });
  return (
    <dialog {...modal} className="dialog admin-dialog" aria-modal="true" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}

export function UserManagement() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  const canRead = can(user.permissions, "identity.user.manage");
  const canManageUsers = canRead;
  const canManageRoles = can(user.permissions, "identity.role.manage");
  const canCreateUsers = canManageUsers && canManageRoles;

  const [page, setPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const [detailUser, setDetailUser] = useState<AdminUser | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [roleUser, setRoleUser] = useState<AdminUser | null>(null);

  // Create form state
  const [createEmail, setCreateEmail] = useState("");
  const [createFullName, setCreateFullName] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRoles, setCreateRoles] = useState<string[]>([]);
  const [createTeams, setCreateTeams] = useState<string[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFieldErrors, setCreateFieldErrors] = useState<FieldErrors>({});

  // Edit form state
  const [editFullName, setEditFullName] = useState("");
  const [editStatus, setEditStatus] = useState("ACTIVE");
  const [editError, setEditError] = useState<string | null>(null);
  const [editFieldErrors, setEditFieldErrors] = useState<FieldErrors>({});
  const [confirmEditOpen, setConfirmEditOpen] = useState(false);

  // Role assignment state
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [confirmRoleOpen, setConfirmRoleOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const usersQuery = useQuery({
    queryKey: [...adminKey("users", user), page, debouncedSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), size: "20" });
      if (debouncedSearch) params.set("search", debouncedSearch);
      return getUsers(params);
    },
  });

  const rolesQuery = useQuery({
    queryKey: adminKey("roles", user),
    enabled: canRead,
    queryFn: getRoles,
  });

  const teamsQuery = useQuery({
    queryKey: adminKey("teams", user),
    enabled: canRead,
    queryFn: getTeams,
  });

  const rolesCatalog: RoleSummary[] = rolesQuery.data ?? [];
  const teamsCatalog: TeamSummary[] = useMemo(() => teamsQuery.data?.items ?? [], [teamsQuery.data?.items]);
  const teamNameById = useMemo(
    () => new Map(teamsCatalog.map(team => [team.id, team.name])),
    [teamsCatalog],
  );

  const visibleItems = useMemo(() => {
    const items = usersQuery.data?.items ?? [];
    return items.filter(item => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (roleFilter && !item.roles.includes(roleFilter)) return false;
      return true;
    });
  }, [usersQuery.data?.items, statusFilter, roleFilter]);

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: created => {
      setCreateOpen(false);
      setCreateEmail("");
      setCreateFullName("");
      setCreatePassword("");
      setCreateRoles([]);
      setCreateTeams([]);
      setCreateError(null);
      setCreateFieldErrors({});
      setNotice(`Đã tạo tài khoản ${created.fullName} (${created.email}).`);
      void queryClient.invalidateQueries({ queryKey: adminKey("users", user) });
    },
    onError: error => {
      setCreateFieldErrors(extractFieldErrors(error));
      setCreateError(adminErrorMessage(error, "Không thể tạo người dùng mới."));
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { fullName?: string; status?: string } }) =>
      updateUser(id, payload),
    onSuccess: updated => {
      setConfirmEditOpen(false);
      setEditUser(null);
      setEditError(null);
      setEditFieldErrors({});
      setNotice(`Đã cập nhật thông tin của ${updated.fullName}.`);
      void queryClient.invalidateQueries({ queryKey: adminKey("users", user) });
    },
    onError: error => {
      setConfirmEditOpen(false);
      setEditFieldErrors(extractFieldErrors(error));
      setEditError(adminErrorMessage(error, "Không thể cập nhật người dùng."));
    },
  });

  const rolesMutation = useMutation({
    mutationFn: ({ id, roleCodes }: { id: string; roleCodes: string[] }) => updateUserRoles(id, roleCodes),
    onSuccess: updated => {
      setConfirmRoleOpen(false);
      setRoleUser(null);
      setRoleError(null);
      setNotice(`Đã cập nhật vai trò cho ${updated.fullName}.`);
      void queryClient.invalidateQueries({ queryKey: adminKey("users", user) });
    },
    onError: error => {
      setConfirmRoleOpen(false);
      setRoleError(adminErrorMessage(error, "Không thể cập nhật vai trò."));
    },
  });

  if (!canRead) {
    return (
      <EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">
        Tài khoản hiện tại không có quyền xem danh sách người dùng của tổ chức.
      </EmptyState>
    );
  }

  function openCreateModal() {
    setCreateEmail("");
    setCreateFullName("");
    setCreatePassword("");
    setCreateRoles([]);
    setCreateTeams([]);
    setCreateError(null);
    setCreateFieldErrors({});
    setCreateOpen(true);
  }

  function openEditModal(target: AdminUser) {
    setEditUser(target);
    setEditFullName(target.fullName);
    setEditStatus(target.status);
    setEditError(null);
    setEditFieldErrors({});
  }

  function openRoleModal(target: AdminUser) {
    setRoleUser(target);
    setSelectedRoles([...target.roles]);
    setRoleError(null);
  }

  function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    const errors: FieldErrors = {};
    if (!createFullName.trim()) errors.fullName = "Vui lòng nhập họ và tên.";
    if (!createEmail.trim()) errors.email = "Vui lòng nhập địa chỉ email.";
    if (createPassword.length < 12) errors.initialPassword = "Mật khẩu khởi tạo cần ít nhất 12 ký tự.";
    if (createRoles.length === 0) errors.roleCodes = "Vui lòng chọn ít nhất một vai trò.";
    if (Object.keys(errors).length > 0) {
      setCreateFieldErrors(errors);
      setCreateError("Vui lòng kiểm tra lại các trường thông tin.");
      return;
    }
    setCreateFieldErrors({});
    setCreateError(null);
    createMutation.mutate({
      email: createEmail.trim(),
      fullName: createFullName.trim(),
      initialPassword: createPassword,
      roleCodes: createRoles,
      teamIds: createTeams,
    });
  }

  function submitEditNow() {
    if (!editUser) return;
    const isSelf = editUser.id === user.id;
    const payload: { fullName?: string; status?: string } = { fullName: editFullName.trim() };
    if (!isSelf) payload.status = editStatus;
    editMutation.mutate({ id: editUser.id, payload });
  }

  function handleEditSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!editUser) return;
    if (!editFullName.trim()) {
      setEditFieldErrors({ fullName: "Vui lòng nhập họ và tên." });
      setEditError("Họ và tên không được để trống.");
      return;
    }
    setEditFieldErrors({});
    setEditError(null);
    const isSelf = editUser.id === user.id;
    if (!isSelf && editStatus !== editUser.status && (editStatus === "INACTIVE" || editStatus === "ARCHIVED")) {
      setConfirmEditOpen(true);
      return;
    }
    submitEditNow();
  }

  function handleRolesSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!roleUser) return;
    if (selectedRoles.length === 0) {
      setRoleError("Người dùng cần có ít nhất một vai trò.");
      return;
    }
    setRoleError(null);
    setConfirmRoleOpen(true);
  }

  function toggleValue(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter(item => item !== value) : [...list, value];
  }

  const totalPages = Math.max(1, usersQuery.data?.totalPages ?? 1);
  const totalItems = usersQuery.data?.totalItems ?? 0;

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="Quản trị"
        title="Người dùng"
        description={`Quản lý tài khoản và phân vai trò trong tổ chức ${user.organization.name}.`}
        actions={
          canCreateUsers ? (
            <Button onClick={openCreateModal}>Thêm người dùng</Button>
          ) : undefined
        }
      />

      {notice && <Alert tone="info">{notice}</Alert>}

      <PanelCard id="admin-users-panel" title="Danh sách người dùng" note={`${totalItems} tài khoản`}>
        <div className="admin-toolbar">
          <TextField
            id="admin-user-search"
            label="Tìm kiếm"
            placeholder="Nhập tên hoặc email…"
            value={searchInput}
            onChange={event => setSearchInput(event.target.value)}
          />
          <div className="field">
            <label htmlFor="admin-user-role-filter">Vai trò</label>
            <select
              id="admin-user-role-filter"
              className="input"
              value={roleFilter}
              onChange={event => setRoleFilter(event.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              {rolesCatalog.map(role => (
                <option key={role.code} value={role.code}>
                  {roleDisplayName(role.code, rolesCatalog)}
                </option>
              ))}
            </select>
          </div>
          <SegmentedTabs
            label="Lọc theo trạng thái người dùng"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </div>

        {usersQuery.isPending ? (
          <p role="status" className="helper" style={{ marginTop: "var(--space-4)" }}>
            Đang tải danh sách người dùng…
          </p>
        ) : usersQuery.isError ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <ErrorState
              inline
              message={adminErrorMessage(usersQuery.error, "Không thể tải danh sách người dùng.")}
              reset={() => void usersQuery.refetch()}
            />
          </div>
        ) : visibleItems.length === 0 ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <EmptyState title="Không tìm thấy người dùng phù hợp">
              Thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái, vai trò.
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="offering-table-scroll" style={{ marginTop: "var(--space-4)" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Người dùng</th>
                    <th scope="col">Vai trò</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" className="cell-num">Nhóm</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map(item => {
                    const isSelf = item.id === user.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-user-cell">
                            <Avatar name={item.fullName} decorative />
                            <div className="admin-user-meta">
                              <strong>
                                {item.fullName}
                                {isSelf ? " (Bạn)" : ""}
                              </strong>
                              <span>{item.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="admin-pill-row">
                            {item.roles.map(code => (
                              <Badge key={code}>{roleDisplayName(code, rolesCatalog)}</Badge>
                            ))}
                          </div>
                        </td>
                        <td>
                          <StatusPill tone={userStatusTone(item.status)}>
                            {userStatusLabel(item.status)}
                          </StatusPill>
                        </td>
                        <td className="cell-num">{item.teamIds.length}</td>
                        <td className="cell-actions">
                          <div className="admin-actions">
                            <Button variant="secondary" className="button-sm" onClick={() => setDetailUser(item)}>
                              Chi tiết
                            </Button>
                            {canManageUsers && (
                              <Button variant="secondary" className="button-sm" onClick={() => openEditModal(item)}>
                                Chỉnh sửa
                              </Button>
                            )}
                            {canManageRoles && !isSelf && (
                              <Button variant="secondary" className="button-sm" onClick={() => openRoleModal(item)}>
                                Gán vai trò
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="admin-pagination">
              <span className="helper">
                Trang {page + 1} / {totalPages} (tổng {totalItems} tài khoản)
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

      {/* Detail modal */}
      <ModalFrame
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title={detailUser ? `Chi tiết người dùng: ${detailUser.fullName}` : "Chi tiết người dùng"}
      >
        {detailUser && (
          <div className="admin-form">
            <dl className="admin-detail-grid">
              <div>
                <dt>Họ và tên</dt>
                <dd>{detailUser.fullName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{detailUser.email}</dd>
              </div>
              <div>
                <dt>Trạng thái</dt>
                <dd>
                  <StatusPill tone={userStatusTone(detailUser.status)}>
                    {userStatusLabel(detailUser.status)}
                  </StatusPill>
                </dd>
              </div>
              <div>
                <dt>Vai trò</dt>
                <dd className="admin-pill-row">
                  {detailUser.roles.map(code => (
                    <Badge key={code}>{roleDisplayName(code, rolesCatalog)}</Badge>
                  ))}
                </dd>
              </div>
              <div>
                <dt>Nhóm tham gia</dt>
                <dd>
                  {detailUser.teamIds.length === 0
                    ? "Chưa thuộc nhóm nào"
                    : detailUser.teamIds.map(id => teamNameById.get(id) ?? id).join(", ")}
                </dd>
              </div>
              <div>
                <dt>Số quyền hiệu lực</dt>
                <dd>{detailUser.permissions.length} quyền</dd>
              </div>
            </dl>
            <footer className="dialog-actions">
              <Button variant="secondary" data-autofocus onClick={() => setDetailUser(null)}>
                Đóng
              </Button>
            </footer>
          </div>
        )}
      </ModalFrame>

      {/* Create modal */}
      <ModalFrame
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Thêm người dùng mới"
        busy={createMutation.isPending}
      >
        <form className="admin-form" onSubmit={handleCreateSubmit} noValidate>
          {createError && <Alert tone="danger">{createError}</Alert>}
          <TextField
            id="create-user-fullname"
            label="Họ và tên"
            required
            data-autofocus
            value={createFullName}
            onChange={event => setCreateFullName(event.target.value)}
            aria-invalid={Boolean(createFieldErrors.fullName) || undefined}
            helper={createFieldErrors.fullName}
          />
          <TextField
            id="create-user-email"
            label="Email đăng nhập"
            type="email"
            required
            value={createEmail}
            onChange={event => setCreateEmail(event.target.value)}
            aria-invalid={Boolean(createFieldErrors.email) || undefined}
            helper={createFieldErrors.email}
          />
          <div>
            <PasswordField
              id="create-user-password"
              label="Mật khẩu khởi tạo"
              required
              autoComplete="new-password"
              value={createPassword}
              onChange={event => setCreatePassword(event.target.value)}
              aria-invalid={Boolean(createFieldErrors.initialPassword) || undefined}
            />
            <p className="helper">
              {createFieldErrors.initialPassword ?? "Từ 12 đến 72 ký tự; người dùng nên đổi sau khi đăng nhập."}
            </p>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 600, marginBottom: "var(--space-2)" }}>Vai trò</legend>
            <div className="admin-checkbox-grid">
              {rolesCatalog.map(role => (
                <label key={role.code} className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={createRoles.includes(role.code)}
                    onChange={() => setCreateRoles(prev => toggleValue(prev, role.code))}
                  />
                  <span>{roleDisplayName(role.code, rolesCatalog)}</span>
                </label>
              ))}
            </div>
            {createFieldErrors.roleCodes && <p className="helper">{createFieldErrors.roleCodes}</p>}
          </fieldset>
          {teamsCatalog.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 600, marginBottom: "var(--space-2)" }}>Nhóm (tùy chọn)</legend>
              <div className="admin-checkbox-grid">
                {teamsCatalog.map(team => (
                  <label key={team.id} className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={createTeams.includes(team.id)}
                      onChange={() => setCreateTeams(prev => toggleValue(prev, team.id))}
                    />
                    <span>{team.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <footer className="dialog-actions">
            <Button
              type="button"
              variant="secondary"
              disabled={createMutation.isPending}
              onClick={() => setCreateOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" busy={createMutation.isPending}>
              {createMutation.isPending ? "Đang tạo…" : "Tạo tài khoản"}
            </Button>
          </footer>
        </form>
      </ModalFrame>

      {/* Edit modal */}
      <ModalFrame
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title={editUser ? `Chỉnh sửa: ${editUser.fullName}` : "Chỉnh sửa người dùng"}
        busy={editMutation.isPending}
      >
        {editUser && (
          <form className="admin-form" onSubmit={handleEditSubmit} noValidate>
            {editError && <Alert tone="danger">{editError}</Alert>}
            <TextField
              id="edit-user-fullname"
              label="Họ và tên"
              required
              data-autofocus
              value={editFullName}
              onChange={event => setEditFullName(event.target.value)}
              aria-invalid={Boolean(editFieldErrors.fullName) || undefined}
              helper={editFieldErrors.fullName}
            />
            <div className="field">
              <label htmlFor="edit-user-status">Trạng thái tài khoản</label>
              <select
                id="edit-user-status"
                className="input"
                value={editStatus}
                disabled={editUser.id === user.id}
                onChange={event => setEditStatus(event.target.value)}
              >
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Tạm khóa</option>
                <option value="ARCHIVED">Lưu trữ</option>
              </select>
              {editUser.id === user.id && (
                <p className="helper">Không thể tự đổi trạng thái của tài khoản đang đăng nhập.</p>
              )}
            </div>
            <footer className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={editMutation.isPending}
                onClick={() => setEditUser(null)}
              >
                Hủy
              </Button>
              <Button type="submit" busy={editMutation.isPending}>
                {editMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            </footer>
          </form>
        )}
      </ModalFrame>

      {/* Assign roles modal */}
      <ModalFrame
        open={Boolean(roleUser)}
        onClose={() => setRoleUser(null)}
        title={roleUser ? `Gán vai trò: ${roleUser.fullName}` : "Gán vai trò"}
        busy={rolesMutation.isPending}
      >
        {roleUser && (
          <form className="admin-form" onSubmit={handleRolesSubmit} noValidate>
            {roleError && <Alert tone="danger">{roleError}</Alert>}
            <p className="helper" style={{ margin: 0 }}>
              Thay đổi vai trò sẽ áp dụng ngay ở lần xác thực kế tiếp của tài khoản {roleUser.email}.
            </p>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 600, marginBottom: "var(--space-2)" }}>Chọn vai trò</legend>
              <div className="admin-checkbox-grid">
                {rolesCatalog.map(role => (
                  <label key={role.code} className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(role.code)}
                      onChange={() => setSelectedRoles(prev => toggleValue(prev, role.code))}
                    />
                    <span>{roleDisplayName(role.code, rolesCatalog)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <footer className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                data-autofocus
                disabled={rolesMutation.isPending}
                onClick={() => setRoleUser(null)}
              >
                Hủy
              </Button>
              <Button type="submit" busy={rolesMutation.isPending}>
                Tiếp tục xác nhận
              </Button>
            </footer>
          </form>
        )}
      </ModalFrame>

      {/* Confirm status change */}
      <Dialog
        open={confirmEditOpen}
        onClose={() => setConfirmEditOpen(false)}
        onConfirm={submitEditNow}
        busy={editMutation.isPending}
        title="Xác nhận thay đổi trạng thái tài khoản"
        description={
          editUser
            ? `Bạn chắc chắn muốn chuyển tài khoản ${editUser.fullName} sang trạng thái "${userStatusLabel(editStatus)}"? Tài khoản sẽ không thể đăng nhập.`
            : ""
        }
        confirmLabel="Xác nhận thay đổi"
        busyLabel="Đang cập nhật…"
        confirmVariant="danger"
      />

      {/* Confirm role change */}
      <Dialog
        open={confirmRoleOpen}
        onClose={() => setConfirmRoleOpen(false)}
        onConfirm={() => {
          if (roleUser) rolesMutation.mutate({ id: roleUser.id, roleCodes: selectedRoles });
        }}
        busy={rolesMutation.isPending}
        title="Xác nhận thay đổi vai trò"
        description={
          roleUser
            ? `Cập nhật vai trò của ${roleUser.fullName} thành: ${selectedRoles.map(code => roleDisplayName(code, rolesCatalog)).join(", ")}.`
            : ""
        }
        confirmLabel="Xác nhận gán vai trò"
        busyLabel="Đang lưu vai trò…"
        confirmVariant="primary"
      />
    </div>
  );
}
