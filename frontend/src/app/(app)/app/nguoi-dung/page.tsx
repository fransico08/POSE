import type { Metadata } from "next";
import { UserManagement } from "@/components/admin/UserManagement";

export const metadata: Metadata = {
  title: "Người dùng",
};

export default function UsersPage() {
  return <UserManagement />;
}
