import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InteractionDetail } from "@/components/work/InteractionDetail";
import { InteractionForm } from "@/components/work/InteractionForm";
import { InteractionList } from "@/components/work/InteractionList";
import { TaskDetail } from "@/components/work/TaskDetail";
import { TaskForm } from "@/components/work/TaskForm";
import { TaskList } from "@/components/work/TaskList";
import { implementedNavigation } from "@/config/navigation";
import { instantToVietnamDateTime, vietnamDateTimeToInstant } from "@/lib/work-time";
import { ApiError } from "@/lib/api/client";
import { interactionChannelLabel, interactionTypeLabel, workError } from "@/lib/interactions";
import { customer360Key } from "@/lib/customer360";
import { WorkOpportunity, WorkSubject } from "@/components/work/WorkReferences";

const state = vi.hoisted(() => ({ roles: ["SALES_REP"], permissions: ["interaction.read", "interaction.write", "interaction.sensitive.read", "task.manage", "customer.read", "lead.read"], calls: [] as Array<[string, RequestInit | undefined]>, reject: null as unknown, taskStatus: "OPEN", priority: "MEDIUM", hidden: false, subjectForbidden: false, populated: false, systemActor: false, interactionType: "CALL", interactionChannel: "PHONE", replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "item-1" }), useRouter: () => ({ replace: state.replace }) }));
vi.mock("@/components/session/SessionGate", () => ({ useSession: () => ({ user: { id: "user-1", organization: { id: "org-1" }, roles: state.roles, permissions: state.permissions } }) }));
vi.mock("@/lib/api", () => ({ api: { request: vi.fn((url: string, init?: RequestInit) => {
  state.calls.push([url, init]); if (init?.method && state.reject) return Promise.reject(state.reject);
  if (url.includes("/customers?")) return state.subjectForbidden ? Promise.reject(new ApiError(403, "FORBIDDEN_SCOPE", "scope")) : Promise.resolve({ items: [{ id: "customer-1", displayName: "Khách mẫu" }, { id: "11111111-1111-4111-8111-111111111111", displayName: "Khách URL" }], totalPages: 1 });
  if (url.includes("/customers/22222222-2222-4222-8222-222222222222")) return Promise.resolve({ id: "22222222-2222-4222-8222-222222222222", displayName: "Khách ngoài trang đầu", status: "ACTIVE" });
  if (url.includes("/customers/99999999-9999-4999-8999-999999999999")) return Promise.reject(new ApiError(404, "NOT_FOUND", "missing"));
  if (url.includes("/users?")) return Promise.resolve({ items: [{ id: "owner-1", fullName: "Nhân viên mẫu", status: "ACTIVE", roles: ["SALES_REP"] }], totalPages: 1 });
  if (url.includes("/leads?")) return Promise.resolve({ items: url.includes("status=NEW") ? [{ id: "lead-1", displayName: "Lead mẫu", status: "NEW" }] : [{ id: "lead-2", displayName: "Lead đủ điều kiện", status: "QUALIFIED" }, { id: "33333333-3333-4333-8333-333333333333", displayName: "Lead URL", status: "QUALIFIED" }], totalPages: 1 });
  if (url.includes("/leads/44444444-4444-4444-8444-444444444444")) return Promise.resolve({ id: "44444444-4444-4444-8444-444444444444", displayName: "Lead đã chuyển", status: "CONVERTED", convertedCustomerId: "customer-2" });
  if (url.includes("/leads/lead-1")) return Promise.resolve({ id: "lead-1", convertedCustomerId: "customer-2" });
  if (url.includes("/opportunities?")) return Promise.resolve({ items: [{ id: "opp-1", title: "Cơ hội mẫu" }], totalPages: 1 });
  if (url.includes("/interactions?") || url.includes("/tasks?")) return Promise.resolve({ items: state.populated ? [{ id: "work-1", customerId: "customer-1", leadId: null, opportunityId: null, customer: { id: "customer-1", name: "Khách mẫu" }, subject: "Tương tác mẫu", title: "Nhiệm vụ mẫu", type: "CALL", channel: "PHONE", recordedByName: state.systemActor ? null : "Nhân viên", recordedByActorType: state.systemActor ? "SYSTEM" : "USER", createdByActorType: state.systemActor ? "SYSTEM" : "USER", ownerName: "Nhân viên", priority: state.priority, status: "OPEN", occurredAt: "2026-11-03T17:30:00Z", dueAt: "2026-11-03T17:30:00Z" }] : [], page: 0, size: 20, totalItems: state.populated ? 1 : 0, totalPages: state.populated ? 1 : 0 });
  if (url.includes("/interactions")) return Promise.resolve({ id: "item-1", customerId: "customer-1", leadId: null, opportunityId: null, recordedByUserId: "user-1", recordedByName: "Nhân viên mẫu", type: state.interactionType, channel: state.interactionChannel, subject: state.hidden ? null : "TEST-W06", content: state.hidden ? null : "Nội dung mẫu", outcome: null, visibility: "CARE_VISIBLE", occurredAt: "2026-11-03T17:30:00Z", updatedAt: "2026-11-03T00:00:00Z" });
  return Promise.resolve({ id: "item-1", customerId: "customer-1", leadId: null, opportunityId: null, ownerUserId: "user-1", ownerName: "Nhân viên mẫu", title: "TEST-W06", description: null, priority: state.priority, status: state.taskStatus, dueAt: "2026-11-03T17:30:00Z", result: null, cancellationReason: null, updatedAt: "2026-11-03T00:00:00Z" });
}) } }));
function show(node: React.ReactNode, client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })) { return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>); }
beforeEach(() => { state.roles = ["SALES_REP"]; state.permissions = ["interaction.read", "interaction.write", "interaction.sensitive.read", "task.manage", "customer.read", "lead.read"]; state.calls = []; state.reject = null; state.taskStatus = "OPEN"; state.priority = "MEDIUM"; state.hidden = false; state.subjectForbidden = false; state.populated = false; state.systemActor = false; state.interactionType = "CALL"; state.interactionChannel = "PHONE"; state.replace.mockReset(); window.history.replaceState({}, "", "/app"); });
describe("W06 task priorities and validation", () => {
  it("shows medium in list and mobile cards", async () => {
    state.populated = true; window.history.replaceState({}, "", "/app/nhiem-vu");
    const view = show(<TaskList />); const table = await screen.findByRole("table");
    expect(within(table).getByText("Trung bình")).toBeVisible();
    expect(within(view.container.querySelector(".offering-mobile-card") as HTMLElement).getByText(/Trung bình/)).toBeVisible();
  });
  it("keeps medium when editing and submits it", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const spy = vi.spyOn(client, "invalidateQueries");
    show(<TaskForm edit />, client); const priority = await screen.findByLabelText("Ưu tiên *");
    expect(priority).toHaveValue("MEDIUM"); fireEvent.click(screen.getByRole("button", { name: "Lưu nhiệm vụ" }));
    await waitFor(() => expect(state.calls.some(([url, init]) => url.includes("/tasks/item-1") && init?.method === "PATCH")).toBe(true));
    expect(JSON.parse(String(state.calls.find(([url, init]) => url.includes("/tasks/item-1") && init?.method === "PATCH")![1]?.body)).priority).toBe("MEDIUM");
    expect(spy).toHaveBeenCalledWith({ queryKey: [...customer360Key({ id: "user-1", organization: { id: "org-1" }, roles: state.roles, permissions: state.permissions } as never), "profile", "customer-1"] });
  });
  it("preserves and displays an unknown priority", async () => {
    state.priority = "UNKNOWN"; state.populated = true; window.history.replaceState({}, "", "/app/nhiem-vu");
    const list = show(<TaskList />); expect(await within(await screen.findByRole("table")).findByText("UNKNOWN")).toBeVisible();
    list.unmount(); show(<TaskForm edit />);
    const priority = await screen.findByLabelText("Ưu tiên *");
    expect(priority).toHaveValue("UNKNOWN"); expect(screen.getByRole("option", { name: "UNKNOWN (không hợp lệ)" })).toBeVisible();
  });
  it.each([["interaction", InteractionForm], ["task", TaskForm]])("shows server validation notice once in %s", async (kind, Component) => {
    state.reject = new ApiError(400, "VALIDATION_ERROR", "invalid", [{ field: kind === "interaction" ? "subject" : "title", message: "Trường không hợp lệ" }]);
    show(<Component edit />);
    await screen.findByLabelText("Tiêu đề *");
    fireEvent.click(screen.getByRole("button", { name: kind === "interaction" ? "Lưu tương tác" : "Lưu nhiệm vụ" }));
    await screen.findByText("Trường không hợp lệ");
    expect(screen.getAllByText("Vui lòng kiểm tra các trường được đánh dấu.")).toHaveLength(1);
  });
});
describe("Interaction labels and codes", () => {
  it("shows labels on edit and submits the selected codes", async () => {
    show(<InteractionForm edit />);
    const type = await screen.findByLabelText("Loại *"); const channel = screen.getByLabelText("Kênh *");
    expect(type).toHaveValue("Cuộc gọi"); expect(channel).toHaveValue("Điện thoại");
    expect(type).toHaveAccessibleDescription(/Chọn một gợi ý/); expect(channel).toHaveAccessibleDescription(/Chọn một gợi ý/);
    fireEvent.change(type, { target: { value: "Cuộc gặp" } });
    fireEvent.change(channel, { target: { value: "Telegram" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu tương tác" }));
    await waitFor(() => expect(state.calls.some(([url, init]) => url.includes("/interactions/item-1") && init?.method === "PATCH")).toBe(true));
    const payload = JSON.parse(String(state.calls.find(([url, init]) => url.includes("/interactions/item-1") && init?.method === "PATCH")![1]?.body));
    expect(payload.type).toBe("MEETING"); expect(payload.channel).toBe("TELEGRAM");
  });
  it("preserves custom codes while editing and saving", async () => {
    state.interactionType = "CUSTOM_TYPE"; state.interactionChannel = "CUSTOM_CHANNEL";
    show(<InteractionForm edit />);
    expect(await screen.findByLabelText("Loại *")).toHaveValue("CUSTOM_TYPE");
    expect(screen.getByLabelText("Kênh *")).toHaveValue("CUSTOM_CHANNEL");
    fireEvent.click(screen.getByRole("button", { name: "Lưu tương tác" }));
    await waitFor(() => expect(state.calls.some(([url, init]) => url.includes("/interactions/item-1") && init?.method === "PATCH")).toBe(true));
    const payload = JSON.parse(String(state.calls.find(([url, init]) => url.includes("/interactions/item-1") && init?.method === "PATCH")![1]?.body));
    expect(payload.type).toBe("CUSTOM_TYPE"); expect(payload.channel).toBe("CUSTOM_CHANNEL");
  });
  it("filters by selected labels using codes and preserves custom codes", async () => {
    window.history.replaceState({}, "", "/app/tuong-tac"); show(<InteractionList />);
    const type = await screen.findByLabelText("Loại"); const channel = screen.getByLabelText("Kênh");
    expect(type).toHaveAccessibleDescription(/Chọn gợi ý/); expect(channel).toHaveAccessibleDescription(/Chọn gợi ý/);
    fireEvent.change(type, { target: { value: "Cuộc gọi" } });
    fireEvent.change(channel, { target: { value: "Zalo mô phỏng" } });
    await waitFor(() => expect(state.calls.some(([url]) => url.includes("/interactions?") && url.includes("type=CALL") && url.includes("channel=ZALO_SIM"))).toBe(true));
    expect(type).toHaveValue("Cuộc gọi"); expect(channel).toHaveValue("Zalo mô phỏng");
    fireEvent.change(type, { target: { value: "CUSTOM_TYPE" } });
    await waitFor(() => expect(state.calls.some(([url]) => url.includes("type=CUSTOM_TYPE"))).toBe(true));
  });
  it("keeps a partially typed Vietnamese label local instead of sending an invalid filter", async () => {
    window.history.replaceState({}, "", "/app/tuong-tac"); show(<InteractionList />);
    const type = await screen.findByLabelText("Loại");
    const before = state.calls.length;
    fireEvent.change(type, { target: { value: "Cuộc" } });
    expect(type).toHaveValue("Cuộc"); expect(type).toHaveAttribute("aria-invalid", "true");
    expect(type).toHaveAccessibleDescription(/nhập mã hợp lệ để lọc/);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(state.calls.slice(before).some(([url]) => url.includes("type=Cu"))).toBe(false);
    fireEvent.change(type, { target: { value: "Cuộc gọi" } });
    await waitFor(() => expect(state.calls.some(([url]) => url.includes("type=CALL"))).toBe(true));
    expect(type).toHaveAttribute("aria-invalid", "false");
    fireEvent.change(type, { target: { value: "" } });
    await waitFor(() => expect(state.calls.slice(-1)[0][0]).not.toContain("type="));
  });
});
describe("W06 subject references", () => {
  it("localizes known interaction codes in list, mobile and detail while preserving custom codes", async () => {
    state.populated = true;
    const list = show(<InteractionList />);
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Cuộc gọi")).toBeVisible();
    expect(within(table).getByText("Điện thoại")).toBeVisible();
    expect(list.container.querySelector(".offering-mobile-card")).toHaveTextContent("Cuộc gọi · Điện thoại");
    list.unmount();
    show(<InteractionDetail />);
    await screen.findByRole("heading", { name: "TEST-W06" });
    expect(screen.getByText("Cuộc gọi")).toBeVisible();
    expect(screen.getByText("Điện thoại")).toBeVisible();
    expect(interactionTypeLabel("CARE_FOLLOW_UP")).toBe("Theo dõi chăm sóc");
    expect(interactionTypeLabel("CUSTOM_TYPE")).toBe("CUSTOM_TYPE");
    expect(interactionChannelLabel("TELEGRAM")).toBe("Telegram");
    expect(interactionChannelLabel("MESSENGER")).toBe("Messenger");
    expect(interactionChannelLabel("ZALO_SIM")).toBe("Zalo mô phỏng");
    expect(interactionChannelLabel("CUSTOM_CHANNEL")).toBe("CUSTOM_CHANNEL");
    expect(interactionTypeLabel("constructor")).toBe("constructor");
  });
  it("shows references without links when the corresponding permission is absent", () => {
    state.permissions = []; const item = { customerId: "customer-1", leadId: null, opportunityId: "opp-1", customer: { id: "customer-1", name: "Khách mẫu" }, opportunity: { id: "opp-1", title: null } };
    const view = show(<><WorkSubject item={item} /><WorkOpportunity item={item} /></>);
    expect(view.container).toHaveTextContent("Khách mẫu"); expect(view.container).toHaveTextContent("Cơ hội liên quan"); expect(view.container.querySelector("a")).toBeNull();
    view.unmount();
    const leadView = show(<WorkSubject item={{ customerId: null, leadId: "lead-1", opportunityId: null, lead: { id: "lead-1", name: "Lead mẫu" } }} />);
    expect(leadView.container).toHaveTextContent("Lead mẫu"); expect(screen.queryByRole("link")).toBeNull();
  });
  it("does not link an opportunity whose title was redacted despite the read permission", () => {
    state.roles = ["DATA_STAFF"]; state.permissions = ["opportunity.read"];
    const view = show(<WorkOpportunity item={{ customerId: null, leadId: null, opportunityId: "opp-1", opportunity: { id: "opp-1", title: null } }} />);
    expect(view.container).toHaveTextContent("Cơ hội liên quan"); expect(screen.queryByRole("link")).toBeNull();
  });
  it("hides subject links for Data Staff even when customer.read or lead.read is present, and shows Customer 360 link on details when customer_360.read is present", async () => {
    state.roles = ["DATA_STAFF"]; state.permissions = ["interaction.read", "task.manage", "customer.read", "lead.read", "customer_360.read"];
    const subjectView = show(<><WorkSubject item={{ customerId: "customer-1", leadId: null, opportunityId: null, customer: { id: "customer-1", name: "Khách mẫu" } }} /><WorkSubject item={{ customerId: null, leadId: "lead-1", opportunityId: null, lead: { id: "lead-1", name: "Lead mẫu" } }} /></>);
    expect(subjectView.container).toHaveTextContent("Khách mẫu");
    expect(subjectView.container).toHaveTextContent("Lead mẫu");
    expect(subjectView.container.querySelector("a")).toBeNull();
    subjectView.unmount();
    const interactionView = show(<InteractionDetail />);
    expect(await screen.findByRole("link", { name: "Xem hồ sơ 360" })).toHaveAttribute("href", "/app/khach-hang-360/customer-1");
    expect(screen.queryByRole("link", { name: "Chưa cập nhật" })).toBeNull();
    interactionView.unmount();
    const taskView = show(<TaskDetail />);
    expect(await screen.findByRole("link", { name: "Xem hồ sơ 360" })).toHaveAttribute("href", "/app/khach-hang-360/customer-1");
    expect(screen.queryByRole("link", { name: "Chưa cập nhật" })).toBeNull();
    taskView.unmount();
    state.roles = ["SALES_REP"]; state.permissions = ["interaction.read", "task.manage", "customer.read"];
    const no360View = show(<TaskDetail />);
    expect(await screen.findByRole("link", { name: "Chưa cập nhật" })).toHaveAttribute("href", "/app/khach-hang/customer-1");
    expect(screen.queryByRole("link", { name: "Xem hồ sơ 360" })).toBeNull();
    no360View.unmount();
  });
  it("only requests open lead statuses", async () => {
    show(<InteractionForm />); fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "lead" } });
    await screen.findByRole("option", { name: "Lead mẫu" }); await screen.findByRole("option", { name: "Lead đủ điều kiện" });
    expect(state.calls.some(([url]) => url.includes("/leads?") && url.includes("status=NEW"))).toBe(true);
    expect(state.calls.some(([url]) => url.includes("/leads?") && url.includes("status=QUALIFIED"))).toBe(true);
    expect(state.calls.filter(([url]) => url.includes("/leads?")).every(([url]) => !url.includes("CONVERTED") && !url.includes("DISQUALIFIED"))).toBe(true);
  });
  it.each([["interaction", InteractionForm], ["task", TaskForm]])("shows the converted customer after a closed lead error in %s", async (kind, Component) => {
    state.permissions.push("lead.read"); state.reject = new ApiError(409, "LEAD_CLOSED", "closed"); show(<Component />);
    fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "lead" } });
    await screen.findByRole("option", { name: "Lead mẫu" }); fireEvent.change(screen.getByLabelText("Lead"), { target: { value: "lead-1" } });
    fireEvent.change(screen.getByLabelText("Tiêu đề *"), { target: { value: "Ví dụ" } });
    if (kind === "interaction") fireEvent.change(screen.getByLabelText("Nội dung *"), { target: { value: "Ví dụ" } });
    else fireEvent.change(screen.getByLabelText("Hạn *"), { target: { value: "04/11/2026 12:00" } });
    fireEvent.click(screen.getByRole("button", { name: kind === "interaction" ? "Lưu tương tác" : "Lưu nhiệm vụ" }));
    expect(await screen.findByText(/Lead đã đóng; hãy chọn khách hàng đã chuyển đổi/)).toBeVisible();
    expect(await screen.findByRole("link", { name: "Xem khách hàng" })).toHaveAttribute("href", "/app/khach-hang/customer-2");
  });
  it.each([["interaction", InteractionList], ["task", TaskList]])("shows the subject in the %s table and mobile card", async (_, Component) => {
    state.populated = true; window.history.replaceState({}, "", "/app/test");
    const view = show(<Component />);
    const table = await screen.findByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Đối tượng" })).toBeInTheDocument();
    expect(within(table).getByRole("link", { name: "Khách mẫu" })).toHaveAttribute("href", "/app/khach-hang/customer-1");
    const card = view.container.querySelector(".offering-mobile-card")!;
    expect(within(card as HTMLElement).getByRole("link", { name: "Khách mẫu" })).toHaveAttribute("href", "/app/khach-hang/customer-1");
  });
  it("loads and selects opportunities using a lead filter", async () => {
    state.permissions.push("opportunity.read"); show(<InteractionForm />);
    fireEvent.change(screen.getByLabelText("Loại đối tượng"), { target: { value: "lead" } });
    await screen.findByRole("option", { name: "Lead mẫu" });
    fireEvent.change(screen.getByLabelText("Lead"), { target: { value: "lead-1" } });
    await screen.findByRole("option", { name: "Cơ hội mẫu" });
    fireEvent.change(screen.getByLabelText("Cơ hội bán hàng (tùy chọn)"), { target: { value: "opp-1" } });
    expect(screen.getByLabelText("Cơ hội bán hàng (tùy chọn)")).toHaveValue("opp-1");
    expect(state.calls.some(([url]) => url.includes("/opportunities?") && url.includes("leadId=lead-1") && !url.includes("customerId="))).toBe(true);
  });
  it("renders old responses without named fields safely", async () => {
    show(<InteractionDetail />);
    expect(await screen.findByRole("link", { name: "Chưa cập nhật" })).toHaveAttribute("href", "/app/khach-hang/customer-1");
    expect(screen.getByText("Cơ hội: Không có")).toBeInTheDocument();
  });
  it.each([["interaction", InteractionForm], ["task", TaskForm]])("preselects valid customer or lead from URL in %s form", async (_, Component) => {
    window.history.replaceState({}, "", "/app/test?customerId=22222222-2222-4222-8222-222222222222");
    const first = show(<Component />);
    expect(await screen.findByRole("option", { name: "Khách ngoài trang đầu" })).toBeVisible();
    expect(screen.getByLabelText("Khách hàng")).toHaveValue("22222222-2222-4222-8222-222222222222");
    first.unmount();
    window.history.replaceState({}, "", "/app/test?leadId=33333333-3333-4333-8333-333333333333");
    const second = show(<Component />);
    expect(await screen.findByRole("option", { name: "Lead URL" })).toBeVisible();
    expect(screen.getByLabelText("Loại đối tượng")).toHaveValue("lead");
    expect(screen.getByLabelText("Lead")).toHaveValue("33333333-3333-4333-8333-333333333333");
    second.unmount();
  });
  it.each([["interaction", InteractionForm], ["task", TaskForm]])("rejects invalid or out-of-scope URL subject IDs without crashing in %s form", async (_, Component) => {
    window.history.replaceState({}, "", "/app/test?customerId=not-a-uuid");
    const invalidView = show(<Component />);
    expect(await screen.findByText(/Mã đối tượng trên đường dẫn không hợp lệ/)).toBeVisible();
    expect(screen.getByLabelText("Khách hàng")).toHaveValue("");
    expect(state.calls.some(([url]) => url.includes("not-a-uuid"))).toBe(false);
    invalidView.unmount();
    state.calls = [];
    window.history.replaceState({}, "", "/app/test?customerId=99999999-9999-4999-8999-999999999999");
    const missingView = show(<Component />);
    expect(await screen.findByText(/không tồn tại hoặc nằm ngoài phạm vi truy cập/)).toBeVisible();
    expect(screen.getByLabelText("Khách hàng")).toHaveValue("");
    missingView.unmount();
    state.calls = [];
    window.history.replaceState({}, "", "/app/test?leadId=44444444-4444-4444-8444-444444444444");
    const closedView = show(<Component />);
    expect(await screen.findByText(/Lead trên đường dẫn đã đóng/)).toBeVisible();
    expect(screen.getByLabelText("Lead")).toHaveValue("");
    closedView.unmount();
  });
});
describe("W06 access and time", () => {
  it("converts Vietnam local times across midnight", () => { expect(vietnamDateTimeToInstant("04/11/2026 00:30")).toBe("2026-11-03T17:30:00.000Z"); expect(instantToVietnamDateTime("2026-11-03T17:30:00Z")).toBe("04/11/2026 00:30"); });
  it("maps 404 and network failures to friendly messages", () => { expect(workError(new ApiError(404, "NOT_FOUND", "missing"))).toBe("Không tìm thấy dữ liệu."); expect(workError(new ApiError(503, "NETWORK_ERROR", "offline"))).toContain("Không thể kết nối"); });
  it("only exposes menus with permissions", () => { expect(implementedNavigation(["interaction.read"], ["DATA_STAFF"]).some(item => item.route === "/app/tuong-tac")).toBe(true); expect(implementedNavigation([], ["SALES_REP"]).some(item => item.route === "/app/nhiem-vu")).toBe(false); });
  it("does not let Admin open create routes", () => { state.roles = ["ADMIN"]; const view = show(<InteractionForm />); expect(screen.getByText("Không có quyền truy cập")).toBeVisible(); view.unmount(); show(<TaskForm />); expect(screen.getByText("Không có quyền truy cập")).toBeVisible(); });
  it("shows redacted interaction to Data Staff", async () => { state.roles = ["DATA_STAFF"]; state.permissions = ["interaction.read"]; state.hidden = true; show(<InteractionDetail />); expect(await screen.findByRole("heading", { name: "Nội dung bị ẩn theo quyền" })).toBeVisible(); });
  it("skips subject API requests and explains when Data Staff lacks customer/lead permission", async () => {
    state.roles = ["DATA_STAFF"]; state.permissions = ["interaction.read"]; state.subjectForbidden = true;
    show(<InteractionList />);
    expect(await screen.findByText("Tài khoản của bạn không có quyền xem danh sách khách hàng/Lead.")).toBeVisible();
    expect(screen.getByLabelText("Khách hàng")).toBeDisabled();
    expect(screen.getByLabelText("Tìm đối tượng")).toBeDisabled();
    expect(screen.getByLabelText("Loại")).toHaveAttribute("placeholder", "VD: Cuộc gọi, Email, Ghi chú…");
    expect(screen.getByLabelText("Kênh")).toHaveAttribute("placeholder", "VD: Điện thoại, Email, Zalo, Messenger…");
    expect(state.calls.some(([url]) => url.includes("/customers") || url.includes("/leads"))).toBe(false);
  });
  it("hides SALES_ONLY without sensitive permission", () => { state.roles = ["CUSTOMER_CARE"]; state.permissions = ["interaction.read", "interaction.write", "customer.read"]; show(<InteractionForm />); expect(screen.queryByRole("option", { name: "Chỉ bán hàng" })).toBeNull(); });
});
describe("W06 forms and actions", () => {
  it("validates required interaction fields and associates the errors", async () => { show(<InteractionForm />); await screen.findByRole("option", { name: "Khách mẫu" }); fireEvent.click(screen.getByRole("button", { name: "Lưu tương tác" })); expect(screen.getByLabelText("Tiêu đề *")).toHaveAttribute("aria-invalid", "true"); expect(screen.getByText("Nhập nội dung.")).toBeVisible(); });
  it("attaches interaction validation returned by the server", async () => { state.reject = new ApiError(400, "VALIDATION_ERROR", "invalid", [{ field: "channel", message: "Mã kênh không hợp lệ" }]); show(<InteractionForm />); await screen.findByRole("option", { name: "Khách mẫu" }); fireEvent.change(screen.getByLabelText("Khách hàng"), { target: { value: "customer-1" } }); expect(screen.getByLabelText("Khách hàng")).toHaveValue("customer-1"); fireEvent.change(screen.getByLabelText("Tiêu đề *"), { target: { value: "TEST-W06" } }); expect(screen.getByLabelText("Khách hàng")).toHaveValue("customer-1"); fireEvent.change(screen.getByLabelText("Nội dung *"), { target: { value: "Nội dung mẫu" } }); expect(screen.getByLabelText("Khách hàng")).toHaveValue("customer-1"); fireEvent.click(screen.getByRole("button", { name: "Lưu tương tác" })); expect(await screen.findByText("Mã kênh không hợp lệ")).toBeVisible(); expect(screen.getByLabelText("Kênh *")).toHaveAttribute("aria-describedby", "work-code-hint work-error-channel"); });
  it("shows server field errors for task owner", async () => { state.roles = ["MANAGER"]; state.permissions.push("identity.user.read"); state.reject = new ApiError(422, "VALIDATION_ERROR", "invalid", [{ field: "ownerUserId", message: "Owner không hợp lệ" }]); show(<TaskForm />); await screen.findByRole("option", { name: "Khách mẫu" }); fireEvent.change(screen.getByLabelText("Khách hàng"), { target: { value: "customer-1" } }); fireEvent.change(screen.getByLabelText("Tiêu đề *"), { target: { value: "Nhiệm vụ" } }); fireEvent.change(screen.getByLabelText("Hạn *"), { target: { value: "04/11/2026 12:00" } }); await screen.findByRole("option", { name: "Nhân viên mẫu" }); fireEvent.change(screen.getByLabelText("Người phụ trách *"), { target: { value: "owner-1" } }); fireEvent.click(screen.getByRole("button", { name: "Lưu nhiệm vụ" })); expect(await screen.findByText("Owner không hợp lệ")).toBeVisible(); expect(screen.getByLabelText("Người phụ trách *")).toHaveAttribute("aria-invalid", "true"); });
  it("hides task actions after completion", async () => { state.taskStatus = "DONE"; show(<TaskDetail />); await screen.findByRole("heading", { name: "TEST-W06" }); expect(screen.queryByRole("link", { name: "Chỉnh sửa" })).toBeNull(); expect(screen.queryByRole("button", { name: "Giao lại" })).toBeNull(); });
  it("requires a result and restores focus after Escape", async () => { show(<TaskDetail />); const button = await screen.findByRole("button", { name: "Hoàn tất" }); button.focus(); fireEvent.click(button); const dialog = screen.getByRole("dialog"); fireEvent.click(within(dialog).getByRole("button", { name: "Xác nhận" })); expect(within(dialog).getByText("Vui lòng nhập thông tin bắt buộc.")).toBeVisible(); fireEvent.keyDown(dialog, { key: "Escape" }); await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull()); expect(button).toHaveFocus(); });
  it("only shows reassignment for a permitted manager", async () => { state.roles = ["MANAGER"]; state.permissions.push("identity.user.read"); show(<TaskDetail />); expect(await screen.findByRole("button", { name: "Giao lại" })).toBeVisible(); });
  it("reassigns a task using the selected owner and version", async () => { state.roles = ["MANAGER"]; state.permissions.push("identity.user.read"); show(<TaskDetail />); fireEvent.click(await screen.findByRole("button", { name: "Giao lại" })); const dialog = screen.getByRole("dialog"); await within(dialog).findByRole("option", { name: "Nhân viên mẫu" }); fireEvent.change(within(dialog).getByLabelText("Người phụ trách *"), { target: { value: "owner-1" } }); fireEvent.click(within(dialog).getByRole("button", { name: "Xác nhận" })); await waitFor(() => expect(state.calls.some(([url]) => url.endsWith("/assign"))).toBe(true)); const body = JSON.parse(String(state.calls.find(([url]) => url.endsWith("/assign"))![1]?.body)); expect(body).toMatchObject({ ownerUserId: "owner-1", expectedUpdatedAt: "2026-11-03T00:00:00Z" }); });
  it("keeps the interaction draft and offers reload on conflict", async () => { state.reject = new ApiError(409, "INTERACTION_CHANGED", "changed"); show(<InteractionForm edit />); const title = await screen.findByLabelText("Tiêu đề *"); fireEvent.change(title, { target: { value: "Bản nháp" } }); fireEvent.click(screen.getByRole("button", { name: "Lưu tương tác" })); expect(await screen.findByRole("button", { name: "Tải lại" })).toBeVisible(); expect(title).toHaveValue("Bản nháp"); });
  it("shows a task state conflict with a reload control", async () => { state.reject = new ApiError(409, "TASK_STATE_CONFLICT", "changed"); show(<TaskDetail />); fireEvent.click(await screen.findByRole("button", { name: "Bắt đầu" })); fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xác nhận" })); expect(await within(screen.getByRole("dialog")).findByRole("button", { name: "Tải lại" })).toBeVisible(); });
  it("keeps the selected interaction filter in the URL", async () => { window.history.replaceState({}, "", "/app/tuong-tac"); show(<InteractionList />); await screen.findByText("Không có tương tác phù hợp"); fireEvent.change(screen.getByLabelText("Loại"), { target: { value: "CALL" } }); await waitFor(() => expect(new URLSearchParams(window.location.search).get("type")).toBe("CALL")); expect(state.calls.some(([url]) => url.includes("/interactions?") && url.includes("type=CALL"))).toBe(true); });
  it("filters tasks by status and renders mobile card container", async () => { window.history.replaceState({}, "", "/app/nhiem-vu"); const view = show(<TaskList />); await screen.findByText("Không có nhiệm vụ phù hợp"); fireEvent.click(screen.getByRole("button", { name: "Chưa bắt đầu" })); await waitFor(() => expect(new URLSearchParams(window.location.search).get("status")).toBe("OPEN")); await waitFor(() => expect(view.container.querySelector(".offering-mobile-cards")).not.toBeNull()); });
  it.each([["Bắt đầu", "start"], ["Hoàn tất", "complete"], ["Hủy nhiệm vụ", "cancel"]])("sends task action %s", async (label, command) => { show(<TaskDetail />); fireEvent.click(await screen.findByRole("button", { name: label })); const dialog = screen.getByRole("dialog"); if (command !== "start") fireEvent.change(within(dialog).getByLabelText(command === "complete" ? "Kết quả *" : "Lý do *"), { target: { value: "Nội dung mẫu" } }); fireEvent.click(within(dialog).getByRole("button", { name: "Xác nhận" })); await waitFor(() => expect(state.calls.some(([url, init]) => url.endsWith(`/${command}`) && init?.method === "POST")).toBe(true)); const body = JSON.parse(String(state.calls.find(([url]) => url.endsWith(`/${command}`))![1]?.body)); expect(body.expectedUpdatedAt).toBe("2026-11-03T00:00:00Z"); });
  it("traps keyboard focus in the task dialog", async () => { show(<TaskDetail />); fireEvent.click(await screen.findByRole("button", { name: "Hoàn tất" })); const dialog = screen.getByRole("dialog"); const controls = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)')]; controls[0].focus(); fireEvent.keyDown(controls[0], { key: "Tab", shiftKey: true }); expect(controls.at(-1)).toHaveFocus(); });
  it("keeps a task draft on version conflict", async () => { state.reject = new ApiError(409, "TASK_CHANGED", "changed"); show(<TaskForm edit />); const title = await screen.findByLabelText("Tiêu đề *"); fireEvent.change(title, { target: { value: "Bản nháp" } }); fireEvent.click(screen.getByRole("button", { name: "Lưu nhiệm vụ" })); expect(await screen.findByRole("button", { name: "Tải lại" })).toBeVisible(); expect(title).toHaveValue("Bản nháp"); });
});

it("labels system-generated interactions and tasks in the lists",async()=>{
  state.systemActor=true;state.populated=true;window.history.replaceState({},"","/app/tuong-tac");const first=show(<InteractionList/>);
  expect(within(await screen.findByRole("table")).getByText("Hệ thống")).toBeVisible();first.unmount();window.history.replaceState({},"","/app/nhiem-vu");show(<TaskList/>);
  expect(within(await screen.findByRole("table")).getByText(/Do Hệ thống tạo/)).toBeVisible();
});
