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
