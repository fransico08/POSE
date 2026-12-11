import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiGovernance } from "@/components/admin/AiGovernance";

const state = vi.hoisted(() => ({
  permissions: ["ai.admin", "ai.metrics.read", "ai.assist.use"] as string[],
  includeAdminFields: true,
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
      if (url === "/api/backend/ai/status") {
        return Promise.resolve(
          state.includeAdminFields
            ? { enabled: true, provider: "claude", remainingBudgetUsd: 18.45 }
            : { enabled: true },
        );
      }
      if (url.startsWith("/api/backend/ai/metrics")) {
        return Promise.resolve({
          start: "2026-11-11T00:00:00Z",
          end: "2026-12-11T00:00:00Z",
          counts: [
            { useCase: "CUSTOMER_SUMMARY", status: "SUCCEEDED", count: 12 },
            { useCase: "REPLY_DRAFT", status: "FAILED", count: 1 },
          ],
          inputTokens: 15200,
          outputTokens: 3400,
          costEstimateUsd: 0.1425,
          acceptanceRate: 0.75,
          latencyP50Ms: 820,
          latencyP95Ms: 1650,
        });
      }
      return Promise.resolve({});
    }),
  },
}));

function renderAi() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AiGovernance />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  state.permissions = ["ai.admin", "ai.metrics.read", "ai.assist.use"];
  state.includeAdminFields = true;
  state.calls = [];
});

describe("AiGovernance", () => {
  it("renders forbidden state when lacking ai.admin and ai.metrics.read", () => {
    state.permissions = ["ai.assist.use"];
    renderAi();
    expect(screen.getByRole("heading", { level: 1, name: "Bạn không có quyền truy cập" })).toBeVisible();
    expect(state.calls).toHaveLength(0);
  });

  it("renders status, budget, metrics and use-case table for admin and switches range", async () => {
    renderAi();
    expect(await screen.findByText("Claude (Anthropic)")).toBeVisible();
    expect(screen.getByText("$18.45")).toBeVisible();
    expect(screen.getByText("$0.1425")).toBeVisible();
    expect(screen.getByText("Tóm tắt Hồ sơ 360")).toBeVisible();
    expect(screen.getByText("Bản nháp trả lời")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "7 ngày" }));
    await waitFor(() => {
      expect(state.calls.filter(url => url.startsWith("/api/backend/ai/metrics")).length).toBeGreaterThanOrEqual(2);
    });
  });

  it("hides provider and budget details when backend omits them for non-ai.admin users", async () => {
    state.permissions = ["ai.metrics.read", "ai.assist.use"];
    state.includeAdminFields = false;
    renderAi();
    expect(await screen.findByText("Tóm tắt Hồ sơ 360")).toBeVisible();
    expect(screen.getAllByText("Ẩn theo quyền")).toHaveLength(2);
  });
});
