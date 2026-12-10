import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChannelAccounts } from "@/components/admin/ChannelAccounts";

const state = vi.hoisted(() => ({
  permissions: ["channel.manage", "identity.user.read"] as string[],
  calls: [] as Array<[string, RequestInit | undefined]>,
}));

vi.mock("@/components/session/SessionGate", () => ({
  useSession: () => ({
    user: {
      id: "u-admin",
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
      if (url === "/api/backend/channels/accounts" && !init?.method) {
        return Promise.resolve([
          {
            id: "ch-1",
            channelType: "TELEGRAM",
            displayName: "Telegram EDU Demo",
            externalAccountId: "pose_edu_demo_bot",
            teamId: "t-1",
            defaultAssigneeUserId: "u-care",
            status: "ACTIVE",
            secretRef: "POSE_TELEGRAM_EDU_SECRET_REF",
            createdAt: "2026-11-10T08:00:00Z",
            updatedAt: "2026-11-20T09:15:00Z",
          },
        ]);
      }
      if (url === "/api/backend/channels/accounts/ch-1" && init?.method === "PATCH") {
        return Promise.resolve({
          id: "ch-1",
          channelType: "TELEGRAM",
          displayName: "Telegram EDU Demo",
          externalAccountId: "pose_edu_demo_bot",
          teamId: "t-1",
          defaultAssigneeUserId: "u-care",
          status: "INACTIVE",
          secretRef: "POSE_TELEGRAM_EDU_SECRET_REF",
          createdAt: "2026-11-10T08:00:00Z",
          updatedAt: "2026-11-21T09:15:00Z",
        });
      }
      if (url.startsWith("/api/backend/teams")) {
        return Promise.resolve({
          items: [{ id: "t-1", code: "CARE", name: "Đội Chăm sóc EDU", status: "ACTIVE" }],
          page: 0,
          size: 100,
          totalItems: 1,
          totalPages: 1,
        });
      }
      if (url.startsWith("/api/backend/users")) {
        return Promise.resolve({
          items: [
            {
              id: "u-care",
              email: "edu.care@example.com",
              fullName: "Phạm Thu Care",
              status: "ACTIVE",
              roles: ["CUSTOMER_CARE"],
              permissions: [],
              teamIds: ["t-1"],
            },
          ],
          page: 0,
          size: 100,
          totalItems: 1,
          totalPages: 1,
        });
      }
      return Promise.resolve([]);
    }),
  },
}));

function renderChannels() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ChannelAccounts />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.permissions = ["channel.manage", "identity.user.read"];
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

describe("ChannelAccounts", () => {
  it("renders forbidden state when lacking channel.manage", () => {
    state.permissions = ["conversation.read"];
    renderChannels();
    expect(screen.getByRole("heading", { level: 1, name: "Bạn không có quyền truy cập" })).toBeVisible();
    expect(state.calls).toHaveLength(0);
  });

  it("masks secretRef and requires confirmation before deactivating an active channel", async () => {
    renderChannels();
    expect(await screen.findByText("Telegram EDU Demo")).toBeVisible();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Đội Chăm sóc EDU")).toBeVisible();
    expect(within(table).getByText("Phạm Thu Care")).toBeVisible();
    expect(within(table).getByText("•••••••• (biến môi trường)")).toBeVisible();
    expect(screen.queryByText("POSE_TELEGRAM_EDU_SECRET_REF")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    const editDialog = screen.getByRole("dialog", { name: /Chỉnh sửa kênh: Telegram EDU Demo/ });
    fireEvent.change(within(editDialog).getByLabelText("Trạng thái"), { target: { value: "INACTIVE" } });
    fireEvent.click(within(editDialog).getByRole("button", { name: "Lưu thay đổi" }));

    const confirmDialog = screen.getByRole("dialog", { name: "Xác nhận tạm dừng tài khoản kênh" });
    expect(confirmDialog).toBeVisible();
    expect(state.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);

    fireEvent.click(within(confirmDialog).getByRole("button", { name: "Xác nhận tạm dừng" }));
    await waitFor(() => {
      expect(
        state.calls.some(([url, init]) => url === "/api/backend/channels/accounts/ch-1" && init?.method === "PATCH"),
      ).toBe(true);
    });
    expect(await screen.findByText('Đã cập nhật tài khoản kênh "Telegram EDU Demo".')).toBeVisible();
  });
});
