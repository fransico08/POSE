import type { Metadata } from "next";
import { ChannelAccounts } from "@/components/admin/ChannelAccounts";

export const metadata: Metadata = {
  title: "Kênh hội thoại",
};

export default function ChannelsPage() {
  return <ChannelAccounts />;
}
