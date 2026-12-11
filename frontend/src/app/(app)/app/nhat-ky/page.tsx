import type { Metadata } from "next";
import { AuditLogViewer } from "@/components/admin/AuditLogViewer";

export const metadata: Metadata = {
  title: "Nhật ký hệ thống",
};

export default function AuditLogPage() {
  return <AuditLogViewer />;
}
