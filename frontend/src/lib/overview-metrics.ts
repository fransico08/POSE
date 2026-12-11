import { channelLabel } from "@/lib/channels";
import { unavailable, type DashboardMetric } from "@/lib/dashboard";

/** E04, E01, E02 and B02 are "lower is better": an increase is bad news. */
const worseWhenHigher = new Set(["E01_OVERDUE_LEAD_RESPONSE", "E02_UNATTENDED_OPPORTUNITY_VALUE", "B02_OVERDUE_OPEN_TASKS", "E04_FIRST_MESSAGE_RESPONSE_TIME"]);
export type Direction = "up" | "down" | "unchanged";
export function trendTone(metricId: string, direction: Direction): "good" | "bad" | "neutral" {
  if (direction === "unchanged" || !worseWhenHigher.has(metricId)) return "neutral";
  return direction === "up" ? "bad" : "good";
}

export type PanelState = "hidden" | "empty" | "data";
/** Hidden when the API gives nothing or says the group does not apply; empty when applicable but no usable value. */
export function panelState(metrics: DashboardMetric[]): PanelState {
  if (!metrics.length || metrics.every(metric => metric.availability === "NOT_APPLICABLE" || metric.availability === "NOT_SUPPORTED")) return "hidden";
  return metrics.some(metric => !unavailable(metric)) ? "data" : "empty";
}

const statusLabels: Record<string, string> = { NEW: "Mới", QUALIFIED: "Đủ điều kiện", CONVERTED: "Đã chuyển đổi", DISQUALIFIED: "Không đủ điều kiện" };
const statusOrder = Object.keys(statusLabels);
export type FunnelRow = { status: string; label: string; count: number; percent: number };
export function funnelRows(metrics: DashboardMetric[]): FunnelRow[] {
  const rows = metrics.filter(metric => metric.metricId === "A02_LEAD_STATUS_DISTRIBUTION" && !unavailable(metric) && typeof metric.dimensions.status === "string");
  const total = rows.reduce((sum, metric) => sum + (metric.value ?? 0), 0);
  return rows.map(metric => ({ status: String(metric.dimensions.status), label: statusLabels[String(metric.dimensions.status)] ?? "Trạng thái khác", count: metric.value ?? 0, percent: total ? ((metric.value ?? 0) / total) * 100 : 0 }))
    .sort((a, b) => (statusOrder.indexOf(a.status) + 1 || 99) - (statusOrder.indexOf(b.status) + 1 || 99));
}

export type ChannelRow = { channel: string; label: string; count: number; percent: number };
export function channelRows(metrics: DashboardMetric[]): ChannelRow[] {
  const rows = metrics.filter(metric => metric.metricId === "D01_INTERACTIONS_BY_CHANNEL" && !unavailable(metric) && typeof metric.dimensions.channel === "string" && (metric.value ?? 0) > 0);
  const total = rows.reduce((sum, metric) => sum + (metric.value ?? 0), 0);
  return rows.map(metric => ({ channel: String(metric.dimensions.channel), label: channelLabel(String(metric.dimensions.channel)), count: metric.value ?? 0, percent: (( metric.value ?? 0) / total) * 100 }))
    .sort((a, b) => b.count - a.count);
}

/** Cumulative conic-gradient stops; each slice runs from the previous total to the next. */
export function donutStops(rows: ChannelRow[], color: (index: number) => string): string {
  const ends = rows.reduce<number[]>((acc, row) => [...acc, (acc.at(-1) ?? 0) + row.percent], []);
  return rows.map((_, index) => `${color(index)} ${index ? ends[index - 1] : 0}% ${ends[index]}%`).join(", ");
}
