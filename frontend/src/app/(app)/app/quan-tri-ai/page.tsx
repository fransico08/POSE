import type { Metadata } from "next";
import { AiGovernance } from "@/components/admin/AiGovernance";

export const metadata: Metadata = {
  title: "Quản trị AI",
};

export default function AiGovernancePage() {
  return <AiGovernance />;
}
