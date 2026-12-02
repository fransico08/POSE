"use client";
import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { industryVisual } from "@/config/industry-visuals";
import { compareFirstResponse } from "./compare-first-response";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { implementedNavigation } from "@/config/navigation";
import { displayRoles } from "@/config/roles";
import { api } from "@/lib/api";
import { dashboardKey, formatMetric, formatResponseDuration, getDashboardKpis, periodFromDates, unavailable, type DashboardMetric } from "@/lib/dashboard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { ExclamationCircleIcon, CurrencyDollarIcon, ClockIcon, ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";
import { TimeGreeting } from "./TimeGreeting";
import { TodayWork } from "./TodayWork";

type Conversation = { id: string; channelType: string; channelName: string; lastMessageAt: string | null; lastMessagePreview: string | null };
const cards = [
  { id: "A01_TOTAL_LEADS", label: "Tổng Lead", href: "/app/bao-cao", tone: "default" as const, icon: ExclamationCircleIcon },
  { id: "E01_OVERDUE_LEAD_RESPONSE", label: "Lead quá hạn phản hồi", href: "/app/bao-cao", tone: "default" as const, icon: ExclamationCircleIcon },
  { id: "E02_UNATTENDED_OPPORTUNITY_VALUE", label: "Giá trị cơ hội chưa chăm sóc", href: "/app/bao-cao", tone: "accent" as const, icon: CurrencyDollarIcon },
  { id: "B02_OVERDUE_OPEN_TASKS", label: "Nhiệm vụ quá hạn", href: "/app/nhiem-vu", tone: "danger" as const, icon: ClockIcon },
  { id: "E04_FIRST_MESSAGE_RESPONSE_TIME", label: "Thời gian phản hồi đầu tiên", href: "/app/bao-cao", tone: "default" as const, icon: ChatBubbleLeftRightIcon },
];
const channelLabel = (channel: string) => ({ TELEGRAM: "Telegram", ZALO_SIM: "Zalo mô phỏng", MESSENGER: "Messenger" }[channel] ?? channel);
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
  return new URLSearchParams({ ...period!, timezone: "Asia/Ho_Chi_Minh", metricIds: cards.map(card => card.id).join(",") });
}
function metricValue(metric: DashboardMetric) {
  const label = metric.dimensions.channelType ? channelLabel(String(metric.dimensions.channelType)) : "";
  const value = metric.unit === "seconds" && metric.value !== null ? formatResponseDuration(metric.value) : formatMetric(metric);
  return label ? `${label}: ${value}` : value;
}
export function Overview() {
  const { user, organization } = useSession();
  const [preset, setPreset] = useState("30");
  const params = useMemo(() => dashboardParams(preset), [preset]);
  const visual = industryVisual(organization.code);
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
  const conversations = useQuery({ queryKey: ["overview-conversations", user.organization.id, user.id], queryFn: () => api.request<{ items: Conversation[] }>("/api/backend/conversations?size=5", undefined, { suppressForbiddenNavigation: true }), enabled: canReadConversations, retry: false });
  return <>
    <div className="overview-hero">{visual.kind === "photo" && <Image className="overview-hero-image" src={visual.image} alt="" fill sizes="(max-width: 767px) 100vw, 60vw" />}<PageHeader title="Tổng quan" eyebrow="Không gian làm việc" description={<><p><TimeGreeting /> <strong>{user.fullName}</strong>, chúc bạn một ngày làm việc hiệu quả.</p><p>Tổ chức: {organization.name} ({organization.code}) · Vai trò hiện tại: {displayRoles(user.roles)}</p></>} actions={<div className="overview-period"><label htmlFor="overview-period">Kỳ báo cáo</label><select id="overview-period" value={preset} onChange={event => setPreset(event.target.value)}><option value="month">Tháng này</option><option value="30">30 ngày</option><option value="previous">Tháng trước</option></select><small>Kỳ chỉ áp dụng cho số liệu tính theo kỳ</small></div>} /></div>
    {allowed && <section className="overview-metrics" aria-label="Chỉ số tổng quan">
      {kpis.isPending && <p role="status">Đang tải chỉ số…</p>}
      {kpis.isError && <div role="alert">Không thể tải chỉ số. <Button variant="secondary" onClick={() => void kpis.refetch()}>Thử lại</Button></div>}
      {kpis.data && cards.map(card => { const values = kpis.data.metrics.filter(metric => metric.metricId === card.id && !unavailable(metric)); if (!values.length) return null; const href = card.href === "/app/nhiem-vu" && !user.permissions.includes("task.manage") ? "/app/bao-cao" : card.href; const Icon = card.icon; return <StatCard key={card.id} label={card.label} value={<>{values.map((metric, index) => <span key={index}>{metricValue(metric)}</span>)}</>} tone={card.tone} href={href} hint={card.id === "E04_FIRST_MESSAGE_RESPONSE_TIME" ? <>{values.map((metric, index) => { const baseline = previous.data?.metrics.find(item => item.dimensions.channelType === metric.dimensions.channelType); const comparison = compareFirstResponse(metric, baseline); return comparison && <span key={index}>{channelLabel(String(metric.dimensions.channelType))}: {comparison.direction === "up" ? "↑ Tăng" : comparison.direction === "down" ? "↓ Giảm" : "Không đổi"} {comparison.percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% so với kỳ trước</span>; })}</> : "Hiện tại"} icon={<Icon aria-hidden="true" />} />; })}
    </section>}
    <div className="overview-columns"><TodayWork /><aside className="overview-aside">
      <section className="overview-panel" aria-labelledby="shortcuts-title"><h2 id="shortcuts-title">Thao tác nhanh</h2>{shortcuts.length ? <ul className="overview-shortcuts">{shortcuts.map(item => { const Icon = item.icon; return <li key={item.route}><Link href={item.route}><Icon aria-hidden="true" />{item.label}</Link></li>; })}</ul> : <p>Chưa có lối tắt</p>}</section>
      {canReadConversations && <section className="overview-panel" aria-labelledby="recent-conversations-title"><h2 id="recent-conversations-title">Hội thoại mới nhất</h2>{conversations.isPending && <p role="status">Đang tải hội thoại…</p>}{conversations.isError && <div role="alert">Không thể tải hội thoại. <Button variant="secondary" onClick={() => void conversations.refetch()}>Thử lại</Button></div>}{conversations.data && (conversations.data.items.length ? <ul className="overview-conversations">{conversations.data.items.map(item => <li key={item.id}><Link href="/app/hoi-thoai"><strong>{item.lastMessagePreview ?? "Chưa có tin nhắn"}</strong><span>{channelLabel(item.channelType)} · {item.channelName}</span>{item.lastMessageAt && <time dateTime={item.lastMessageAt}>{new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(new Date(item.lastMessageAt))}</time>}<span>Mở hộp thư</span></Link></li>)}</ul> : <p>Chưa có hội thoại.</p>)}</section>}
    </aside></div>
    <footer className="overview-footer">POSE CRM · Nền tảng quản lý khách hàng đa ngành</footer>
  </>;
}
