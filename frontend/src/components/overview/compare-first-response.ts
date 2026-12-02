import type { DashboardMetric } from "@/lib/dashboard";
import { unavailable } from "@/lib/dashboard";

export function compareFirstResponse(current: DashboardMetric, previous: DashboardMetric | undefined) {
  if (!previous || current.metricId !== "E04_FIRST_MESSAGE_RESPONSE_TIME" || previous.metricId !== current.metricId) return null;
  if (!current.dimensions.channelType || current.dimensions.channelType !== previous.dimensions.channelType) return null;
  if (unavailable(current) || unavailable(previous) || current.value === null || previous.value === null || previous.value === 0) return null;
  const change = ((current.value - previous.value) / Math.abs(previous.value)) * 100;
  return { percent: Math.abs(change), direction: change > 0 ? "up" as const : change < 0 ? "down" as const : "unchanged" as const };
}
