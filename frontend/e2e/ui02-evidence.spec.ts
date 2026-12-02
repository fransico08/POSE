import { test } from "@playwright/test";
import { authPath, customers, roleApi } from "./helpers";

// Evidence capture for UI-02. Runs only when UI02_CAPTURE_DIR is set (screenshots of demo data, no credentials).
const dir = process.env.UI02_CAPTURE_DIR;
const suffix = process.env.UI02_CAPTURE_SUFFIX ?? "after";
const VIEWPORTS = [{ name: "1440", width: 1440, height: 900 }, { name: "375", width: 375, height: 812 }] as const;

async function settle(page: import("@playwright/test").Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(600);
}
async function shoot(page: import("@playwright/test").Page, name: string, viewport: string) {
  await page.screenshot({ path: `${dir}/ui02-${name}-${viewport}-${suffix}.png`, fullPage: false });
}

test.describe("ui-02 evidence", () => {
  test.skip(!dir, "UI02_CAPTURE_DIR is not set");
  for (const role of ["mgr", "log-mgr", "ret-mgr"] as const) {
    test.describe(`overview ${role}`, () => {
      test.use({ storageState: authPath(role) });
      test(`captures overview for ${role}`, async ({ page }) => {
        for (const viewport of VIEWPORTS) {
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          await page.goto("/app", { waitUntil: "domcontentloaded" });
          await settle(page);
          await shoot(page, `overview-${role === "mgr" ? "edu" : role.replace("-mgr", "")}`, viewport.name);
        }
      });
    });
  }
  test.describe("manager pages", () => {
    test.use({ storageState: authPath("mgr") });
    test("captures inbox, customer 360, reports and leads", async ({ page }) => {
      const api = await roleApi("mgr");
      const list = await customers(api).catch(() => []);
      await api.dispose();
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto("/app/hoi-thoai", { waitUntil: "domcontentloaded" });
        await settle(page);
        const first = page.locator(".inbox-conversation").first();
        if (await first.isVisible().catch(() => false)) { await first.click(); await settle(page); }
        await shoot(page, "inbox", viewport.name);
        if (list[0]) { await page.goto(`/app/khach-hang-360/${list[0].id}`, { waitUntil: "domcontentloaded" }); await settle(page); await shoot(page, "customer360", viewport.name); }
        await page.goto("/app/bao-cao", { waitUntil: "domcontentloaded" }); await settle(page); await shoot(page, "reports", viewport.name);
        await page.goto("/app/lead", { waitUntil: "domcontentloaded" }); await settle(page); await shoot(page, "leads", viewport.name);
      }
    });
  });
});
