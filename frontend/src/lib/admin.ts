import { api } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import type { SessionUser } from "@/lib/session/types";

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED" | string;
  metadata?: Record<string, unknown>;
  roles: string[];
  permissions: string[];
  teamIds: string[];
};

export type AdminPage<T> = {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

export type RoleSummary = { code: string; displayName: string };
export type PermissionSummary = { code: string; description: string };
export type TeamSummary = { id: string; code: string; name: string; status: string };

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Tạm khóa",
  ARCHIVED: "Lưu trữ",
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý",
  SALES_REP: "Nhân viên kinh doanh",
  CUSTOMER_CARE: "Chăm sóc khách hàng",
  DATA_STAFF: "Nhân viên dữ liệu",
};

export const adminKey = (module: string, user: SessionUser) => [
  "admin",
  module,
  user.organization.id,
  user.id,
] as const;

export function roleDisplayName(code: string, catalog?: RoleSummary[]): string {
  return catalog?.find(r => r.code === code)?.displayName ?? ROLE_LABELS[code] ?? code;
}

export function userStatusLabel(status: string): string {
  return USER_STATUS_LABELS[status] ?? status;
}

export function userStatusTone(status: string): "success" | "danger" | "default" {
  if (status === "ACTIVE") return "success";
  if (status === "INACTIVE") return "danger";
  return "default";
}

export function adminErrorMessage(error: unknown, fallback = "Không thể hoàn thành thao tác. Vui lòng thử lại."): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 403) {
    if (error.code === "FORBIDDEN_SELF") return "Không thể tự thay đổi trạng thái hoặc vai trò của chính tài khoản đang đăng nhập.";
    return "Bạn không có quyền thực hiện thao tác này.";
  }
  if (error.status === 404) return "Không tìm thấy bản ghi yêu cầu.";
  if (error.code === "USER_EMAIL_EXISTS") return "Email này đã tồn tại trong tổ chức.";
  if (error.code === "ACTIVE_TEAM_MANAGER_REQUIRED") return "Người dùng đang quản lý một nhóm hoạt động, không thể tạm khóa hoặc gỡ vai trò Quản lý.";
  if (error.code === "LAST_ACTIVE_ADMIN_REQUIRED") return "Tổ chức phải còn ít nhất một Quản trị viên đang hoạt động.";
  if (error.code === "CHANNEL_ACCOUNT_EXISTS") return "Tài khoản kênh với mã định danh này đã tồn tại trong tổ chức.";
  return error.message || fallback;
}

export const getUsers = (params: URLSearchParams) =>
  api.request<AdminPage<AdminUser>>(`/api/backend/users?${params}`, undefined, { suppressForbiddenNavigation: true });

export const getUser = (id: string) =>
  api.request<AdminUser>(`/api/backend/users/${encodeURIComponent(id)}`, undefined, { suppressForbiddenNavigation: true });

export const createUser = (payload: {
  email: string;
  fullName: string;
  initialPassword: string;
  roleCodes: string[];
  teamIds: string[];
}) =>
  api.request<AdminUser>(
    "/api/backend/users",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    { suppressForbiddenNavigation: true },
  );

export const updateUser = (id: string, payload: { fullName?: string; status?: string }) =>
  api.request<AdminUser>(
    `/api/backend/users/${encodeURIComponent(id)}`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    { suppressForbiddenNavigation: true },
  );

export const updateUserRoles = (id: string, roleCodes: string[]) =>
  api.request<AdminUser>(
    `/api/backend/users/${encodeURIComponent(id)}/roles`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleCodes }) },
    { suppressForbiddenNavigation: true },
  );

export const getRoles = () =>
  api.request<RoleSummary[]>("/api/backend/roles", undefined, { suppressForbiddenNavigation: true });

export const getTeams = () =>
  api.request<AdminPage<TeamSummary>>("/api/backend/teams?page=0&size=100", undefined, { suppressForbiddenNavigation: true });

export const getPermissions = () =>
  api.request<PermissionSummary[]>("/api/backend/permissions", undefined, { suppressForbiddenNavigation: true });

export const getRolePermissions = (roleCode: string) =>
  api.request<string[]>(`/api/backend/roles/${encodeURIComponent(roleCode)}/permissions`, undefined, {
    suppressForbiddenNavigation: true,
  });

export const updateRolePermissions = (roleCode: string, permissionCodes: string[]) =>
  api.request<string[]>(
    `/api/backend/roles/${encodeURIComponent(roleCode)}/permissions`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ permissionCodes }) },
    { suppressForbiddenNavigation: true },
  );

export function permissionGroupLabel(code: string): string {
  const prefix = code.split(".")[0];
  if (prefix === "identity") return "Danh tính & phân quyền";
  if (prefix === "organization") return "Tổ chức & nhóm";
  if (prefix === "offering" || prefix === "sales_assignment") return "Sản phẩm & phân công";
  if (["lead", "customer", "opportunity", "interaction", "task", "handover", "customer_360", "support_request"].includes(prefix)) {
    return "CRM cốt lõi";
  }
  if (prefix === "conversation" || prefix === "channel") return "Hội thoại & kênh";
  if (prefix === "ai") return "Trợ lý & quản trị AI";
  if (prefix === "dashboard" || prefix === "audit" || prefix === "import") return "Báo cáo, nhật ký & dữ liệu";
  return "Khác";
}

export type AuditEvent = {
  id: string;
  actorUserId: string | null;
  actorType: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  safeMetadata: Record<string, unknown> | null;
  result: string;
  occurredAt: string;
};

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  INTERACTION: "Tương tác",
  CRM_TASK: "Nhiệm vụ",
};

export const AUDIT_RESULT_LABELS: Record<string, string> = {
  SUCCESS: "Thành công",
  FAILURE: "Thất bại",
  DENIED: "Từ chối",
};

export const AUDIT_ACTOR_TYPE_LABELS: Record<string, string> = {
  USER: "Người dùng",
  SYSTEM: "Hệ thống",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE: "Tạo mới",
  CREATED: "Tạo mới",
  UPDATE: "Cập nhật",
  UPDATED: "Cập nhật",
  STATUS_CHANGED: "Đổi trạng thái",
  OWNER_CHANGED: "Đổi người phụ trách",
  OWNER_REASSIGNED: "Chuyển giao phụ trách",
  COMPLETE: "Hoàn thành",
  COMPLETED: "Hoàn thành",
  CANCEL: "Hủy",
  CANCELLED: "Hủy",
  TASK_CREATED: "Tạo nhiệm vụ",
  TASK_UPDATED: "Cập nhật nhiệm vụ",
  TASK_COMPLETED: "Hoàn thành nhiệm vụ",
  TASK_CANCELLED: "Hủy nhiệm vụ",
  INTERACTION_CREATED: "Tạo tương tác",
  INTERACTION_UPDATED: "Cập nhật tương tác",
};

export function auditEntityLabel(entityType: string): string {
  return AUDIT_ENTITY_LABELS[entityType] ?? entityType;
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function auditResultLabel(result: string): string {
  return AUDIT_RESULT_LABELS[result] ?? result;
}

export function auditResultTone(result: string): "success" | "danger" | "default" {
  if (result === "SUCCESS") return "success";
  if (result === "FAILURE" || result === "DENIED") return "danger";
  return "default";
}

const SENSITIVE_AUDIT_KEY = /(password|token|secret|api.?key|email|phone|mobile|content|body|prompt|note|message|reason)/i;

export function safeAuditEntries(record: Record<string, unknown> | null | undefined): Array<[string, string]> {
  if (!record) return [];
  return Object.entries(record)
    .filter(([key, value]) => value !== null && value !== undefined && !SENSITIVE_AUDIT_KEY.test(key))
    .map(([key, value]) => [key, typeof value === "object" ? JSON.stringify(value) : String(value)]);
}

export const getAuditLogs = (params: URLSearchParams) =>
  api.request<AdminPage<AuditEvent>>(`/api/backend/audit?${params}`, undefined, { suppressForbiddenNavigation: true });

export type ChannelAccount = {
  id: string;
  channelType: "TELEGRAM" | "MESSENGER" | "ZALO_SIM" | string;
  displayName: string;
  externalAccountId: string;
  teamId: string;
  defaultAssigneeUserId: string | null;
  status: "ACTIVE" | "INACTIVE" | string;
  secretRef: string | null;
  createdAt: string;
  updatedAt: string;
};

export const CHANNEL_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Tạm dừng",
};

export function channelStatusLabel(status: string): string {
  return CHANNEL_STATUS_LABELS[status] ?? status;
}

export function channelStatusTone(status: string): "success" | "accent" | "default" {
  if (status === "ACTIVE") return "success";
  if (status === "INACTIVE") return "accent";
  return "default";
}

export function maskSecretRef(secretRef: string | null | undefined): string {
  if (!secretRef || !secretRef.trim()) return "Chưa cấu hình";
  return "•••••••• (ENV)";
}

export const getChannelAccounts = () =>
  api.request<ChannelAccount[]>("/api/backend/channels/accounts", undefined, { suppressForbiddenNavigation: true });

export const createChannelAccount = (payload: {
  channelType: string;
  displayName: string;
  externalAccountId: string;
  teamId: string;
  defaultAssigneeUserId?: string | null;
  secretRef: string;
}) =>
  api.request<ChannelAccount>(
    "/api/backend/channels/accounts",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    { suppressForbiddenNavigation: true },
  );

export const updateChannelAccount = (
  id: string,
  payload: {
    displayName?: string;
    status?: string;
    secretRef?: string;
    teamId?: string;
    defaultAssigneeUserId?: string | null;
  },
) =>
  api.request<ChannelAccount>(
    `/api/backend/channels/accounts/${encodeURIComponent(id)}`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    { suppressForbiddenNavigation: true },
  );

export type AiAdminStatus = {
  enabled: boolean;
  provider?: string | null;
  remainingBudgetUsd?: number | null;
};

export type AiMetricCount = {
  useCase: string;
  status: string;
  count: number;
};

export type AiMetricsResponse = {
  start: string;
  end: string;
  counts: AiMetricCount[];
  inputTokens: number;
  outputTokens: number;
  costEstimateUsd: number;
  acceptanceRate: number | null;
  latencyP50Ms: number | null;
  latencyP95Ms: number | null;
};

export const AI_USE_CASE_LABELS: Record<string, string> = {
  CUSTOMER_SUMMARY: "Tóm tắt Hồ sơ 360",
  HANDOVER_BRIEF: "Hồ sơ bàn giao",
  REPLY_DRAFT: "Bản nháp trả lời",
  SIGNAL_EXTRACTION: "Trích xuất tín hiệu",
};

export const AI_STATUS_LABELS: Record<string, string> = {
  SUCCEEDED: "Thành công",
  FAILED: "Thất bại",
  BLOCKED: "Bị chặn (hạn mức/chính sách)",
  DISABLED: "Đang tắt",
};

export const AI_PROVIDER_LABELS: Record<string, string> = {
  mock: "Mô phỏng (mock)",
  claude: "Claude (Anthropic)",
  anthropic: "Claude (Anthropic)",
  gemini: "Gemini (Google)",
};

export function aiUseCaseLabel(useCase: string): string {
  return AI_USE_CASE_LABELS[useCase] ?? useCase;
}

export function aiStatusLabel(status: string): string {
  return AI_STATUS_LABELS[status] ?? status;
}

export function aiStatusTone(status: string): "success" | "danger" | "accent" | "default" {
  if (status === "SUCCEEDED") return "success";
  if (status === "FAILED") return "danger";
  if (status === "BLOCKED") return "accent";
  return "default";
}

export function aiProviderLabel(provider: string | null | undefined): string {
  if (!provider) return "—";
  return AI_PROVIDER_LABELS[provider.toLowerCase()] ?? provider;
}

export const getAiAdminStatus = () =>
  api.request<AiAdminStatus>("/api/backend/ai/status", undefined, { suppressForbiddenNavigation: true });

export const getAiMetrics = (startIso: string, endIso: string) => {
  const params = new URLSearchParams({ start: startIso, end: endIso });
  return api.request<AiMetricsResponse>(`/api/backend/ai/metrics?${params}`, undefined, {
    suppressForbiddenNavigation: true,
  });
};
