"use client";

import { useId, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { can } from "@/config/navigation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ChannelChip } from "@/components/ui/ChannelChip";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { StatusPill } from "@/components/ui/StatusPill";
import { TextField } from "@/components/ui/TextField";
import { useModal } from "@/components/ui/use-modal";
import { formatInstantAsDdMmYyyyHhMm } from "@/lib/date-format";
import {
  adminErrorMessage,
  adminKey,
  channelStatusLabel,
  channelStatusTone,
  createChannelAccount,
  getChannelAccounts,
  getTeams,
  getUsers,
  maskSecretRef,
  updateChannelAccount,
  type ChannelAccount,
} from "@/lib/admin";

const CHANNEL_FILTERS = [
  { value: "", label: "Tất cả kênh" },
  { value: "TELEGRAM", label: "Telegram" },
  { value: "MESSENGER", label: "Messenger" },
  { value: "ZALO_SIM", label: "Zalo mô phỏng" },
];

const SECRET_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,179}$/;

function ModalDialog({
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

export function ChannelAccounts() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const canManage = can(user.permissions, "channel.manage");
  const canReadUsers = can(user.permissions, ["identity.user.read", "identity.user.manage"]);

  const [channelFilter, setChannelFilter] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<ChannelAccount | null>(null);
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] = useState(false);

  // Create fields
  const [cType, setCType] = useState("TELEGRAM");
  const [cDisplayName, setCDisplayName] = useState("");
  const [cExternalId, setCExternalId] = useState("");
  const [cTeamId, setCTeamId] = useState("");
  const [cAssigneeId, setCAssigneeId] = useState("");
  const [cSecretRef, setCSecretRef] = useState("");
  const [cError, setCError] = useState<string | null>(null);

  // Edit fields
  const [eDisplayName, setEDisplayName] = useState("");
  const [eStatus, setEStatus] = useState("ACTIVE");
  const [eTeamId, setETeamId] = useState("");
  const [eAssigneeId, setEAssigneeId] = useState("");
  const [eSecretRef, setESecretRef] = useState("");
  const [eError, setEError] = useState<string | null>(null);

  const accountsQuery = useQuery({
    queryKey: adminKey("channels", user),
    enabled: canManage,
    queryFn: getChannelAccounts,
  });

  const teamsQuery = useQuery({
    queryKey: adminKey("teams", user),
    enabled: canManage,
    queryFn: getTeams,
  });

  const usersQuery = useQuery({
    queryKey: adminKey("users-lookup", user),
    enabled: canManage && canReadUsers,
    queryFn: () => getUsers(new URLSearchParams({ page: "0", size: "100" })),
  });

  const teams = useMemo(() => teamsQuery.data?.items ?? [], [teamsQuery.data?.items]);
  const users = useMemo(() => usersQuery.data?.items ?? [], [usersQuery.data?.items]);
  const teamNameById = useMemo(() => new Map(teams.map(team => [team.id, team.name])), [teams]);
  const userNameById = useMemo(() => new Map(users.map(u => [u.id, u.fullName])), [users]);

  const visibleAccounts = useMemo(() => {
    const items = accountsQuery.data ?? [];
    if (!channelFilter) return items;
    return items.filter(item => item.channelType === channelFilter);
  }, [accountsQuery.data, channelFilter]);

  const createMutation = useMutation({
    mutationFn: createChannelAccount,
    onSuccess: created => {
      setCreateOpen(false);
      setCError(null);
      setNotice(`Đã thêm tài khoản kênh "${created.displayName}".`);
      void queryClient.invalidateQueries({ queryKey: adminKey("channels", user) });
    },
    onError: error => {
      setCError(adminErrorMessage(error, "Không thể tạo tài khoản kênh."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        displayName?: string;
        status?: string;
        secretRef?: string;
        teamId?: string;
        defaultAssigneeUserId?: string | null;
      };
    }) => updateChannelAccount(id, payload),
    onSuccess: updated => {
      setConfirmDeactivateOpen(false);
      setEditItem(null);
      setEError(null);
      setNotice(`Đã cập nhật tài khoản kênh "${updated.displayName}".`);
      void queryClient.invalidateQueries({ queryKey: adminKey("channels", user) });
    },
    onError: error => {
      setConfirmDeactivateOpen(false);
      setEError(adminErrorMessage(error, "Không thể cập nhật tài khoản kênh."));
    },
  });

  if (!canManage) {
    return (
      <EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">
        Tài khoản hiện tại không có quyền quản lý tài khoản kênh hội thoại.
      </EmptyState>
    );
  }

  function openCreate() {
    setCType("TELEGRAM");
    setCDisplayName("");
    setCExternalId("");
    setCTeamId(teams[0]?.id ?? "");
    setCAssigneeId("");
    setCSecretRef("");
    setCError(null);
    setCreateOpen(true);
  }

  function openEdit(account: ChannelAccount) {
    setEditItem(account);
    setEDisplayName(account.displayName);
    setEStatus(account.status);
    setETeamId(account.teamId);
    setEAssigneeId(account.defaultAssigneeUserId ?? "");
    setESecretRef("");
    setEError(null);
  }

  function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!cDisplayName.trim() || !cExternalId.trim() || !cTeamId) {
      setCError("Vui lòng nhập đầy đủ tên hiển thị, mã tài khoản ngoài và nhóm sở hữu.");
      return;
    }
    if (!SECRET_REF_PATTERN.test(cSecretRef.trim())) {
      setCError("Tham chiếu bí mật phải là tên biến môi trường hợp lệ (chữ cái, số, dấu gạch dưới; không nhập token thật).");
      return;
    }
    setCError(null);
    createMutation.mutate({
      channelType: cType,
      displayName: cDisplayName.trim(),
      externalAccountId: cExternalId.trim(),
      teamId: cTeamId,
      defaultAssigneeUserId: cAssigneeId || null,
      secretRef: cSecretRef.trim(),
    });
  }

  function submitEditNow() {
    if (!editItem) return;
    const payload: {
      displayName?: string;
      status?: string;
      secretRef?: string;
      teamId?: string;
      defaultAssigneeUserId?: string | null;
    } = {
      displayName: eDisplayName.trim(),
      status: eStatus,
      teamId: eTeamId || undefined,
      defaultAssigneeUserId: eAssigneeId || null,
    };
    if (eSecretRef.trim()) {
      payload.secretRef = eSecretRef.trim();
    }
    updateMutation.mutate({ id: editItem.id, payload });
  }

  function handleEditSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!editItem) return;
    if (!eDisplayName.trim()) {
      setEError("Tên hiển thị không được để trống.");
      return;
    }
    if (eSecretRef.trim() && !SECRET_REF_PATTERN.test(eSecretRef.trim())) {
      setEError("Tham chiếu bí mật mới phải là tên biến môi trường hợp lệ (không nhập token thật).");
      return;
    }
    setEError(null);
    if (editItem.status === "ACTIVE" && eStatus === "INACTIVE") {
      setConfirmDeactivateOpen(true);
      return;
    }
    submitEditNow();
  }

  const totalCount = accountsQuery.data?.length ?? 0;

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="Quản trị"
        title="Kênh hội thoại"
        description={`Quản lý tài khoản kết nối Telegram, Messenger (dev mode) và Zalo mô phỏng cho ${user.organization.name}.`}
        actions={<Button onClick={openCreate}>Thêm tài khoản kênh</Button>}
      />

      {notice && <Alert tone="info">{notice}</Alert>}

      <Alert tone="info">
        Vì lý do bảo mật, hệ thống chỉ lưu tên tham chiếu biến môi trường trên máy chủ và luôn ẩn giá trị bí mật trên giao diện.
      </Alert>

      <PanelCard id="admin-channels-panel" title="Danh sách tài khoản kênh" note={`${totalCount} kênh`}>
        <div className="admin-toolbar">
          <SegmentedTabs
            label="Lọc theo loại kênh"
            options={CHANNEL_FILTERS}
            value={channelFilter}
            onChange={setChannelFilter}
          />
        </div>

        {accountsQuery.isPending ? (
          <p role="status" className="helper" style={{ marginTop: "var(--space-4)" }}>
            Đang tải danh sách tài khoản kênh…
          </p>
        ) : accountsQuery.isError ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <ErrorState
              inline
              message={adminErrorMessage(accountsQuery.error, "Không thể tải danh sách kênh.")}
              reset={() => void accountsQuery.refetch()}
            />
          </div>
        ) : visibleAccounts.length === 0 ? (
          <div style={{ marginTop: "var(--space-4)" }}>
            <EmptyState title="Chưa có tài khoản kênh nào">
              Thêm tài khoản kênh Telegram, Messenger hoặc Zalo mô phỏng để bắt đầu tiếp nhận hội thoại.
            </EmptyState>
          </div>
        ) : (
          <div className="offering-table-scroll" style={{ marginTop: "var(--space-4)" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Kênh</th>
                  <th scope="col">Tên hiển thị</th>
                  <th scope="col">Nhóm sở hữu</th>
                  <th scope="col">Người nhận mặc định</th>
                  <th scope="col">Khóa kết nối</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Cập nhật</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleAccounts.map(account => (
                  <tr key={account.id}>
                    <td>
                      <ChannelChip channel={account.channelType} />
                    </td>
                    <td>
                      <strong>{account.displayName}</strong>
                      <div className="admin-code">{account.externalAccountId}</div>
                    </td>
                    <td>{teamNameById.get(account.teamId) ?? account.teamId}</td>
                    <td>
                      {account.defaultAssigneeUserId
                        ? (userNameById.get(account.defaultAssigneeUserId) ?? account.defaultAssigneeUserId)
                        : "Chưa gán"}
                    </td>
                    <td className="admin-code">{maskSecretRef(account.secretRef)}</td>
                    <td>
                      <StatusPill tone={channelStatusTone(account.status)}>
                        {channelStatusLabel(account.status)}
                      </StatusPill>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {formatInstantAsDdMmYyyyHhMm(account.updatedAt)}
                    </td>
                    <td className="cell-actions">
                      <Button variant="secondary" className="button-sm" onClick={() => openEdit(account)}>
                        Chỉnh sửa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelCard>

      {/* Create dialog */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Thêm tài khoản kênh"
        busy={createMutation.isPending}
      >
        <form className="admin-form" onSubmit={handleCreateSubmit} noValidate>
          {cError && <Alert tone="danger">{cError}</Alert>}
          <div className="field">
            <label htmlFor="create-channel-type">Loại kênh</label>
            <select
              id="create-channel-type"
              className="input"
              data-autofocus
              value={cType}
              onChange={event => setCType(event.target.value)}
            >
              <option value="TELEGRAM">Telegram</option>
              <option value="MESSENGER">Messenger (dev mode)</option>
              <option value="ZALO_SIM">Zalo mô phỏng</option>
            </select>
          </div>
          <TextField
            id="create-channel-name"
            label="Tên hiển thị"
            required
            placeholder="Ví dụ: Bot tư vấn Telegram EDU"
            value={cDisplayName}
            onChange={event => setCDisplayName(event.target.value)}
          />
          <TextField
            id="create-channel-external"
            label="Mã tài khoản ngoài (External ID)"
            required
            placeholder="Ví dụ: pose_edu_demo_bot hoặc page_id"
            value={cExternalId}
            onChange={event => setCExternalId(event.target.value)}
          />
          <div className="field">
            <label htmlFor="create-channel-team">Nhóm sở hữu</label>
            <select
              id="create-channel-team"
              className="input"
              required
              value={cTeamId}
              onChange={event => setCTeamId(event.target.value)}
            >
              <option value="">Chọn nhóm…</option>
              {teams.map(team => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="create-channel-assignee">Người nhận hội thoại mặc định (tùy chọn)</label>
            <select
              id="create-channel-assignee"
              className="input"
              value={cAssigneeId}
              onChange={event => setCAssigneeId(event.target.value)}
            >
              <option value="">Không gán mặc định</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </select>
          </div>
          <TextField
            id="create-channel-secret-ref"
            label="Tên biến môi trường chứa khóa bí mật"
            required
            placeholder="Ví dụ: POSE_TELEGRAM_BOT_TOKEN"
            helper="Chỉ nhập tên biến môi trường trên máy chủ, không nhập giá trị token thật."
            value={cSecretRef}
            onChange={event => setCSecretRef(event.target.value)}
          />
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
              {createMutation.isPending ? "Đang tạo…" : "Thêm kênh"}
            </Button>
          </footer>
        </form>
      </ModalDialog>

      {/* Edit dialog */}
      <ModalDialog
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={editItem ? `Chỉnh sửa kênh: ${editItem.displayName}` : "Chỉnh sửa kênh"}
        busy={updateMutation.isPending}
      >
        {editItem && (
          <form className="admin-form" onSubmit={handleEditSubmit} noValidate>
            {eError && <Alert tone="danger">{eError}</Alert>}
            <TextField
              id="edit-channel-name"
              label="Tên hiển thị"
              required
              data-autofocus
              value={eDisplayName}
              onChange={event => setEDisplayName(event.target.value)}
            />
            <div className="field">
              <label htmlFor="edit-channel-status">Trạng thái</label>
              <select
                id="edit-channel-status"
                className="input"
                value={eStatus}
                onChange={event => setEStatus(event.target.value)}
              >
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="INACTIVE">Tạm dừng</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-channel-team">Nhóm sở hữu</label>
              <select
                id="edit-channel-team"
                className="input"
                value={eTeamId}
                onChange={event => setETeamId(event.target.value)}
              >
                {teams.map(team => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-channel-assignee">Người nhận mặc định</label>
              <select
                id="edit-channel-assignee"
                className="input"
                value={eAssigneeId}
                onChange={event => setEAssigneeId(event.target.value)}
              >
                <option value="">Không gán mặc định</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </div>
            <TextField
              id="edit-channel-secret-ref"
              label="Đổi tên biến môi trường khóa bí mật (tùy chọn)"
              placeholder="Để trống nếu giữ nguyên cấu hình hiện tại"
              helper="Giá trị bí mật hiện tại luôn được ẩn. Chỉ nhập tên biến môi trường mới nếu cần đổi."
              value={eSecretRef}
              onChange={event => setESecretRef(event.target.value)}
            />
            <footer className="dialog-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={updateMutation.isPending}
                onClick={() => setEditItem(null)}
              >
                Hủy
              </Button>
              <Button type="submit" busy={updateMutation.isPending}>
                {updateMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            </footer>
          </form>
        )}
      </ModalDialog>

      <Dialog
        open={confirmDeactivateOpen}
        onClose={() => setConfirmDeactivateOpen(false)}
        onConfirm={submitEditNow}
        busy={updateMutation.isPending}
        title="Xác nhận tạm dừng tài khoản kênh"
        description={
          editItem
            ? `Tạm dừng kênh "${editItem.displayName}" sẽ ngừng tiếp nhận webhook và gửi phản hồi qua kênh này cho tới khi bật lại.`
            : ""
        }
        confirmLabel="Xác nhận tạm dừng"
        busyLabel="Đang cập nhật…"
        confirmVariant="danger"
      />
    </div>
  );
}
