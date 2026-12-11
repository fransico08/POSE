import type { Metadata } from "next";
import { RolePermissions } from "@/components/admin/RolePermissions";

export const metadata: Metadata = {
  title: "Vai trò & quyền",
};

export default function RolesPage() {
  return <RolePermissions />;
}
