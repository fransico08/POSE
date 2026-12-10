import { expect, test, type Page } from "@playwright/test";
import { authPath, checkLayoutSanity, customers, roleApi } from "./helpers";

const ROLES = ["mgr", "s01", "care", "data"] as const;
const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1100", width: 1100, height: 800 },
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

    test(`checks overflow and button spacing across routes at 1440px, 1100px and 375px`, async ({ page }, testInfo) => {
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

const OVERVIEW_VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "tablet-1100", width: 1100, height: 800 },
  { name: "mobile-375", width: 375, height: 812 },
] as const;

test.describe("layout sanity: redesigned overview", () => {
  test.use({ storageState: authPath("mgr") });
  test("overview banner keeps text contrast and the grid never overflows", async ({ page }) => {
    for (const viewport of OVERVIEW_VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/app", { waitUntil: "domcontentloaded" });
      await waitPageSettled(page);
      await checkLayoutSanity(page, `mgr ${viewport.name} /app (redesign)`);
      const result = await page.evaluate(() => {
        const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
        const channel = (value: number) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const luminance = ([r, g, b]: number[]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
        const hero = document.querySelector<HTMLElement>(".overview-hero")!;
        // The overlay is a gradient: read its stops and take the opacity where the text ends
        // (75% across on wide screens; the lightest end on narrow ones, where it runs bottom to top).
        const stops = Array.from(getComputedStyle(hero, "::before").backgroundImage.matchAll(/rgba?\(([^)]+)\)(?:\s+([\d.]+)%)?/g)).map((match, index, all) => ({ rgb: parse(match[1]).slice(0, 3), alpha: parse(match[1])[3] ?? 1, position: match[2] ? Number(match[2]) / 100 : index / Math.max(all.length - 1, 1) }));
        // Opacity of the overlay at a fraction across the banner, then the worst case: a pure white picture pixel under it.
        const underAt = (at: number) => {
          const upper = stops.find(stop => stop.position >= at) ?? stops[stops.length - 1];
          const lower = [...stops].reverse().find(stop => stop.position <= at) ?? stops[0];
          const span = upper.position - lower.position;
          const alpha = span > 0 ? lower.alpha + (upper.alpha - lower.alpha) * ((at - lower.position) / span) : upper.alpha;
          return upper.rgb.map(part => part * alpha + 255 * (1 - alpha));
        };
        const narrow = window.innerWidth <= 720;
        const under = underAt(narrow ? 1 : 0.75);
        // The period picker sits in its own panel, composited over the lightest end of the overlay.
        const periodPanel = parse(getComputedStyle(hero.querySelector(".overview-period")!).backgroundColor);
        const underPeriod = underAt(narrow ? 1 : 1).map((part, index) => periodPanel[index] * (periodPanel[3] ?? 1) + part * (1 - (periodPanel[3] ?? 1)));
        const ratios = Array.from(hero.querySelectorAll<HTMLElement>("h1, p, label, small")).map(el => {
          const [r, g, b] = parse(getComputedStyle(el).color);
          const [light, dark] = [luminance([r, g, b]), luminance(el.closest(".overview-period") ? underPeriod : under)].sort((a, b) => b - a);
          return { text: (el.textContent ?? "").slice(0, 24), ratio: (light + 0.05) / (dark + 0.05) };
        });
        const stat = document.querySelector<HTMLElement>(".pose-stat-featured");
        return { ratios, featuredCount: document.querySelectorAll(".pose-stat-featured").length, h1: document.querySelectorAll("h1").length, hasStat: !!stat };
      });
      for (const entry of result.ratios) expect(entry.ratio, `${viewport.name}: contrast of "${entry.text}"`).toBeGreaterThanOrEqual(4.5);
      expect(result.h1, `${viewport.name}: exactly one h1`).toBe(1);
      expect(result.featuredCount).toBeLessThanOrEqual(1);
    }
  });
});

const ADMIN_ROUTES = [
  { route: "/app/nguoi-dung", heading: "Người dùng", label: "Người dùng", allowed: ["admin"] },
  { route: "/app/vai-tro", heading: "Vai trò & quyền", label: "Vai trò & quyền", allowed: ["admin"] },
  { route: "/app/nhat-ky", heading: "Nhật ký hệ thống", label: "Nhật ký hệ thống", allowed: ["admin", "mgr"] },
  { route: "/app/kenh", heading: "Kênh hội thoại", label: "Kênh hội thoại", allowed: ["admin"] },
  { route: "/app/quan-tri-ai", heading: "Quản trị AI", label: "Quản trị AI", allowed: ["admin"] },
] as const;

for (const role of ["admin", "mgr", "s01"] as const) {
  test.describe(`layout sanity: admin screens (${role})`, () => {
    test.use({ storageState: authPath(role) });

    test("enforces permissions, menu visibility, and clean layout across 1440/1100/375px", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/app", { waitUntil: "domcontentloaded" });
      await waitPageSettled(page);

      const nav = page.locator("aside nav");
      for (const entry of ADMIN_ROUTES) {
        const isAllowed = (entry.allowed as readonly string[]).includes(role);
        const navLink = nav.getByRole("link", { name: entry.label, exact: true });
        if (isAllowed) {
          await expect(navLink, `${role} should see "${entry.label}" in sidebar`).toBeVisible();
        } else {
          await expect(navLink, `${role} should NOT see "${entry.label}" in sidebar`).toHaveCount(0);
        }
      }

      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const entry of ADMIN_ROUTES) {
          await page.goto(entry.route, { waitUntil: "domcontentloaded" });
          await waitPageSettled(page);
          const isAllowed = (entry.allowed as readonly string[]).includes(role);
          const expectedHeading = isAllowed ? entry.heading : "Bạn không có quyền truy cập";
          await expect(
            page.getByRole("heading", { level: 1, name: expectedHeading }),
            `${role} ${viewport.name} ${entry.route}`,
          ).toBeVisible();
          await checkLayoutSanity(page, `${role} ${viewport.name} ${entry.route}`);
        }
      }
    });
  });
}

const SIDEBAR_VIEWPORTS = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "laptop-1366x768", width: 1366, height: 768 },
  { name: "compact-1100x800", width: 1100, height: 800 },
] as const;

test.describe("layout sanity: sidebar active item and scroll hint", () => {
  test.use({ storageState: authPath("admin") });

  test("keeps active link inside nav viewport and clear of scroll hint at 1440x900, 1366x768 and 1100x800", async ({ page }) => {
    for (const viewport of SIDEBAR_VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of ["/app", "/app/nguoi-dung", "/app/kenh", "/app/quan-tri-ai"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await waitPageSettled(page);
        const metrics = await page.evaluate(() => {
          const nav = document.querySelector<HTMLElement>("#desktop-sidebar-navigation");
          const active = nav?.querySelector<HTMLElement>('.navigation-link[aria-current="page"]');
          const hint = document.querySelector<HTMLElement>(".sidebar-scroll-hint");
          if (!nav || !active) return null;
          const navRect = nav.getBoundingClientRect();
          const activeRect = active.getBoundingClientRect();
          const hintRect = hint && getComputedStyle(hint).display !== "none" ? hint.getBoundingClientRect() : null;
          const hintIntersectsActive = hintRect
            ? Math.min(activeRect.bottom, hintRect.bottom) - Math.max(activeRect.top, hintRect.top) > 0.5 &&
              Math.min(activeRect.right, hintRect.right) - Math.max(activeRect.left, hintRect.left) > 0.5
            : false;
          return {
            scrollHeight: nav.scrollHeight,
            clientHeight: nav.clientHeight,
            navTop: navRect.top,
            navBottom: navRect.bottom,
            activeTop: activeRect.top,
            activeBottom: activeRect.bottom,
            hintIntersectsActive,
          };
        });
        expect(metrics, `${viewport.name} ${route}: sidebar nav and active link present`).not.toBeNull();
        if (!metrics) continue;
        if (viewport.height === 900) {
          expect(metrics.scrollHeight, `${viewport.name} ${route}: Admin sidebar fits without scroll`).toBeLessThanOrEqual(metrics.clientHeight + 2);
        }
        expect(metrics.activeTop, `${viewport.name} ${route}: active link top inside nav`).toBeGreaterThanOrEqual(metrics.navTop - 1);
        expect(metrics.activeBottom, `${viewport.name} ${route}: active link bottom inside nav`).toBeLessThanOrEqual(metrics.navBottom + 1);
        expect(metrics.hintIntersectsActive, `${viewport.name} ${route}: scroll hint must not overlap active link`).toBe(false);
      }
    }
  });
});
