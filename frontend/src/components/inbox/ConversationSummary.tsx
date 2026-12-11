import { Avatar } from "@/components/ui/Avatar";
import { ChannelChip } from "@/components/ui/ChannelChip";
import { StatusPill, statusTone } from "@/components/ui/StatusPill";
import { fullDateTime, relativeTime } from "@/lib/chat-time";

export type ConversationSummaryData = { channelType: string; channelName: string; status?: string; leadId?: string | null; customerId?: string | null; lastMessageAt: string | null; lastMessagePreview: string | null; lastMessageDirection?: string | null };
export const conversationStatusLabel = (value: string) => ({ OPEN: "Đang mở", PENDING: "Đang chờ", CLOSED: "Đã đóng" }[value] ?? value);
export const previewText = (value: string | null) => { if (!value) return "Chưa có tin nhắn"; const trimmed = value.trimEnd(); return Array.from(trimmed).length >= 80 && !trimmed.endsWith("…") ? `${trimmed}…` : value; };

/** Card body shared by the inbox list and the overview panel. */
export function ConversationSummary({ item }: { item: ConversationSummaryData }) {
  return <>
    <Avatar name={item.channelName} decorative />
    <span className="conversation-body">
      <span className="conversation-first-line"><strong className="conversation-preview">{previewText(item.lastMessagePreview)}</strong><time className="conversation-time" dateTime={item.lastMessageAt ?? undefined} title={fullDateTime(item.lastMessageAt)}>{relativeTime(item.lastMessageAt)}</time></span>
      <span className="inbox-conversation-meta"><ChannelChip channel={item.channelType} />{item.status && <StatusPill tone={statusTone(item.status)}>{conversationStatusLabel(item.status)}</StatusPill>}{item.lastMessageDirection === "INBOUND" && <span className="conversation-waiting">Chờ phản hồi</span>}</span>
      <span className="conversation-linked" title={item.channelName}>{item.channelName}{item.customerId !== undefined && <> · <span>{!item.customerId && !item.leadId ? "Chưa gắn hồ sơ" : "Đã gắn hồ sơ"}</span></>}</span>
    </span>
  </>;
}
