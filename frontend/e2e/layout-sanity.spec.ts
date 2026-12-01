import { test, type Page } from "@playwright/test";
import { authPath, checkLayoutSanity, customers, roleApi } from "./helpers";

const ROLES = ["mgr", "s01", "care", "data"] as const;
const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "mobile-375", width: 375, height: 812 },
] as const;

const STATIC_ROUTES = [
  "/app",
  "/app/khach-hang",
  "/app/lead",
  "/app/co-hoi",
  "/app/tuong-tac",
  "/app/nhiem-vu",
  "/app/hoi-thoai",
  "/app/khach-hang-360",
  "/app/bao-cao",
  "/app/san-pham",
  "/app/phan-cong",
] as const;

async function waitPageSettled(page: Page) {
  await page.waitForFunction(() => {
    const busy = Array.from(document.querySelectorAll('[aria-busy="true"]')).some(el => !el.closest("dialog:not([open])"));
    if (busy) return false;
    const statuses = Array.from(document.querySelectorAll('[role="status"]'));
    return !statuses.some(el => {
      if (el.closest("dialog:not([open])")) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const text = el.textContent ?? "";
      return text.includes("Đang tải") || text.includes("Đang kiểm tra");
    });
  }, undefined, { timeout: 5000 }).catch(() => {});
}

for (const role of ROLES) {
  test.describe(`layout sanity: ${role}`, () => {
    test.use({ storageState: authPath(role) });

    test(`checks overflow and button spacing across routes at 1440px and 375px`, async ({ page }, testInfo) => {
      const api = await roleApi(role);
      let firstCustomerId: string | null = null;
      try {
        if (role !== "data") {
          const list = await customers(api);
          firstCustomerId = list[0]?.id ?? null;
        }
      } catch {
        firstCustomerId = null;
      } finally {
        await api.dispose();
      }

      const routes: string[] = [...STATIC_ROUTES];
      if (firstCustomerId) routes.push(`/app/khach-hang-360/${firstCustomerId}`);

      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const route of routes) {
          await page.goto(route, { waitUntil: "domcontentloaded" });
          await waitPageSettled(page);
          if (route === "/app/hoi-thoai") {
            const firstConversation = page.locator(".inbox-conversation").first();
            if (await firstConversation.isVisible().catch(() => false)) {
              await firstConversation.click();
              await waitPageSettled(page);
            }
          }
          await checkLayoutSanity(page, `${role} ${viewport.name} ${route}`);
          if (role === "mgr" && viewport.width === 1440 && firstCustomerId && route === `/app/khach-hang-360/${firstCustomerId}`) {
            await page.screenshot({ path: testInfo.outputPath("customer-360-signals-1440.png"), fullPage: true });
          }
        }
      }
    });
  });
}
