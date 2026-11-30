import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const appDir = path.resolve(process.cwd(), "src/app");

function collectPageFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPageFiles(full));
    } else if (entry.name === "page.tsx" || entry.name === "not-found.tsx") {
      results.push(full);
    }
  }
  return results;
}

describe("page metadata titles (WCAG 2.4.2)", () => {
  it("exports a distinct non-empty Vietnamese title on every page and 404 route", () => {
    const files = collectPageFiles(appDir);
    expect(files.length).toBeGreaterThanOrEqual(33);

    const titles = new Map<string, string>();
    for (const file of files) {
      const rel = path.relative(appDir, file).replace(/\\/g, "/");
      const source = readFileSync(file, "utf8");
      if (rel === "page.tsx") {
        expect(source).toMatch(/export const metadata:\s*Metadata/);
        continue;
      }
      expect(source, `${rel} must not be a client component so metadata exports work`).not.toMatch(/^"use client"/m);
      const match = source.match(/export const metadata(?::\s*Metadata)?\s*=\s*\{[^}]*title:\s*"([^"]+)"/);
      expect(match, `${rel} must export metadata.title`).not.toBeNull();
      const title = match![1].trim();
      expect(title.length, `${rel} title must not be empty`).toBeGreaterThan(0);
      expect(title, `${rel} title must not fall back to generic POSE CRM`).not.toBe("POSE CRM");
      expect(titles.has(title), `Duplicate page title "${title}" on ${rel} and ${titles.get(title)}`).toBe(false);
      titles.set(title, rel);
    }
  });
});
