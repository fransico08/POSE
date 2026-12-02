import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Overview } from "@/components/overview/Overview";
import { channelRows, donutStops, funnelRows, panelState, trendTone } from "@/lib/overview-metrics";
import type { DashboardMetric } from "@/lib/dashboard";

const state = vi.hoisted(() => ({ code: "EDU", permissions: ["dashboard.read", "conversation.read", "opportunity.read"] as string[], roles: ["MANAGER"] as string[], metrics: [] as unknown[], previous: [] as unknown[], opportunities: [] as unknown[] }));
vi.mock("@/components/session/SessionGate", () => ({ useSession: () => ({ user: { id: "u", fullName: "Nguyễn An", organization: { id: "o" }, permissions: state.permissions, roles: state.roles }, organization: { id: "o", name: "Tổ chức", code: state.code } }) }));
vi.mock("@/lib/api", () => ({ api: { request: async (url: string) => {
  if (url.includes("/kpis")) return { metrics: new URLSearchParams(url.split("?")[1]).get("metricIds") === "E04_FIRST_MESSAGE_RESPONSE_TIME" ? state.previous : state.metrics };
  if (url.includes("/today")) return { applicable: true, items: [{ type: "OVERDUE_TASK", rank: 1, subjectId: "t", title: "Gọi khách", reason: "Quá hạn", href: "/app/nhiem-vu/t" }] };
  if (url.includes("/opportunities")) return { items: state.opportunities, page: 0, size: 20, totalItems: state.opportunities.length, totalPages: 1 };
  return { items: [] };
} } }));
const metric = (metricId: string, value: number | null, availability = "AVAILABLE", dimensions: Record<string, string> = {}, unit = "count") => ({ metricId, value, availability, dimensions, unit, numerator: null, denominator: null, reason: null, periodOrAsOf: "", generatedAt: "", sourceSql: "" });
const m = (...args: Parameters<typeof metric>) => metric(...args) as DashboardMetric;
function view() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Overview /></QueryClientProvider>); }
beforeEach(() => { state.code = "EDU"; state.permissions = ["dashboard.read", "conversation.read", "opportunity.read"]; state.roles = ["MANAGER"]; state.metrics = []; state.previous = []; state.opportunities = []; });

describe("overview helpers", () => {
  it("treats increases as bad for lower-is-better metrics only", () => {
    expect(trendTone("E04_FIRST_MESSAGE_RESPONSE_TIME", "up")).toBe("bad");
    expect(trendTone("E04_FIRST_MESSAGE_RESPONSE_TIME", "down")).toBe("good");
    expect(trendTone("E04_FIRST_MESSAGE_RESPONSE_TIME", "unchanged")).toBe("neutral");
    expect(trendTone("A01_TOTAL_LEADS", "up")).toBe("neutral");
  });
  it("hides, empties or shows a panel from availability", () => {
    expect(panelState([])).toBe("hidden");
    expect(panelState([m("A02", null, "NOT_APPLICABLE")])).toBe("hidden");
    expect(panelState([m("A02", null, "NO_DATA_IN_PERIOD")])).toBe("empty");
    expect(panelState([m("A02", 3, "AVAILABLE_SNAPSHOT")])).toBe("data");
  });
  it("orders funnel stages and computes shares", () => {
    const rows = funnelRows([m("A02_LEAD_STATUS_DISTRIBUTION", 1, "AVAILABLE_SNAPSHOT", { status: "CONVERTED" }), m("A02_LEAD_STATUS_DISTRIBUTION", 3, "AVAILABLE_SNAPSHOT", { status: "NEW" })]);
    expect(rows.map(row => [row.status, row.percent])).toEqual([["NEW", 75], ["CONVERTED", 25]]);
  });
  it("sorts channels by count and builds cumulative donut stops", () => {
    const rows = channelRows([m("D01_INTERACTIONS_BY_CHANNEL", 1, "AVAILABLE", { channel: "EMAIL" }), m("D01_INTERACTIONS_BY_CHANNEL", 3, "AVAILABLE", { channel: "PHONE" })]);
    expect(rows.map(row => row.label)).toEqual(["Điện thoại", "Email"]);
    expect(donutStops(rows, index => `c${index}`)).toBe("c0 0% 75%, c1 75% 100%");
  });
});

describe("Overview redesign", () => {
  it("features E02 only when it has data", async () => {
    state.metrics = [metric("E01_OVERDUE_LEAD_RESPONSE", 2), metric("E02_UNATTENDED_OPPORTUNITY_VALUE", 500000, "AVAILABLE_SNAPSHOT", { currency: "VND" }, "currency")];
    const { container, unmount } = view();
    await screen.findByText("Giá trị cơ hội chưa chăm sóc");
    expect(container.querySelectorAll(".pose-stat-featured")).toHaveLength(1);
    unmount();
    state.metrics = [metric("E01_OVERDUE_LEAD_RESPONSE", 2), metric("E02_UNATTENDED_OPPORTUNITY_VALUE", null, "NOT_APPLICABLE")];
    const second = view();
    await screen.findByText("Lead quá hạn phản hồi");
    expect(second.container.querySelector(".pose-stat-featured")).toBeNull();
    expect(screen.queryByText("Giá trị cơ hội chưa chăm sóc")).not.toBeInTheDocument();
  });
  it("shows E04 increase as a worsening with icon and words", async () => {
    state.metrics = [metric("E04_FIRST_MESSAGE_RESPONSE_TIME", 150, "AVAILABLE", { channelType: "TELEGRAM" }, "seconds")];
    state.previous = [metric("E04_FIRST_MESSAGE_RESPONSE_TIME", 100, "AVAILABLE", { channelType: "TELEGRAM" }, "seconds")];
    const { container } = view();
    expect(await screen.findByText(/Telegram: Tăng 50% so với kỳ trước/)).toBeInTheDocument();
    expect(container.querySelector(".stat-compare-bad svg")).not.toBeNull();
  });
  it("renders the funnel with text equivalents and hides when not applicable", async () => {
    state.metrics = [metric("A02_LEAD_STATUS_DISTRIBUTION", 6, "AVAILABLE_SNAPSHOT", { status: "NEW" }), metric("A02_LEAD_STATUS_DISTRIBUTION", 2, "AVAILABLE_SNAPSHOT", { status: "QUALIFIED" }), metric("A03_QUALIFIED_LEAD_RATE", 0.25, "AVAILABLE_SNAPSHOT", {}, "ratio")];
    const { unmount } = view();
    await screen.findByText("Mới");
    const panel = screen.getByRole("heading", { name: "Phễu Lead" }).closest("section")!;
    expect(within(panel).getByText("Mới")).toBeInTheDocument();
    expect(within(panel).getByText((_, element) => element?.tagName === "STRONG" && element.textContent === "6 (75%)")).toBeInTheDocument();
    expect(within(panel).getByText("25%")).toBeInTheDocument();
    unmount();
    state.metrics = [metric("A02_LEAD_STATUS_DISTRIBUTION", null, "NOT_APPLICABLE")];
    view();
    await screen.findByText("Gọi khách", { exact: false });
    await vi.waitFor(() => expect(screen.queryByRole("heading", { name: "Phễu Lead" })).not.toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "Phễu Lead" })).not.toBeInTheDocument();
  });
  it("shows channel legend with counts and a no-data state", async () => {
    state.metrics = [metric("D01_INTERACTIONS_BY_CHANNEL", 3, "AVAILABLE", { channel: "PHONE" }), metric("D01_INTERACTIONS_BY_CHANNEL", 1, "AVAILABLE", { channel: "ZALO_SIM" })];
    const { unmount } = view();
    await screen.findByText("Điện thoại");
    const panel = screen.getByRole("heading", { name: "Tương tác theo kênh" }).closest("section")!;
    expect(within(panel).getByText("Điện thoại")).toBeInTheDocument();
    expect(within(panel).getByText((_, element) => element?.tagName === "STRONG" && element.textContent === "3 (75%)")).toBeInTheDocument();
    unmount();
    state.metrics = [metric("D01_INTERACTIONS_BY_CHANNEL", null, "NO_DATA_IN_PERIOD")];
    view();
    expect(await screen.findByText("Chưa có tương tác trong kỳ đã chọn.")).toBeInTheDocument();
  });
  it("lists open opportunities only and never fakes sorting by value", async () => {
    const opportunity = (id: string, stage: string) => ({ id, title: `Cơ hội ${id}`, stage, expectedValue: "1000000.00", currencyCode: "VND", expectedCloseDate: "2026-12-20", customer: { id: "c", name: "Khách A" }, lead: null });
    state.opportunities = [opportunity("a", "NEW"), opportunity("b", "WON"), opportunity("c", "PROPOSAL")];
    view();
    expect(await screen.findByRole("link", { name: "Cơ hội a" })).toHaveAttribute("href", "/app/co-hoi/a");
    expect(screen.getByRole("link", { name: "Cơ hội c" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cơ hội b" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cơ hội mở cập nhật gần đây" })).toBeInTheDocument();
  });
  it("hides the opportunities panel without permission", async () => {
    state.permissions = ["dashboard.read"];
    view();
    await screen.findByRole("heading", { name: "Việc hôm nay" });
    expect(screen.queryByRole("heading", { name: /Cơ hội mở/ })).not.toBeInTheDocument();
  });
  it("picks the banner by organization code", async () => {
    const { container, unmount } = view();
    expect(container.querySelector("[data-industry='photo'] img[alt='']")).not.toBeNull();
    unmount();
    state.code = "ret";
    const retail = view();
    expect(retail.container.querySelector("[data-industry='retail'] svg")).not.toBeNull();
    retail.unmount();
    state.code = "XYZ";
    const other = view();
    expect(other.container.querySelector("[data-industry='fallback']")).not.toBeNull();
    expect(other.container.querySelector(".overview-hero img")).toBeNull();
  });
});
