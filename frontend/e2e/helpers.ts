import { expect, request, type APIRequestContext, type Page } from "@playwright/test";

export function authPath(role: string): string {
  const run = process.env.POSE_E2E_RUN_ID ?? "missing";
  if (!/^pose_e2e_\d+_\d+$/.test(run) || !/^(admin|mgr|s01|s02|care|data|(edu|rea|tech|ret|log|cli)-mgr)$/.test(role)) throw new Error("Missing isolated E2E run ID.");
  return `e2e/.auth/${run}/${role}.json`;
}

export async function roleApi(role: string): Promise<APIRequestContext> {
  return request.newContext({ baseURL: "http://127.0.0.1:3011", storageState: authPath(role) });
}

export async function firstOption(page: Page, selector: string): Promise<string> {
  const option = page.locator(selector).locator('option:not([value=""])').first();
  await expect(option).toHaveCount(1);
  const value = await option.getAttribute("value");
  if (!value) throw new Error(`No selectable option for ${selector}`);
  await page.locator(selector).selectOption(value);
  return value;
}

export async function selectCustomer(page: Page, id: string, name: string) {
  await page.locator("#work-search").fill(name);
  const option = page.locator("#work-subject-picker").locator("option").filter({ hasText: name });
  await expect(option).toHaveCount(1);
  await page.locator("#work-subject-picker").selectOption(id);
}

export async function customers(api: APIRequestContext): Promise<{ id: string; displayName: string }[]> {
  const response = await api.get("/api/backend/customers?page=0&size=100");
  expect(response.status()).toBe(200);
  return (await response.json() as { items: { id: string; displayName: string }[] }).items;
}

export async function checkLayoutSanity(page: Page, contextLabel: string) {
  const result = await page.evaluate(() => {
    const pageScrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    const main = document.querySelector("main") ?? document.body;
    const controls = Array.from(main.querySelectorAll<HTMLElement>("button, a.button")).flatMap(el => {
      if (el.closest("dialog:not([open])")) return [];
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return [];
      let { left, right, top, bottom } = el.getBoundingClientRect();
      // Compare only the portions presented by scroll containers. A row below
      // a table's scrollport can share coordinates with pagination outside it.
      for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(parent);
        const clipX = /^(auto|scroll|hidden|clip)$/.test(overflowX);
        const clipY = /^(auto|scroll|hidden|clip)$/.test(overflowY);
        if (!clipX && !clipY) continue;
        const rect = parent.getBoundingClientRect();
        const x = rect.left + parent.clientLeft, y = rect.top + parent.clientTop;
        if (clipX) { left = Math.max(left, x); right = Math.min(right, x + parent.clientWidth); }
        if (clipY) { top = Math.max(top, y); bottom = Math.min(bottom, y + parent.clientHeight); }
      }
      return right - left > 1 && bottom - top > 1 ? [{ el, rect: { left, right, top, bottom } }] : [];
    });

    const collisions: string[] = [];
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const { el: a, rect: ra } = controls[i], { el: b, rect: rb } = controls[j];
        // SegmentedTabs intentionally groups related filter tabs tightly together inside .pose-segments.
        const segA = a.closest(".pose-segments"), segB = b.closest(".pose-segments");
        if (segA && segA === segB) continue;
        if (a.contains(b) || b.contains(a)) continue;

        const verticalOverlap = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        const horizontalOverlap = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const horizontalGap = Math.max(rb.left - ra.right, ra.left - rb.right);
        const verticalGap = Math.max(rb.top - ra.bottom, ra.top - rb.bottom);

        const labelA = (a.getAttribute("aria-label") || a.textContent || a.tagName).trim().slice(0, 32);
        const labelB = (b.getAttribute("aria-label") || b.textContent || b.tagName).trim().slice(0, 32);

        if (verticalOverlap > 4 && horizontalGap < 3.5) {
          collisions.push(`row gap ${horizontalGap.toFixed(1)}px between "${labelA}" and "${labelB}"`);
        } else if (horizontalOverlap > 4 && verticalGap < 3.5) {
          collisions.push(`col gap ${verticalGap.toFixed(1)}px between "${labelA}" and "${labelB}"`);
        }
      }
    }
    for (const card of Array.from(main.querySelectorAll<HTMLElement>(".inbox-conversation-card, .overview-conversations .conversation-link"))) {
      const preview = card.querySelector<HTMLElement>(".conversation-preview");
      const time = card.querySelector<HTMLElement>(".conversation-time");
      if (!preview || !time) continue;
      const pr = preview.getBoundingClientRect();
      const tr = time.getBoundingClientRect();
      if (pr.width < 1 || tr.width < 1) continue;
      const vOverlap = Math.min(pr.bottom, tr.bottom) - Math.max(pr.top, tr.top);
      const hOverlap = Math.min(pr.right, tr.right) - Math.max(pr.left, tr.left);
      if (vOverlap > 2 && hOverlap > 0.5) {
        collisions.push(`conversation preview "${(preview.textContent || "").trim().slice(0, 24)}" overlaps time "${(time.textContent || "").trim()}" by ${hOverlap.toFixed(1)}px`);
      }
    }
    return { pageScrollWidth, innerWidth, collisions };
  });

  expect(result.pageScrollWidth, `${contextLabel}: horizontal overflow (${result.pageScrollWidth} > ${result.innerWidth})`).toBeLessThanOrEqual(result.innerWidth);
  expect(result.collisions, `${contextLabel}: cramped buttons/links`).toEqual([]);
}
