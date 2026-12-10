import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuditLogViewer } from "@/components/admin/AuditLogViewer";

const state = vi.hoisted(() => ({
  permissions: ["audit.read", "identity.user.read"] as string[],
  calls: [] as string[],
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
    request: vi.fn((url: string) => {
      state.calls.push(url);
      if (url.startsWith("/api/backend/users")) {
        return Promise.resolve({
          items: [
            {
              id: "u-mgr",
              email: "edu.mgr@example.com",
              fullName: "Lê Minh Quản lý",
              status: "ACTIVE",
              roles: ["MANAGER"],
              permissions: ["audit.read"],
              teamIds: [],
            },
          ],
          page: 0,
          size: 100,
          totalItems: 1,
          totalPages: 1,
        });
      }
      if (url.startsWith("/api/backend/audit")) {
        return Promise.resolve({
          items: [
            {
              id: "a-1",
              actorUserId: "u-mgr",
              actorType: "USER",
              action: "CREATE",
              entityType: "CRM_TASK",
              entityId: "11111111-1111-1111-1111-111111111111",
              beforeData: null,
              afterData: { status: "OPEN" },
              safeMetadata: { source: "UI", secretToken: "SHOULD_NOT_APPEAR" },
              result: "SUCCESS",
              occurredAt: "2026-11-20T08:30:00Z",
            },
          ],
          page: 0,
          size: 20,
          totalItems: 1,
          totalPages: 1,
        });
      }
      return Promise.resolve({});
    }),
  },
}));

function renderAudit() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AuditLogViewer />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.permissions = ["audit.read", "identity.user.read"];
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

describe("AuditLogViewer", () => {
  it("renders forbidden state when lacking audit.read", () => {
    state.permissions = ["lead.read"];
    renderAudit();
    expect(screen.getByRole("heading", { level: 1, name: "Bạn không có quyền truy cập" })).toBeVisible();
    expect(state.calls).toHaveLength(0);
  });

  it("renders read-only audit records, filters by entityType, and hides sensitive metadata keys", async () => {
    renderAudit();
    expect(await screen.findByText("Tạo mới")).toBeVisible();
    expect(screen.getByText("Thành công")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Chi tiết" }));
    const dialog = screen.getByRole("dialog", { name: "Chi tiết nhật ký" });
    expect(within(dialog).getByText("UI")).toBeVisible();
    expect(within(dialog).queryByText("SHOULD_NOT_APPEAR")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));

    fireEvent.click(screen.getByRole("button", { name: "Nhiệm vụ" }));
    await waitFor(() => {
      expect(state.calls.some(url => url.includes("entityType=CRM_TASK"))).toBe(true);
    });
  });
});
