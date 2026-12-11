"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { compareFirstResponse } from "./compare-first-response";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { implementedNavigation } from "@/config/navigation";
import { displayRoles } from "@/config/roles";
import { dashboardKey, formatMetric, formatResponseDuration, getDashboardKpis, periodFromDates, unavailable, type DashboardMetric } from "@/lib/dashboard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { ArrowDownIcon, ArrowUpIcon, BoltIcon, ChatBubbleLeftRightIcon, ClockIcon, CurrencyDollarIcon, ExclamationCircleIcon, MinusIcon, UsersIcon } from "@heroicons/react/24/outline";
import { TimeGreeting } from "./TimeGreeting";
import { TodayWork } from "./TodayWork";

import { channelLabel } from "@/lib/channels";
import { trendTone } from "@/lib/overview-metrics";
import { ChannelPanel, ConversationsPanel, LeadFunnelPanel, OpportunitiesPanel } from "./OverviewPanels";
import { IndustryBanner } from "./IndustryBanner";
import { PanelCard } from "@/components/ui/PanelCard";

const cards = [
  { id: "E01_OVERDUE_LEAD_RESPONSE", label: "Lead quá hạn phản hồi", href: "/app/bao-cao", tone: "default" as const, icon: ExclamationCircleIcon },
  { id: "E02_UNATTENDED_OPPORTUNITY_VALUE", label: "Giá trị cơ hội chưa chăm sóc", href: "/app/bao-cao", tone: "accent" as const, icon: CurrencyDollarIcon },
  { id: "B02_OVERDUE_OPEN_TASKS", label: "Nhiệm vụ quá hạn", href: "/app/nhiem-vu", tone: "danger" as const, icon: ClockIcon },
  { id: "A01_TOTAL_LEADS", label: "Tổng Lead", href: "/app/bao-cao", tone: "default" as const, icon: UsersIcon },
  { id: "E04_FIRST_MESSAGE_RESPONSE_TIME", label: "Thời gian phản hồi đầu tiên", href: "/app/bao-cao", tone: "default" as const, icon: ChatBubbleLeftRightIcon },
];
const panelMetricIds = ["A02_LEAD_STATUS_DISTRIBUTION", "A03_QUALIFIED_LEAD_RATE", "A04_LEAD_TO_CUSTOMER_CONVERSION", "D01_INTERACTIONS_BY_CHANNEL"];
function dashboardParams(preset: string) {
  const now = new Date();
  const date = (value: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(value);
  const local = new Date(now.getTime() + 7 * 3600000);
  const year = local.getUTCFullYear(), month = local.getUTCMonth();
  const monthStart = new Date(Date.UTC(year, month, 1) - 7 * 3600000);
  const previousStart = new Date(Date.UTC(year, month - 1, 1) - 7 * 3600000);
  const from = preset === "month" ? monthStart : preset === "previous" ? previousStart : new Date(now.getTime() - 29 * 86400000);
  const to = preset === "previous" ? new Date(monthStart.getTime() - 86400000) : now;
  const period = periodFromDates(date(from), date(to));
  return new URLSearchParams({ ...period!, timezone: "Asia/Ho_Chi_Minh", metricIds: [...cards.map(card => card.id), ...panelMetricIds].join(",") });
}
function metricValue(metric: DashboardMetric) {
  const label = metric.dimensions.channelType ? channelLabel(String(metric.dimensions.channelType)) : "";
  if (metric.unit === "currency" && metric.value !== null && typeof metric.dimensions.currency === "string") {
    return <><span className="overview-currency-number">{metric.value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</span>{" "}<span className="overview-currency-unit">{metric.dimensions.currency}</span></>;
  }
  const value = metric.unit === "seconds" && metric.value !== null ? formatResponseDuration(metric.value) : formatMetric(metric);
  return label ? <><span className="stat-value-label">{label}: </span>{value}</> : value;
}
export function Overview() {
  const { user, organization } = useSession();
  const [preset, setPreset] = useState("30");
  const [area, setArea] = useState("all");
  const params = useMemo(() => dashboardParams(preset), [preset]);
  const shortcuts = implementedNavigation(user.permissions, user.roles).filter(item => item.route !== "/app");
  const allowed = user.permissions.includes("dashboard.read");
  const kpis = useQuery({ queryKey: [...dashboardKey(user), "overview", params.toString()], queryFn: () => getDashboardKpis(params), enabled: allowed, retry: false });
  const previousParams = new URLSearchParams(params);
  const end = Date.parse(params.get("start")!);
  const length = Date.parse(params.get("end")!) - end;
  previousParams.set("start", new Date(end - length).toISOString());
  previousParams.set("end", new Date(end).toISOString());
  previousParams.set("asOf", new Date(end).toISOString());
  previousParams.set("metricIds", "E04_FIRST_MESSAGE_RESPONSE_TIME");
  const previous = useQuery({ queryKey: [...dashboardKey(user), "overview-previous", previousParams.toString()], queryFn: () => getDashboardKpis(previousParams), enabled: allowed, retry: false });
  const canReadConversations = shortcuts.some(item => item.route === "/app/hoi-thoai");
  const metrics = kpis.data?.metrics;
  const visible = cards.map(card => ({ card, values: (metrics ?? []).filter(metric => metric.metricId === card.id && !unavailable(metric)) })).filter(entry => entry.values.length);
  return <>
    <IndustryBanner code={organization.code}>
      <PageHeader title="Tổng quan" eyebrow="Không gian làm việc" description={<><p><TimeGreeting /> <strong>{user.fullName}</strong>, chúc bạn một ngày làm việc hiệu quả.</p><p>Tổ chức: {organization.name} ({organization.code}) · Vai trò hiện tại: {displayRoles(user.roles)}</p></>} actions={<div className="overview-period"><label htmlFor="overview-period">Kỳ báo cáo</label><select id="overview-period" value={preset} onChange={event => setPreset(event.target.value)}><option value="month">Tháng này</option><option value="30">30 ngày</option><option value="previous">Tháng trước</option></select><small>Kỳ chỉ áp dụng cho số liệu tính theo kỳ</small></div>} />
    </IndustryBanner>
    <SegmentedTabs label="Hiển thị" value={area} onChange={setArea} options={[{value:"all",label:"Tất cả"},{value:"kpi",label:"Chỉ số KPI"},{value:"funnel",label:"Phễu & Kênh"},{value:"work",label:"Việc hôm nay & Hội thoại"}]} />
    {allowed && (area === "all" || area === "kpi") && <section className="overview-metrics" aria-label="Chỉ số tổng quan">
      {kpis.isPending && <div className="overview-metrics-loading" aria-busy="true"><p role="status">Đang tải chỉ số…</p>{cards.map(card => <span key={card.id} className="skeleton skeleton-stat" aria-hidden="true" />)}</div>}
      {kpis.isError && <div role="alert">Không thể tải chỉ số. <Button variant="secondary" onClick={() => void kpis.refetch()}>Thử lại</Button></div>}
      {visible.map(({ card, values }) => {
        const href = card.href === "/app/nhiem-vu" && !user.permissions.includes("task.manage") ? "/app/bao-cao" : card.href;
        const Icon = card.icon;
        const isE04 = card.id === "E04_FIRST_MESSAGE_RESPONSE_TIME";
        const comparisons = isE04 ? values.map(metric => ({ metric, result: compareFirstResponse(metric, previous.data?.metrics.find(item => item.dimensions.channelType === metric.dimensions.channelType)) })).filter(entry => entry.result) : [];
        const compare = comparisons.length > 0 && <ul className="stat-compare">{comparisons.map(({ metric, result }) => {
          const tone = trendTone(card.id, result!.direction);
          const TrendIcon = result!.direction === "up" ? ArrowUpIcon : result!.direction === "down" ? ArrowDownIcon : MinusIcon;
          const word = result!.direction === "up" ? "Tăng" : result!.direction === "down" ? "Giảm" : "Không đổi";
          return <li key={String(metric.dimensions.channelType)} className={`stat-compare-${tone}`}><TrendIcon aria-hidden="true" />{channelLabel(String(metric.dimensions.channelType))}: {word} {result!.percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% so với kỳ trước</li>;
        })}</ul>;
        return <StatCard key={card.id} className={isE04 ? "overview-response-card" : undefined} label={card.label} value={<>{values.map((metric, index) => <span key={index}>{metricValue(metric)}</span>)}</>} tone={card.tone} featured={card.id === "E02_UNATTENDED_OPPORTUNITY_VALUE"} href={href} hint={isE04 ? "Trong kỳ đã chọn" : "Hiện tại"} compare={compare || undefined} icon={<Icon aria-hidden="true" />} />;
      })}
    </section>}
    <div className="overview-grid" key={area}>
      {allowed && (area === "all" || area === "funnel") && <LeadFunnelPanel pending={kpis.isPending} metrics={metrics} />}
      {allowed && (area === "all" || area === "funnel") && <ChannelPanel pending={kpis.isPending} metrics={metrics} />}
      {(area === "all" || area === "work") && <TodayWork />}
      {area === "all" && <OpportunitiesPanel />}
      {(area === "all" || area === "work") && <ConversationsPanel enabled={canReadConversations} />}
      {area === "all" && <PanelCard id="shortcuts-title" title="Thao tác nhanh" icon={BoltIcon}>{shortcuts.length ? <ul className="overview-shortcuts">{shortcuts.map(item => { const Icon = item.icon; return <li key={item.route}><Link href={item.route}><Icon aria-hidden="true" />{item.label}</Link></li>; })}</ul> : <p className="panel-empty">Chưa có lối tắt</p>}</PanelCard>}
    </div>
    <footer className="overview-footer">POSE CRM · Nền tảng quản lý khách hàng đa ngành</footer>
  </>;
}
