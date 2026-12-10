import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { UserManagement } from "@/components/admin/UserManagement";

const state = vi.hoisted(() => ({
  userId: "u-admin",
  permissions: ["identity.user.read", "identity.user.manage", "identity.role.manage"] as string[],
  calls: [] as Array<[string, RequestInit | undefined]>,
  createFail: false,
}));

vi.mock("@/components/session/SessionGate", () => ({
  useSession: () => ({
    user: {
      id: state.userId,
      fullName: "Quản trị viên EDU",
      email: "edu.admin@example.com",
      organization: { id: "org-1", code: "EDU", name: "Học viện Ngoại ngữ EDU" },
      roles: ["ADMIN"],
      permissions: state.permissions,
    },
  }),
}));

vi.mock("@/lib/api", () => ({
  api: {
    request: vi.fn((url: string, init?: RequestInit) => {
      state.calls.push([url, init]);
      if (url.startsWith("/api/backend/roles")) {
        return Promise.resolve([
          { code: "ADMIN", displayName: "Quản trị viên" },
          { code: "MANAGER", displayName: "Quản lý" },
          { code: "SALES_REP", displayName: "Nhân viên kinh doanh" },
        ]);
      }
      if (url.startsWith("/api/backend/teams")) {
        return Promise.resolve({
          items: [{ id: "t-1", code: "SALES_A", name: "Nhóm Tư vấn A", status: "ACTIVE" }],
          page: 0,
          size: 100,
          totalItems: 1,
          totalPages: 1,
        });
      }
      if (init?.method === "POST" && url === "/api/backend/users") {
        if (state.createFail) {
          return Promise.reject(
            new ApiError(409, "USER_EMAIL_EXISTS", "Email already exists", [
              { field: "email", message: "Email đã tồn tại." },
            ]),
          );
        }
        return Promise.resolve({
          id: "u-new",
          email: "new.sales@example.com",
          fullName: "Nguyễn Văn Mới",
          status: "ACTIVE",
          roles: ["SALES_REP"],
          permissions: ["lead.read"],
          teamIds: ["t-1"],
        });
      }
      if (init?.method === "PUT" && url === "/api/backend/users/u-sales/roles") {
        return Promise.resolve({
          id: "u-sales",
          email: "edu.s01@example.com",
          fullName: "Trần Minh Sales",
          status: "ACTIVE",
          roles: ["MANAGER"],
          permissions: ["lead.read"],
          teamIds: ["t-1"],
        });
      }
      if (url.startsWith("/api/backend/users")) {
        return Promise.resolve({
          items: [
            {
              id: "u-admin",
              email: "edu.admin@example.com",
              fullName: "Quản trị viên EDU",
              status: "ACTIVE",
              roles: ["ADMIN"],
              permissions: ["identity.user.read", "identity.user.manage", "identity.role.manage"],
              teamIds: [],
            },
            {
              id: "u-sales",
              email: "edu.s01@example.com",
              fullName: "Trần Minh Sales",
              status: "ACTIVE",
              roles: ["SALES_REP"],
              permissions: ["lead.read"],
              teamIds: ["t-1"],
            },
          ],
          page: 0,
          size: 20,
          totalItems: 2,
          totalPages: 1,
        });
      }
      return Promise.resolve({});
    }),
  },
}));

function renderUsers() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <UserManagement />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.userId = "u-admin";
  state.permissions = ["identity.user.read", "identity.user.manage", "identity.role.manage"];
  state.calls = [];
  state.createFail = false;

  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  }
});

describe("UserManagement", () => {
  it("renders forbidden empty state with h1 when user lacks identity.user.manage permission", () => {
    state.permissions = ["identity.user.read", "lead.read"];
    renderUsers();
    expect(screen.getByRole("heading", { level: 1, name: "Bạn không có quyền truy cập" })).toBeVisible();
    expect(state.calls).toHaveLength(0);
  });

  it("hides role-dependent actions when user has identity.user.manage without identity.role.manage", async () => {
    state.permissions = ["identity.user.manage"];
    renderUsers();
    expect(await screen.findByText("Trần Minh Sales")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Thêm người dùng" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Gán vai trò" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Chỉnh sửa" }).length).toBeGreaterThan(0);
  });

  it("hides role assignment for self and requires confirmation before assigning roles", async () => {
    renderUsers();
    const salesRow = (await screen.findByText("Trần Minh Sales")).closest("tr")!;
    const adminRow = screen.getByText(/Quản trị viên EDU/).closest("tr")!;

    expect(within(adminRow).queryByRole("button", { name: "Gán vai trò" })).toBeNull();
    fireEvent.click(within(salesRow).getByRole("button", { name: "Gán vai trò" }));

    const roleDialog = screen.getByRole("dialog", { name: /Gán vai trò: Trần Minh Sales/ });
    fireEvent.click(within(roleDialog).getByLabelText("Quản lý"));
    fireEvent.click(within(roleDialog).getByRole("button", { name: "Tiếp tục xác nhận" }));

    const confirmDialog = screen.getByRole("dialog", { name: "Xác nhận thay đổi vai trò" });
    expect(confirmDialog).toBeVisible();
    expect(state.calls.some(([url, init]) => url.endsWith("/roles") && init?.method === "PUT")).toBe(false);

    fireEvent.click(within(confirmDialog).getByRole("button", { name: "Xác nhận gán vai trò" }));

    await waitFor(() => {
      expect(state.calls.some(([url, init]) => url === "/api/backend/users/u-sales/roles" && init?.method === "PUT")).toBe(true);
    });
    expect(await screen.findByText("Đã cập nhật vai trò cho Trần Minh Sales.")).toBeVisible();
  });

  it("validates fields and handles backend conflict errors when creating a user", async () => {
    state.createFail = true;
    renderUsers();
    await screen.findByText("Trần Minh Sales");

    fireEvent.click(screen.getByRole("button", { name: "Thêm người dùng" }));
    const dialog = screen.getByRole("dialog", { name: "Thêm người dùng mới" });

    fireEvent.change(within(dialog).getByLabelText("Họ và tên"), { target: { value: "Nguyễn Văn Mới" } });
    fireEvent.change(within(dialog).getByLabelText("Email đăng nhập"), { target: { value: "dup@example.com" } });
    fireEvent.change(within(dialog).getByLabelText("Mật khẩu khởi tạo"), { target: { value: "TestPass123456!" } });
    fireEvent.click(within(dialog).getByLabelText("Nhân viên kinh doanh"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Tạo tài khoản" }));

    expect(await within(dialog).findByText("Email này đã tồn tại trong tổ chức.")).toBeVisible();
  });
});
