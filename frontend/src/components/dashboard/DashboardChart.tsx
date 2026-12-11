"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSyncExternalStore } from "react";

export type ChartRow = { name: string; [key: string]: string | number };
const colors = ["var(--pose-primary)", "var(--pose-info)", "var(--pose-success)", "var(--pose-warning)", "var(--pose-text-muted)"];
const motionQuery = "(prefers-reduced-motion: no-preference)";
function subscribeMotion(update: () => void) { const media = window.matchMedia?.(motionQuery); media?.addEventListener?.("change", update); return () => media?.removeEventListener?.("change", update); }
function motionAllowed() { return typeof window !== "undefined" && !!window.matchMedia?.(motionQuery).matches; }

// The legend is plain HTML below the plot: Recharts' built-in legend is measured inside the 240px
// surface, and long wrapped Vietnamese labels left a negative plot height (no axis, grid or bars).
export default function DashboardChart({ rows, series, stacked }: { rows: ChartRow[]; series: string[]; stacked: boolean }) {
  const animate = useSyncExternalStore(subscribeMotion, motionAllowed, () => false);
  return <div className="dashboard-chart" aria-hidden="true">
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
        <CartesianGrid stroke="var(--pose-border)" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={8} />
        <YAxis allowDecimals={false} width={36} tick={{ fontSize: 11 }} />
        <Tooltip contentStyle={{ background: "var(--pose-surface)", border: "1px solid var(--pose-border)", borderRadius: "var(--radius-control)", boxShadow: "var(--pose-shadow-md)", fontVariantNumeric: "tabular-nums" }} />
        {series.map((key, index) => <Bar key={key} dataKey={key} name={key === "value" ? "Số lượng" : key} stackId={stacked ? "total" : undefined} fill={colors[index % colors.length]} isAnimationActive={animate} animationDuration={450} />)}
      </BarChart>
    </ResponsiveContainer>
    {series.length > 1 && <ul className="dashboard-legend">
      {series.map((key, index) => <li key={key}><span className="dashboard-legend-swatch" style={{ background: colors[index % colors.length] }} />{key}</li>)}
    </ul>}
  </div>;
}
