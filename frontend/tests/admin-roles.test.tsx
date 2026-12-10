import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RolePermissions } from "@/components/admin/RolePermissions";

const state = vi.hoisted(() => ({
  roles: ["ADMIN"] as string[],
  permissions: ["identity.role.manage"] as string[],
  calls: [] as Array<[string, RequestInit | undefined]>,
}));

vi.mock("@/components/session/SessionGate", () => ({
  useSession: () => ({
    user: {
      id: "u-admin",
      fullName: "Quản trị viên EDU",
      email: "edu.admin@example.com",
      organization: { id: "org-1", code: "EDU", name: "Học viện Ngoại ngữ EDU" },
      roles: state.roles,
      permissions: state.permissions,
    },
  }),
}));

vi.mock("@/lib/api", () => ({
  api: {
    request: vi.fn((url: string, init?: RequestInit) => {
      state.calls.push([url, init]);
      if (url === "/api/backend/roles") {
        return Promise.resolve([
          { code: "ADMIN", displayName: "Quản trị viên" },
          { code: "SALES_REP", displayName: "Nhân viên kinh doanh" },
        ]);
      }
      if (url === "/api/backend/permissions") {
        return Promise.resolve([
          { code: "identity.role.manage", description: "Quản lý vai trò và quyền" },
          { code: "lead.read", description: "Xem danh sách Lead" },
          { code: "customer.read", description: "Xem danh sách Khách hàng" },
        ]);
      }
      if (url === "/api/backend/roles/ADMIN/permissions") {
        return Promise.resolve(["identity.role.manage", "lead.read", "customer.read"]);
      }
      if (url === "/api/backend/roles/SALES_REP/permissions" && init?.method === "PUT") {
        const body = JSON.parse(String(init.body)) as { permissionCodes: string[] };
        return Promise.resolve(body.permissionCodes);
      }
      if (url === "/api/backend/roles/SALES_REP/permissions") {
        return Promise.resolve(["lead.read"]);
      }
      return Promise.resolve([]);
    }),
  },
}));

function renderRoles() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <RolePermissions />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.roles = ["ADMIN"];
  state.permissions = ["identity.role.manage"];
  state.calls = [];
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

describe("RolePermissions", () => {
  it("renders forbidden state when lacking identity.role.manage", () => {
    state.permissions = ["identity.user.read"];
    renderRoles();
    expect(screen.getByRole("heading", { level: 1, name: "Bạn không có quyền truy cập" })).toBeVisible();
    expect(state.calls).toHaveLength(0);
  });

  it("locks editing on caller own role and requires confirmation when updating another role", async () => {
    renderRoles();
    expect(await screen.findByText(/Bạn đang giữ vai trò này nên chỉ có thể xem/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Lưu thay đổi quyền" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Nhân viên kinh doanh/ }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Ma trận quyền: Nhân viên kinh doanh/ })).toBeVisible();
    });

    const roleManageCheckbox = screen.getByLabelText(/identity\.role\.manage/);
    expect(roleManageCheckbox).toBeDisabled();

    const customerCheckbox = screen.getByLabelText(/customer\.read/);
    expect(customerCheckbox).not.toBeChecked();
    fireEvent.click(customerCheckbox);

    const saveBtn = screen.getByRole("button", { name: "Lưu thay đổi quyền" });
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);

    const confirmDialog = screen.getByRole("dialog", { name: /Xác nhận cập nhật quyền: Nhân viên kinh doanh/ });
    expect(confirmDialog).toBeVisible();
    expect(state.calls.some(([, init]) => init?.method === "PUT")).toBe(false);

    fireEvent.click(within(confirmDialog).getByRole("button", { name: "Xác nhận lưu" }));

    await waitFor(() => {
      expect(
        state.calls.some(
          ([url, init]) => url === "/api/backend/roles/SALES_REP/permissions" && init?.method === "PUT",
        ),
      ).toBe(true);
    });
    expect(await screen.findByText("Đã cập nhật quyền cho vai trò Nhân viên kinh doanh.")).toBeVisible();
  });
});
