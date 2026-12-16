import fs from "node:fs";
import path from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { authPath, roleApi } from "./helpers";

const RUN_AUDIT = process.env.RUN_UI03_AUDIT === "1";
const PHASE = process.env.UI03_AUDIT_PHASE === "after" ? "after" : "before";

const OUT_JSON = path.resolve(
  `C:/Users/Dell/.gemini/antigravity/brain/566f3285-f962-4ae5-9496-a8c1fd800441/scratch/ui03-audit-${PHASE}.json`
);
const EVIDENCE_DIR = path.resolve(process.cwd(), "../docs/testing/assets/ui-03-button-layout-audit-2026-12-16");

type ViewportSpec = { label: string; width: number; height: number; deviceScaleFactor?: number };

const VIEWPORTS: ViewportSpec[] = [
  { label: "1440", width: 1440, height: 900 },
  { label: "1280", width: 1280, height: 800 },
  { label: "1024", width: 1024, height: 768 },
  { label: "768", width: 768, height: 1024 },
  { label: "390", width: 390, height: 844 },
  { label: "zoom200", width: 720, height: 450, deviceScaleFactor: 2 },
];

type Finding = {
  route: string;
  role: string;
  viewport: string;
  category:
    | "overlap"
    | "gap"
    | "page-overflow"
    | "button-overflow"
    | "button-wrap"
    | "diacritic-clip"
    | "font"
    | "touch-target"
    | "disabled-state"
    | "header-layout"
    | "footer-order";
  severity: "Cao" | "Trung bình" | "Thấp";
  detail: string;
};

async function auditCurrentPage(page: Page, route: string, role: string, viewport: string): Promise<{
  findings: Finding[];
  fontsLoaded: string[];
  buttonCount: number;
}> {
  return page.evaluate(
    ({ routeArg, roleArg, vpArg }) => {
      const findings: Finding[] = [];
      const add = (category: Finding["category"], severity: Finding["severity"], detail: string) => {
        findings.push({ route: routeArg, role: roleArg, viewport: vpArg, category, severity, detail });
      };

      const fontsLoaded = Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => `${f.family}:${f.weight}`);

      const hasBeVietnam = fontsLoaded.some((f) => {
        const lower = f.toLowerCase();
        return lower.includes("be vietnam pro") || lower.includes("vietnam");
      });
      if (!hasBeVietnam) {
        add("font", "Cao", `document.fonts chưa nạp Be Vietnam Pro (loaded: ${fontsLoaded.slice(0, 6).join(", ") || "none"})`);
      }

      // 1. Page horizontal overflow
      const docScroll = document.documentElement.scrollWidth;
      const winWidth = window.innerWidth;
      if (docScroll > winWidth + 1) {
        add("page-overflow", "Cao", `Tràn ngang trang: scrollWidth=${docScroll}px > innerWidth=${winWidth}px (+${docScroll - winWidth}px)`);
      }

      // 2. Collect visible interactive controls
      const allControls = Array.from(document.querySelectorAll<HTMLElement>('button, a.button, [role="button"]')).filter((el) => {
        if (el.closest("dialog:not([open])")) return false;
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 1 && r.height > 1;
      });

      const clippedRect = (el: HTMLElement) => {
        let { left, right, top, bottom } = el.getBoundingClientRect();
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          const cx = /^(auto|scroll|hidden|clip)$/.test(cs.overflowX);
          const cy = /^(auto|scroll|hidden|clip)$/.test(cs.overflowY);
          if (!cx && !cy) continue;
          const pr = p.getBoundingClientRect();
          const x = pr.left + p.clientLeft;
          const y = pr.top + p.clientTop;
          if (cx) {
            left = Math.max(left, x);
            right = Math.min(right, x + p.clientWidth);
          }
          if (cy) {
            top = Math.max(top, y);
            bottom = Math.min(bottom, y + p.clientHeight);
          }
        }
        return { left, right, top, bottom, width: right - left, height: bottom - top };
      };

      const entries = allControls
        .map((el) => ({
          el,
          rect: clippedRect(el),
          raw: el.getBoundingClientRect(),
          style: getComputedStyle(el),
          label: (el.getAttribute("aria-label") || el.textContent || el.tagName).replace(/\s+/g, " ").trim().slice(0, 40),
        }))
        .filter((e) => e.rect.width > 1 && e.rect.height > 1);

      // 3. Pairwise overlap & tight gap
      const seenPairs = new Set<string>();
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const a = entries[i],
            b = entries[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const segA = a.el.closest(".pose-segments"),
            segB = b.el.closest(".pose-segments");
          if (segA && segA === segB) continue;

          const vOverlap = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
          const hOverlap = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
          if (vOverlap > 2 && hOverlap > 2) {
            const key = `${a.label}|${b.label}`;
            if (!seenPairs.has(key)) {
              seenPairs.add(key);
              add(
                "overlap",
                "Cao",
                `Chồng nút "${a.label}" và "${b.label}" (giao ${hOverlap.toFixed(1)}×${vOverlap.toFixed(1)}px)`
              );
            }
          } else {
            const hGap = Math.max(b.rect.left - a.rect.right, a.rect.left - b.rect.right);
            const vGap = Math.max(b.rect.top - a.rect.bottom, a.rect.top - b.rect.bottom);
            if (vOverlap > 6 && hGap >= -2 && hGap < 4) {
              const key = `gap-h:${a.label}|${b.label}`;
              if (!seenPairs.has(key)) {
                seenPairs.add(key);
                add("gap", "Trung bình", `Khoảng cách ngang hẹp (${hGap.toFixed(1)}px) giữa "${a.label}" và "${b.label}"`);
              }
            } else if (hOverlap > 6 && vGap >= -2 && vGap < 4) {
              // ignore stacked table rows or sidebar nav items
              const inTableA = a.el.closest("tr"),
                inTableB = b.el.closest("tr");
              const inListA = a.el.closest("li"),
                inListB = b.el.closest("li");
              if ((inTableA && inTableB && inTableA !== inTableB) || (inListA && inListB && inListA !== inListB)) continue;
              const key = `gap-v:${a.label}|${b.label}`;
              if (!seenPairs.has(key)) {
                seenPairs.add(key);
                add("gap", "Trung bình", `Khoảng cách dọc hẹp (${vGap.toFixed(1)}px) giữa "${a.label}" và "${b.label}"`);
              }
            }
          }
        }
      }

      // 4. Per-button checks: overflow, wrap, touch target, disabled cursor, font
      let disabledReported = false;
      for (const e of entries) {
        const { el, raw, style, label } = e;
        if (el.scrollWidth > el.clientWidth + 2) {
          add("button-overflow", "Cao", `Chữ tràn ngang trong nút "${label}" (scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth})`);
        }
        if (el.scrollHeight > el.clientHeight + 3) {
          add("button-overflow", "Trung bình", `Nội dung tràn dọc trong nút "${label}" (scrollHeight=${el.scrollHeight} > clientHeight=${el.clientHeight})`);
        }

        // Check line wrapping inside .button (exclude cards/sidebar-user/conversation cards)
        const isActionButton = el.classList.contains("button") || el.classList.contains("icon-button");
        if (isActionButton && raw.height > 54 && !el.classList.contains("overview-action")) {
          add("button-wrap", "Trung bình", `Nút "${label}" xuống nhiều dòng (cao ${raw.height.toFixed(0)}px, rộng ${raw.width.toFixed(0)}px)`);
        }

        // Touch target WCAG 2.2 2.5.8 (24x24 minimum) & primary CTA height (40px target)
        if (raw.width < 24 || raw.height < 24) {
          add("touch-target", "Cao", `Vùng chạm < 24×24px: "${label}" (${raw.width.toFixed(0)}×${raw.height.toFixed(0)}px)`);
        } else if (el.classList.contains("button-primary") && !el.classList.contains("button-sm") && raw.height < 40) {
          add("touch-target", "Thấp", `CTA chính "${label}" cao ${raw.height.toFixed(0)}px (< 40px mục tiêu nội bộ)`);
        }

        // Disabled button state check
        if ((el as HTMLButtonElement).disabled && !el.getAttribute("aria-busy")) {
          if (!disabledReported && (style.cursor === "wait" || parseFloat(style.opacity) >= 0.99)) {
            disabledReported = true;
            add(
              "disabled-state",
              "Trung bình",
              `Nút disabled "${label}" dùng cursor="${style.cursor}", opacity=${style.opacity} (không phân biệt rõ với nút active/busy)`
            );
          }
        }

        // Font check on interactive controls
        const ff = style.fontFamily.toLowerCase();
        if (ff.includes("fraunces")) {
          add("font", "Trung bình", `Nút "${label}" dùng sai font Fraunces (${style.fontFamily})`);
        } else if (!ff.includes("be vietnam pro") && !ff.includes("be_vietnam_pro") && !ff.includes("vietnam")) {
          add("font", "Trung bình", `Nút "${label}" bị fallback font (${style.fontFamily})`);
        }
      }

      // 5. Font & diacritic line-height check in main
      const main = document.querySelector("main");
      if (main) {
        const frauncesWrong = new Set<string>();
        const tightLine = new Set<string>();
        const nodes = main.querySelectorAll<HTMLElement>("h1, h2, h3, p, td, th, label, input, select, textarea, a, span");
        for (const el of Array.from(nodes).slice(0, 300)) {
          const st = getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") continue;
          const ff = st.fontFamily.toLowerCase();
          if (ff.includes("fraunces")) {
            const isAllowedHeadingOrStat =
              el.tagName === "H1" ||
              el.classList.contains("pose-stat-value") ||
              el.classList.contains("dashboard-single-value") ||
              Boolean(el.closest(".pose-stat-value, .dashboard-single-value, .pose-page-header h1"));
            if (!isAllowedHeadingOrStat && frauncesWrong.size < 3) {
              frauncesWrong.add(`${el.tagName.toLowerCase()}.${el.className || "-"}`);
            }
          }
          const fsPx = parseFloat(st.fontSize);
          const lhPx = parseFloat(st.lineHeight);
          if (!Number.isNaN(fsPx) && !Number.isNaN(lhPx) && fsPx > 0 && lhPx / fsPx < 1.18) {
            const text = (el.textContent || "").trim();
            if (/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(text) && tightLine.size < 3) {
              tightLine.add(`${el.tagName.toLowerCase()}(${fsPx.toFixed(0)}/${lhPx.toFixed(0)}px="${text.slice(0, 20)}")`);
            }
          }
        }
        for (const item of frauncesWrong) add("font", "Trung bình", `Dùng Fraunces ngoài tiêu đề/số liệu: ${item}`);
        for (const item of tightLine) add("diacritic-clip", "Thấp", `Line-height chặt (<1.18) có thể cắt dấu tiếng Việt: ${item}`);
      }

      // 6. Form footer button order check (expected: Hủy | Lưu/Tạo/Xác nhận)
      const footers = document.querySelectorAll<HTMLElement>(".offering-form-actions, .dialog-actions, .admin-form-actions, .form-actions");
      for (const footer of Array.from(footers)) {
        const btns = Array.from(footer.querySelectorAll<HTMLElement>("button, a.button")).filter((b) => {
          const st = getComputedStyle(b);
          return st.display !== "none" && b.getBoundingClientRect().width > 1;
        });
        if (btns.length >= 2) {
          const labels = btns.map((b) => (b.textContent || "").trim());
          const firstIsPrimary = btns[0].classList.contains("button-primary") && btns[btns.length - 1].classList.contains("button-secondary");
          if (firstIsPrimary) {
            add("footer-order", "Thấp", `Thứ tự nút ngược (Primary trước Secondary): [${labels.join(" | ")}]`);
          }
        }
      }

      // 7. Bare sibling buttons directly inside .offering-page (outside flex action wrapper)
      const bareBtns = Array.from(document.querySelectorAll<HTMLElement>(".offering-page > a.button, .offering-page > button.button"));
      if (bareBtns.length > 0) {
        add(
          "header-layout",
          "Trung bình",
          `${bareBtns.length} nút đặt trần trực tiếp trong .offering-page không có thanh nhóm flex (${bareBtns.map((b) => (b.textContent || "").trim()).join(", ")})`
        );
      }

      return { findings, fontsLoaded: Array.from(new Set(fontsLoaded)), buttonCount: entries.length };
    },
    { routeArg: route, roleArg: role, vpArg: viewport }
  );
}

test.describe("UI-03 Phase A comprehensive layout & button audit", () => {
  test.skip(!RUN_AUDIT, "Set POSE_RUN_UI03_AUDIT=1 to run the Phase A audit.");

  test("audits all workspace routes across roles, 5 widths and 200% zoom", async ({ browser }) => {
    test.setTimeout(300_000);
    fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    // Discover real entity IDs from the isolated E2E DB using mgr API
    const mgrApi = await roleApi("mgr");
    const fetchFirstId = async (endpoint: string): Promise<string | null> => {
      const res = await mgrApi.get(endpoint);
      if (res.status() !== 200) return null;
      const body = (await res.json()) as { items?: { id: string }[] };
      return body.items?.[0]?.id ?? null;
    };
    const [leadId, custId, oppId, intId, taskId, offId] = await Promise.all([
      fetchFirstId("/api/backend/leads?page=0&size=5"),
      fetchFirstId("/api/backend/customers?page=0&size=5"),
      fetchFirstId("/api/backend/opportunities?page=0&size=5"),
      fetchFirstId("/api/backend/interactions?page=0&size=5"),
      fetchFirstId("/api/backend/tasks?page=0&size=5"),
      fetchFirstId("/api/backend/offerings?page=0&size=5"),
    ]);
    await mgrApi.dispose();

    const coreRoutes = [
      "/app",
      "/app/lead",
      "/app/lead/them",
      ...(leadId ? [`/app/lead/${leadId}`, `/app/lead/${leadId}/chinh-sua`] : []),
      "/app/khach-hang",
      "/app/khach-hang/them",
      ...(custId ? [`/app/khach-hang/${custId}`, `/app/khach-hang/${custId}/chinh-sua`, `/app/khach-hang-360/${custId}`] : []),
      "/app/khach-hang-360",
      "/app/co-hoi",
      "/app/co-hoi/them",
      ...(oppId ? [`/app/co-hoi/${oppId}`, `/app/co-hoi/${oppId}/chinh-sua`] : []),
      "/app/tuong-tac",
      "/app/tuong-tac/them",
      ...(intId ? [`/app/tuong-tac/${intId}`, `/app/tuong-tac/${intId}/chinh-sua`] : []),
      "/app/nhiem-vu",
      "/app/nhiem-vu/them",
      ...(taskId ? [`/app/nhiem-vu/${taskId}`, `/app/nhiem-vu/${taskId}/chinh-sua`] : []),
      "/app/hoi-thoai",
      "/app/san-pham",
      "/app/san-pham/them",
      ...(offId ? [`/app/san-pham/${offId}`, `/app/san-pham/${offId}/chinh-sua`] : []),
      "/app/phan-cong",
      "/app/bao-cao",
      "/app/khong-co-quyen",
    ];
    const adminRoutes = ["/app/nguoi-dung", "/app/vai-tro", "/app/nhat-ky", "/app/kenh", "/app/quan-tri-ai"];

    const allFindings: Finding[] = [];
    const visitedSummary: Array<{ route: string; role: string; viewport: string; buttons: number; findings: number }> = [];
    const screenshotsSaved: string[] = [];

    async function runRoleSweep(
      b: Browser,
      role: string,
      routes: string[],
      viewports: ViewportSpec[],
      captureTargets: Record<string, string>
    ) {
      for (const vp of viewports) {
        const ctx = await b.newContext({
          baseURL: "http://127.0.0.1:3011",
          storageState: authPath(role),
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: vp.deviceScaleFactor ?? 1,
        });
        const page = await ctx.newPage();
        for (const route of routes) {
          await page.goto(route, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("main", { timeout: 10_000 }).catch(() => {});
          await page.waitForTimeout(350);
          const res = await auditCurrentPage(page, route, role, vp.label);
          allFindings.push(...res.findings);
          visitedSummary.push({ route, role, viewport: vp.label, buttons: res.buttonCount, findings: res.findings.length });
          const shotKey = `${role}:${route}:${vp.label}`;
          if (captureTargets[shotKey]) {
            const file = path.join(EVIDENCE_DIR, captureTargets[shotKey]);
            await page.screenshot({ path: file, fullPage: false });
            screenshotsSaved.push(captureTargets[shotKey]);
          }
        }
        await ctx.close();
      }
    }

    const shots: Record<string, string> = {
      "mgr:/app:1440": `${PHASE}-overview-1440.png`,
      "mgr:/app:390": `${PHASE}-overview-390.png`,
      "mgr:/app/lead:1440": `${PHASE}-lead-list-1440.png`,
      "mgr:/app/lead:zoom200": `${PHASE}-lead-list-zoom200.png`,
      ...(custId ? { [`mgr:/app/khach-hang/${custId}:1440`]: `${PHASE}-customer-detail-1440.png`, [`mgr:/app/khach-hang-360/${custId}:1440`]: `${PHASE}-customer-360-1440.png` } : {}),
      "mgr:/app/hoi-thoai:1024": `${PHASE}-inbox-1024.png`,
      "mgr:/app/bao-cao:1024": `${PHASE}-dashboard-1024.png`,
      "admin:/app/nguoi-dung:1440": `${PHASE}-admin-users-1440.png`,
      "admin:/app/vai-tro:1440": `${PHASE}-admin-roles-1440.png`,
      "admin:/app/quan-tri-ai:1440": `${PHASE}-admin-ai-1440.png`,
    };

    // 1. Manager across all 31 core routes × all 6 viewports (5 widths + zoom 200%)
    await runRoleSweep(browser, "mgr", coreRoutes, VIEWPORTS, shots);
    // 2. Admin across all 5 admin routes + /app × all 6 viewports
    await runRoleSweep(browser, "admin", ["/app", ...adminRoutes], VIEWPORTS, shots);
    // 3. Sales, Care, Data Staff across key routes × 3 representative viewports (1440, 1024, 390) + zoom200
    const roleVps = VIEWPORTS.filter((v) => ["1440", "1024", "390", "zoom200"].includes(v.label));
    await runRoleSweep(browser, "s01", ["/app", "/app/lead", "/app/khach-hang", "/app/co-hoi", "/app/hoi-thoai"], roleVps, {});
    await runRoleSweep(browser, "care", ["/app", "/app/khach-hang", "/app/hoi-thoai", "/app/tuong-tac", "/app/nhiem-vu"], roleVps, {});
    await runRoleSweep(browser, "data", ["/app", "/app/bao-cao", "/app/khach-hang-360", "/app/khong-co-quyen"], roleVps, {});

    // 4. Screenshot the proposed Button System Demo (Light & Dark surfaces)
    const demoPath = path.join(EVIDENCE_DIR, "button-system-demo.html");
    if (fs.existsSync(demoPath)) {
      const demoCtx = await browser.newContext({ viewport: { width: 1200, height: 960 }, deviceScaleFactor: 2 });
      const demoPage = await demoCtx.newPage();
      await demoPage.goto(`file:///${demoPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle" });
      await demoPage.locator("#demo-light").screenshot({ path: path.join(EVIDENCE_DIR, "demo-buttons-light.png") });
      await demoPage.locator("#demo-dark").screenshot({ path: path.join(EVIDENCE_DIR, "demo-buttons-dark.png") });
      screenshotsSaved.push("demo-buttons-light.png", "demo-buttons-dark.png");
      await demoCtx.close();
    }

    fs.writeFileSync(
      OUT_JSON,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          discoveredIds: { leadId: Boolean(leadId), custId: Boolean(custId), oppId: Boolean(oppId), intId: Boolean(intId), taskId: Boolean(taskId), offId: Boolean(offId) },
          totalChecks: visitedSummary.length,
          totalFindings: allFindings.length,
          screenshotsSaved,
          findings: allFindings,
          visitedSummary,
        },
        null,
        2
      ),
      "utf-8"
    );
  });
});
