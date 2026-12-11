"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { can } from "@/config/navigation";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import {
  adminErrorMessage,
  adminKey,
  getPermissions,
  getRolePermissions,
  getRoles,
  permissionGroupLabel,
  roleDisplayName,
  updateRolePermissions,
  type PermissionSummary,
} from "@/lib/admin";

const GROUP_ORDER = [
  "Danh tính & phân quyền",
  "Tổ chức & nhóm",
  "Sản phẩm & phân công",
  "CRM cốt lõi",
  "Hội thoại & kênh",
  "Trợ lý & quản trị AI",
  "Báo cáo, nhật ký & dữ liệu",
  "Khác",
];

export function RolePermissions() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const canManageRoles = can(user.permissions, "identity.role.manage");

  const [selectedRoleCode, setSelectedRoleCode] = useState<string>("");
  const [draftByRole, setDraftByRole] = useState<Record<string, string[] | undefined>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const rolesQuery = useQuery({
    queryKey: adminKey("roles", user),
    enabled: canManageRoles,
    queryFn: getRoles,
  });

  const permissionsQuery = useQuery({
    queryKey: adminKey("permissions", user),
    enabled: canManageRoles,
    queryFn: getPermissions,
  });

  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);
  const activeRoleCode = selectedRoleCode || roles[0]?.code || "";

  const rolePermsQuery = useQuery({
    queryKey: [...adminKey("role-permissions", user), activeRoleCode],
    enabled: canManageRoles && Boolean(activeRoleCode),
    queryFn: () => getRolePermissions(activeRoleCode),
  });

  const serverCodes = useMemo(() => rolePermsQuery.data ?? [], [rolePermsQuery.data]);
  const draftCodes = useMemo(
    () => draftByRole[activeRoleCode] ?? serverCodes,
    [draftByRole, activeRoleCode, serverCodes],
  );

  const groupedPermissions = useMemo(() => {
    const items = permissionsQuery.data ?? [];
    const groups = new Map<string, PermissionSummary[]>();
    for (const perm of items) {
      const label = permissionGroupLabel(perm.code);
      const list = groups.get(label) ?? [];
      list.push(perm);
      groups.set(label, list);
    }
    return GROUP_ORDER.filter(label => groups.has(label)).map(label => ({
      label,
      items: groups.get(label)!,
    }));
  }, [permissionsQuery.data]);

  const isOwnRole = Boolean(activeRoleCode) && user.roles.includes(activeRoleCode);
  const isDirty = useMemo(() => {
    if (draftCodes.length !== serverCodes.length) return true;
    const serverSet = new Set(serverCodes);
    return draftCodes.some(code => !serverSet.has(code));
  }, [draftCodes, serverCodes]);

  const diffSummary = useMemo(() => {
    const serverSet = new Set(serverCodes);
    const draftSet = new Set(draftCodes);
    const added = draftCodes.filter(code => !serverSet.has(code)).length;
    const removed = serverCodes.filter(code => !draftSet.has(code)).length;
    return { added, removed };
  }, [draftCodes, serverCodes]);

  const saveMutation = useMutation({
    mutationFn: ({ roleCode, permissionCodes }: { roleCode: string; permissionCodes: string[] }) =>
      updateRolePermissions(roleCode, permissionCodes),
    onSuccess: updated => {
      setConfirmOpen(false);
      setSaveError(null);
      setDraftByRole(prev => ({ ...prev, [activeRoleCode]: undefined }));
      queryClient.setQueryData([...adminKey("role-permissions", user), activeRoleCode], updated);
      setNotice(`Đã cập nhật quyền cho vai trò ${roleDisplayName(activeRoleCode, roles)}.`);
      void queryClient.invalidateQueries({ queryKey: [...adminKey("role-permissions", user), activeRoleCode] });
    },
    onError: error => {
      setConfirmOpen(false);
      setSaveError(adminErrorMessage(error, "Không thể cập nhật quyền cho vai trò."));
    },
  });

  if (!canManageRoles) {
    return (
      <EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">
        Tài khoản hiện tại không có quyền quản lý ma trận vai trò và quyền hạn.
      </EmptyState>
    );
  }

  function togglePermission(code: string) {
    if (isOwnRole) return;
    if (code === "identity.role.manage" && activeRoleCode !== "ADMIN") return;
    setDraftByRole(prev => {
      const current = prev[activeRoleCode] ?? serverCodes;
      const next = current.includes(code) ? current.filter(item => item !== code) : [...current, code];
      return { ...prev, [activeRoleCode]: next };
    });
  }

  const activeRoleName = activeRoleCode ? roleDisplayName(activeRoleCode, roles) : "";

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="Quản trị"
        title="Vai trò & quyền"
        description={`Xem và điều chỉnh ma trận quyền theo vai trò trong tổ chức ${user.organization.name}.`}
      />

      {notice && <Alert tone="info">{notice}</Alert>}
      {saveError && <Alert tone="danger">{saveError}</Alert>}

      {rolesQuery.isPending || permissionsQuery.isPending ? (
        <p role="status" className="helper">
          Đang tải danh sách vai trò và quyền…
        </p>
      ) : rolesQuery.isError || permissionsQuery.isError ? (
        <ErrorState
          inline
          message={adminErrorMessage(rolesQuery.error ?? permissionsQuery.error, "Không thể tải dữ liệu phân quyền.")}
          reset={() => {
            void rolesQuery.refetch();
            void permissionsQuery.refetch();
          }}
        />
      ) : roles.length === 0 ? (
        <EmptyState title="Chưa có vai trò nào">
          Tổ chức hiện chưa có vai trò nào được cấu hình.
        </EmptyState>
      ) : (
        <div className="admin-split">
          <PanelCard id="admin-roles-list" title="Danh sách vai trò" note={`${roles.length} vai trò`}>
            <ul className="admin-role-list">
              {roles.map(role => {
                const selected = role.code === activeRoleCode;
                const own = user.roles.includes(role.code);
                return (
                  <li key={role.code}>
                    <button
                      type="button"
                      className="admin-role-item"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedRoleCode(role.code);
                        setSaveError(null);
                        setNotice(null);
                      }}
                    >
                      <div>
                        <strong>{roleDisplayName(role.code, roles)}</strong>
                        <div className="admin-code">{role.code}</div>
                      </div>
                      {own && <Badge tone="info">Vai trò của bạn</Badge>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </PanelCard>

          <PanelCard
            id="admin-role-matrix"
            title={activeRoleName ? `Ma trận quyền: ${activeRoleName}` : "Ma trận quyền"}
            note={`${draftCodes.length} / ${(permissionsQuery.data ?? []).length} quyền`}
          >
            {isOwnRole && (
              <div style={{ marginBottom: "var(--space-3)" }}>
                <Alert tone="info">
                  Bạn đang giữ vai trò này nên chỉ có thể xem danh sách quyền, không thể tự chỉnh sửa.
                </Alert>
              </div>
            )}

            {rolePermsQuery.isPending ? (
              <p role="status" className="helper">
                Đang tải quyền của vai trò {activeRoleName}…
              </p>
            ) : rolePermsQuery.isError ? (
              <ErrorState
                inline
                message={adminErrorMessage(rolePermsQuery.error, "Không thể tải danh sách quyền của vai trò.")}
                reset={() => void rolePermsQuery.refetch()}
              />
            ) : (
              <div className="admin-form">
                {groupedPermissions.map(group => (
                  <section key={group.label} className="admin-perm-group" aria-label={group.label}>
                    <h3>{group.label}</h3>
                    <div className="admin-checkbox-grid">
                      {group.items.map(perm => {
                        const checked = draftCodes.includes(perm.code);
                        const lockedForNonAdmin = perm.code === "identity.role.manage" && activeRoleCode !== "ADMIN";
                        const disabled = isOwnRole || lockedForNonAdmin || saveMutation.isPending;
                        return (
                          <label key={perm.code} className="admin-checkbox">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={() => togglePermission(perm.code)}
                            />
                            <div>
                              <div className="admin-code">{perm.code}</div>
                              <div>{perm.description}</div>
                              {lockedForNonAdmin && (
                                <div className="helper">Chỉ áp dụng cho Quản trị viên.</div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                ))}

                {!isOwnRole && (
                  <div className="admin-actions" style={{ justifyContent: "flex-end", paddingTop: "var(--space-2)" }}>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!isDirty || saveMutation.isPending}
                      onClick={() => {
                        setDraftByRole(prev => ({ ...prev, [activeRoleCode]: undefined }));
                        setSaveError(null);
                      }}
                    >
                      Khôi phục
                    </Button>
                    <Button
                      type="button"
                      disabled={!isDirty || saveMutation.isPending}
                      busy={saveMutation.isPending}
                      onClick={() => setConfirmOpen(true)}
                    >
                      Lưu thay đổi quyền
                    </Button>
                  </div>
                )}
              </div>
            )}
          </PanelCard>
        </div>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => saveMutation.mutate({ roleCode: activeRoleCode, permissionCodes: draftCodes })}
        busy={saveMutation.isPending}
        title={`Xác nhận cập nhật quyền: ${activeRoleName}`}
        description={`Bạn sắp lưu ma trận quyền mới cho vai trò ${activeRoleName} (thêm ${diffSummary.added} quyền, gỡ ${diffSummary.removed} quyền). Thay đổi có hiệu lực ngay với tất cả tài khoản giữ vai trò này.`}
        confirmLabel="Xác nhận lưu"
        busyLabel="Đang lưu quyền…"
        confirmVariant="primary"
      />
    </div>
  );
}
