import { describe, expect, it } from "vitest";
import config from "../next.config";

describe("security response headers", () => {
  it("configures protections for all routes", async () => {
    const routes = await config.headers!();
    const headers = routes.find((route) => route.source === "/:path*")?.headers;
    expect(headers).toEqual(expect.arrayContaining([
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ]));
  });
});
