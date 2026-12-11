import { describe, expect, it } from "vitest";
import { industryVisual } from "@/config/industry-visuals";
import { compareFirstResponse } from "@/components/overview/compare-first-response";
import type { DashboardMetric } from "@/lib/dashboard";

const metric = (value: number | null, channel = "TELEGRAM", metricId = "E04_FIRST_MESSAGE_RESPONSE_TIME"): DashboardMetric => ({ metricId, dimensions: { channelType: channel }, value, unit: "seconds", numerator: 1, denominator: 1, availability: "AVAILABLE", reason: null, periodOrAsOf: "", generatedAt: "", sourceSql: "" });

describe("industry visuals", () => {
  it.each(["EDU", "REA", "TECH", "LOG", "CLI"])("maps %s case insensitively", code => {
    expect(industryVisual(code).kind).toBe("photo");
    expect(industryVisual(code.toLowerCase())).toEqual(industryVisual(code));
  });
  it("maps retail and unknown organizations", () => {
    expect(industryVisual("ret").kind).toBe("retail");
    expect(industryVisual("other").kind).toBe("fallback");
    expect(industryVisual().kind).toBe("fallback");
  });
});

describe("first response comparison", () => {
  it("reports increases and decreases", () => {
    expect(compareFirstResponse(metric(150), metric(100))).toEqual({ percent: 50, direction: "up" });
    expect(compareFirstResponse(metric(50), metric(100))).toEqual({ percent: 50, direction: "down" });
    expect(compareFirstResponse(metric(100), metric(100))).toEqual({ percent: 0, direction: "unchanged" });
  });
  it("requires numeric values, a nonzero baseline and the same channel", () => {
    expect(compareFirstResponse(metric(null), metric(100))).toBeNull();
    expect(compareFirstResponse(metric(50), metric(0))).toBeNull();
    expect(compareFirstResponse(metric(50), metric(100, "ZALO_SIM"))).toBeNull();
    expect(compareFirstResponse(metric(50, "TELEGRAM", "A01_TOTAL_LEADS"), metric(100))).toBeNull();
  });
});
