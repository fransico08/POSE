import { dayLabel, fullDateTime, sameDay, timeOfDay } from "@/lib/chat-time";

export type ChatMessage = { id: string; direction: string; content: string; deliveryStatus: string; occurredAt: string };
const deliveryLabel = (status: string) => status === "SENT" ? "Đã gửi" : status === "RECEIVED" ? "Đã nhận" : status;

/** One bubble: customer on the left, staff on the right. Keeps id inbox-message-* so Copilot sources can focus it. */
export function MessageBubble({ message }: { message: ChatMessage }) {
  const inbound = message.direction === "INBOUND";
  return <li id={`inbox-message-${message.id}`} tabIndex={-1} className={`inbox-bubble ${inbound ? "inbox-message-in" : "inbox-message-out"}`}>
    <p className="inbox-bubble-meta"><strong>{inbound ? "Khách hàng" : "Nhân viên"}</strong> · <time dateTime={message.occurredAt} title={fullDateTime(message.occurredAt)}>{timeOfDay(message.occurredAt)}</time> · {deliveryLabel(message.deliveryStatus)}</p>
    <p className="inbox-message-text">{message.content}</p>
  </li>;
}
/** Bubbles with a "Hôm nay / Hôm qua / dd/MM/yyyy" separator whenever the day changes. */
export function MessageList({ messages, now }: { messages: ChatMessage[]; now?: Date }) {
  return <ol className="inbox-messages" aria-label="Tin nhắn">{messages.flatMap((message, index) => {
    const bubble = <MessageBubble key={message.id} message={message} />;
    return index === 0 || !sameDay(messages[index - 1].occurredAt, message.occurredAt)
      ? [<li key={`day-${message.id}`} className="inbox-day"><span>{dayLabel(message.occurredAt, now)}</span></li>, bubble] : [bubble];
  })}</ol>;
}
