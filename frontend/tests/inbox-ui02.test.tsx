import fs from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MessageList } from "@/components/inbox/MessageBubble";
import { ConversationSummary } from "@/components/inbox/ConversationSummary";
import { dayLabel, relativeTime } from "@/lib/chat-time";

const now = new Date("2026-12-02T08:00:00Z");
const iso = (offsetMinutes: number) => new Date(now.getTime() - offsetMinutes * 60000).toISOString();

describe("chat time helpers", () => {
  it("formats relative time for list cards", () => {
    expect(relativeTime(iso(0), now)).toBe("Vừa xong");
    expect(relativeTime(iso(10), now)).toBe("10 phút");
    expect(relativeTime(iso(180), now)).toBe("3 giờ");
    expect(relativeTime(iso(60 * 24), now)).toBe("Hôm qua");
    expect(relativeTime("2026-11-16T03:00:00Z", now)).toBe("16/11/2026");
    expect(relativeTime(null, now)).toBe("Chưa có tin nhắn");
  });
  it("labels days for separators", () => {
    expect(dayLabel(iso(5), now)).toBe("Hôm nay");
    expect(dayLabel(iso(60 * 24), now)).toBe("Hôm qua");
    expect(dayLabel("2026-11-16T03:00:00Z", now)).toBe("16/11/2026");
  });
});

describe("message bubbles", () => {
  const messages = [
    { id: "a", direction: "INBOUND", content: "Xin chào", deliveryStatus: "RECEIVED", occurredAt: "2026-11-16T03:00:00Z" },
    { id: "b", direction: "OUTBOUND", content: "Chào anh", deliveryStatus: "SENT", occurredAt: "2026-11-16T03:05:00Z" },
    { id: "c", direction: "INBOUND", content: "Cảm ơn", deliveryStatus: "RECEIVED", occurredAt: iso(5) },
  ];
  it("tells customer from staff and keeps focusable source ids", () => {
    render(<MessageList messages={messages} now={now} />);
    const customer = document.getElementById("inbox-message-a")!, staff = document.getElementById("inbox-message-b")!;
    expect(customer).toHaveClass("inbox-message-in");
    expect(staff).toHaveClass("inbox-message-out");
    expect(within(customer).getByText("Khách hàng")).toBeInTheDocument();
    expect(within(staff).getByText("Nhân viên")).toBeInTheDocument();
    expect(within(staff).getByText(/Đã gửi/)).toBeInTheDocument();
    expect(staff).toHaveAttribute("tabindex", "-1");
  });
  it("adds one separator per day", () => {
    render(<MessageList messages={messages} now={now} />);
    expect(screen.getByText("16/11/2026")).toBeInTheDocument();
    expect(screen.getByText("Hôm nay")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").filter(item => item.classList.contains("inbox-day"))).toHaveLength(2);
  });
});

describe("conversation summary", () => {
  it("highlights waiting customers and link state", () => {
    render(<ConversationSummary item={{ channelType: "ZALO_SIM", channelName: "Kênh A", status: "OPEN", leadId: null, customerId: null, lastMessageAt: iso(10), lastMessagePreview: "Xin giá", lastMessageDirection: "INBOUND" }} />);
    expect(screen.getByText("Chờ phản hồi")).toBeInTheDocument();
    expect(screen.getByText("Chưa gắn hồ sơ")).toBeInTheDocument();
    expect(screen.getByText("Zalo mô phỏng")).toBeInTheDocument();
    expect(screen.getByText(/phút|giờ|Hôm qua|Vừa xong|\d{2}\/\d{2}\/\d{4}/)).toHaveAttribute("title");
  });
  it("omits the waiting label when staff replied last", () => {
    render(<ConversationSummary item={{ channelType: "TELEGRAM", channelName: "Kênh B", status: "OPEN", leadId: "l", customerId: null, lastMessageAt: null, lastMessagePreview: null, lastMessageDirection: "OUTBOUND" }} />);
    expect(screen.queryByText("Chờ phản hồi")).not.toBeInTheDocument();
    expect(screen.getByText("Đã gắn hồ sơ")).toBeInTheDocument();
  });
  it("constrains conversation-body to minmax(0, 1fr) so short or long previews never overlap the date column", () => {
    const { container } = render(
      <button type="button" className="inbox-conversation inbox-conversation-card">
        <ConversationSummary item={{ channelType: "TELEGRAM", channelName: "Telegram EDU demo", status: "OPEN", leadId: null, customerId: null, lastMessageAt: "2026-11-20T03:00:00Z", lastMessagePreview: "Cảm ơn bạn đã liên hệ.", lastMessageDirection: "OUTBOUND" }} />
      </button>
    );
    const body = container.querySelector(".conversation-body");
    const preview = container.querySelector(".conversation-preview");
    const time = container.querySelector(".conversation-time");
    expect(body).not.toBeNull();
    expect(preview).not.toBeNull();
    expect(time).not.toBeNull();
    expect(body?.contains(preview!)).toBe(true);
    expect(body?.contains(time!)).toBe(true);
    expect(preview?.parentElement).toBe(time?.parentElement);
    const overviewCss = fs.readFileSync(path.resolve(__dirname, "../src/styles/overview.css"), "utf8");
    expect(overviewCss).toMatch(/\.conversation-body\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(overviewCss).toMatch(/\.conversation-preview\s*\{[^}]*overflow:\s*hidden/);
  });
});
