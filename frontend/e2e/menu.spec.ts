import { expect, test } from "@playwright/test";
import { authPath } from "./helpers";

// W10 + DEC-48: Đối chiếu roles-authorization-v1 §2–3, DEC-11/12/15/48, V12/V13 và /api/session/me;
// danh sách chưa triển khai luôn ẩn.
const futureItems = ["Bàn giao khách hàng", "Yêu cầu hỗ trợ", "Nhập dữ liệu", "Nhóm"];
const adminOnlyItems = ["Người dùng", "Vai trò & quyền", "Kênh hội thoại"];
const allAdminItems = ["Người dùng", "Vai trò & quyền", "Nhật ký hệ thống", "Kênh hội thoại", "Quản trị AI"];
const expectations: Record<string, { shown: string[]; hidden: string[] }> = {
  // ADMIN: có đầy đủ quyền nghiệp vụ và quản trị (identity.user.manage, identity.role.manage, audit.read, channel.manage, ai.admin, ai.metrics.read).
  admin: {
    shown: ["Hội thoại", "Tổng quan", "Sản phẩm & dịch vụ", "Phân công sản phẩm", "Lead", "Khách hàng", "Cơ hội bán hàng", "Tương tác", "Nhiệm vụ", "Hồ sơ khách hàng 360", ...allAdminItems],
    hidden: [...futureItems],
  },
  // MANAGER: có audit.read; không có identity.user.manage, identity.role.manage, channel.manage, ai.admin/ai.metrics.read.
  mgr: {
    shown: ["Hội thoại", "Tổng quan", "Sản phẩm & dịch vụ", "Phân công sản phẩm", "Lead", "Khách hàng", "Cơ hội bán hàng", "Tương tác", "Nhiệm vụ", "Hồ sơ khách hàng 360", "Nhật ký hệ thống"],
    hidden: [...adminOnlyItems, "Quản trị AI", ...futureItems],
  },
  // SALES_REP: không có sales_assignment.manage và không có quyền quản trị.
  s01: {
    shown: ["Hội thoại", "Tổng quan", "Sản phẩm & dịch vụ", "Lead", "Khách hàng", "Cơ hội bán hàng", "Tương tác", "Nhiệm vụ", "Hồ sơ khách hàng 360"],
    hidden: ["Phân công sản phẩm", ...allAdminItems, ...futureItems],
  },
  // SALES_REP + CUSTOMER_CARE: hợp permission hai role; không có sales_assignment.manage và không có quyền quản trị.
  s02: {
    shown: ["Hội thoại", "Tổng quan", "Sản phẩm & dịch vụ", "Lead", "Khách hàng", "Cơ hội bán hàng", "Tương tác", "Nhiệm vụ", "Hồ sơ khách hàng 360"],
    hidden: ["Phân công sản phẩm", ...allAdminItems, ...futureItems],
  },
  // CUSTOMER_CARE: không có quyền quản trị.
  care: {
    shown: ["Hội thoại", "Tổng quan", "Khách hàng", "Tương tác", "Nhiệm vụ", "Hồ sơ khách hàng 360"],
    hidden: ["Sản phẩm & dịch vụ", "Phân công sản phẩm", "Lead", "Cơ hội bán hàng", ...allAdminItems, ...futureItems],
  },
  // DATA_STAFF: có interaction.read, customer_360.read, audit.read, ai.metrics.read (V12); không có quyền quản trị khác.
  data: {
    shown: ["Tổng quan", "Tương tác", "Hồ sơ khách hàng 360", "Nhật ký hệ thống", "Quản trị AI"],
    hidden: ["Hội thoại", "Sản phẩm & dịch vụ", "Phân công sản phẩm", "Lead", "Khách hàng", "Cơ hội bán hàng", "Nhiệm vụ", ...adminOnlyItems, ...futureItems],
  },
};

for (const [role, expected] of Object.entries(expectations)) {
  test.describe(`menu permissions: ${role}`, () => {
    test.use({ storageState: authPath(role) });
    test("shows the independently specified menu", async ({ page }) => {
      await page.goto("/app");
      const nav = page.getByRole("navigation", { name: "Điều hướng chính" }).first();
      await expect(nav).toBeVisible();
      const session = await page.request.get("/api/session/me");
      expect(session.ok()).toBeTruthy();
      const body = await session.json();
      expect(body.user.permissions).toContain("dashboard.read");
      const shown = [...expected.shown, "Báo cáo"];
      for (const label of shown) await expect(nav.getByRole("link", { name: label, exact: true })).toHaveCount(1);
      for (const label of expected.hidden) await expect(nav.getByRole("link", { name: label, exact: true })).toHaveCount(0);
      await expect(nav.getByRole("link")).toHaveCount(shown.length);
      if (["s01", "s02", "care", "data"].includes(role)) {
        await page.goto("/app/phan-cong");
        await expect(page.getByText("Bạn chưa có quyền quản lý phân công")).toBeVisible();
      }
    });
  });
}
