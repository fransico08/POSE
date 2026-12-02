import { ChatBubbleLeftEllipsisIcon, ChatBubbleOvalLeftIcon, PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { channelLabel } from "@/lib/channels";

const icons = { TELEGRAM: PaperAirplaneIcon, MESSENGER: ChatBubbleOvalLeftIcon, ZALO_SIM: ChatBubbleLeftEllipsisIcon } as const;
/** Channel name with a small icon and a light tint; the text always carries the meaning. */
export function ChannelChip({ channel }: { channel: string }) {
  const Icon = icons[channel as keyof typeof icons] ?? ChatBubbleLeftEllipsisIcon;
  return <span className={`channel-chip channel-chip-${channel.toLowerCase().replace(/_/g, "-")}`}><Icon aria-hidden="true" />{channelLabel(channel)}</span>;
}
