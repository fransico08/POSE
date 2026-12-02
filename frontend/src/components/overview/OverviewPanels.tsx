"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseIcon, ChartBarIcon, ChatBubbleLeftRightIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { useSession } from "@/components/session/SessionGate";
import { ChannelChip } from "@/components/ui/ChannelChip";
import { PanelCard, PanelSkeleton } from "@/components/ui/PanelCard";
import { StatusPill, statusTone } from "@/components/ui/StatusPill";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { formatIsoDateAsDdMmYyyy } from "@/lib/date-format";
import { formatMetric, unavailable, type DashboardMetric } from "@/lib/dashboard";
import { canReadOpportunity, formatVnd, listOpportunities, openStages, opportunityKey, stages, type Opportunity } from "@/lib/opportunities";
import { channelRows, donutStops, funnelRows, panelState } from "@/lib/overview-metrics";

const percent = (value: number) => `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;
type Source = { pending: boolean; metrics: DashboardMetric[] | undefined };
const empty = (text: string) => <p className="panel-empty">{text}</p>;

export function LeadFunnelPanel({ pending, metrics }: Source) {
  if (pending) return <PanelCard id="funnel-title" title="Phễu Lead" icon={FunnelIcon}><PanelSkeleton label="Đang tải phễu Lead…" /></PanelCard>;
  const group = (metrics ?? []).filter(metric => /^A0[234]_/.test(metric.metricId));
  if (panelState(group) === "hidden") return null;
  const rows = funnelRows(group), max = Math.max(...rows.map(row => row.count), 1);
  const ratios = group.filter(metric => /^A0[34]_/.test(metric.metricId) && !unavailable(metric));
  return <PanelCard id="funnel-title" title="Phễu Lead" icon={FunnelIcon} href="/app/lead" note="Hiện tại, không đổi theo kỳ">
    {!rows.length ? empty("Chưa có Lead để hiển thị phễu.") : <ol className="funnel-list">{rows.map(row => <li key={row.status}>
      <span className="funnel-label">{row.label}</span><strong>{row.count.toLocaleString("vi-VN")} <small>({percent(row.percent)})</small></strong>
      <span className="funnel-track" aria-hidden="true"><span className="funnel-bar" style={{ width: `${Math.max(4, (row.count / max) * 100)}%` }} /></span>
    </li>)}</ol>}
    {ratios.length > 0 && <dl className="funnel-ratios">{ratios.map(metric => <div key={metric.metricId}><dt>{metric.metricId.startsWith("A03_") ? "Tỷ lệ đủ điều kiện" : "Tỷ lệ chuyển thành khách hàng"}</dt><dd>{formatMetric(metric)}</dd></div>)}</dl>}
  </PanelCard>;
}

export function ChannelPanel({ pending, metrics }: Source) {
  if (pending) return <PanelCard id="channel-title" title="Tương tác theo kênh" icon={ChartBarIcon}><PanelSkeleton label="Đang tải tương tác theo kênh…" /></PanelCard>;
  const group = (metrics ?? []).filter(metric => metric.metricId === "D01_INTERACTIONS_BY_CHANNEL");
  if (panelState(group) === "hidden") return null;
  const rows = channelRows(group);
  const color = (index: number) => `var(--pose-chart-${Math.min(index + 1, 6)})`;
  const stops = donutStops(rows, color);
  return <PanelCard id="channel-title" title="Tương tác theo kênh" icon={ChartBarIcon} href="/app/tuong-tac" note="Theo kỳ đã chọn">
    {!rows.length ? empty("Chưa có tương tác trong kỳ đã chọn.") : <div className="channel-body">
      <span className="channel-donut" style={{ background: `conic-gradient(${stops})` }} aria-hidden="true" />
      <ul className="channel-legend">{rows.map((row, index) => <li key={row.channel}><span className="channel-swatch" style={{ background: color(index) }} aria-hidden="true" /><span>{row.label}</span><strong>{row.count.toLocaleString("vi-VN")} <small>({percent(row.percent)})</small></strong></li>)}</ul>
    </div>}
  </PanelCard>;
}

const customerName = (item: Opportunity) => item.customer?.name ?? item.lead?.name ?? "Chưa gắn khách hàng";
export function OpportunitiesPanel() {
  const { user } = useSession();
  const allowed = canReadOpportunity(user);
  const list = useQuery({ queryKey: [...opportunityKey(user), "overview"], queryFn: () => listOpportunities(new URLSearchParams({ size: "20", page: "0" })), enabled: allowed, retry: false });
  if (!allowed) return null;
  const title = "Cơ hội mở cập nhật gần đây";
  if (list.isPending) return <PanelCard id="opportunities-title" title={title} icon={BriefcaseIcon}><PanelSkeleton label="Đang tải cơ hội…" rows={4} /></PanelCard>;
  if (list.isError) return <PanelCard id="opportunities-title" title={title} icon={BriefcaseIcon}><div role="alert" className="panel-empty">Không thể tải cơ hội. <Button variant="secondary" onClick={() => void list.refetch()}>Thử lại</Button></div></PanelCard>;
  const items = list.data.items.filter(item => openStages.includes(item.stage)).slice(0, 5);
  return <PanelCard id="opportunities-title" title={title} icon={BriefcaseIcon} href="/app/co-hoi" className="panel-wide" note="Sắp theo lần cập nhật gần nhất, chỉ cơ hội còn mở">
    {!items.length ? empty("Chưa có cơ hội đang mở trong phạm vi của bạn.") : <div className="panel-table-wrap"><table className="panel-table"><caption className="sr-only">{title}</caption>
      <thead><tr><th scope="col">Tên</th><th scope="col">Khách hàng</th><th scope="col" className="num">Giá trị</th><th scope="col">Giai đoạn</th><th scope="col">Ngày dự kiến</th></tr></thead>
      <tbody>{items.map(item => <tr key={item.id}><th scope="row"><Link href={`/app/co-hoi/${item.id}`}>{item.title}</Link></th><td>{customerName(item)}</td><td className="num">{item.currencyCode === "VND" ? formatVnd(item.expectedValue) : `${item.expectedValue ?? "Chưa cập nhật"} ${item.currencyCode}`}</td><td><StatusPill tone={statusTone(item.stage)}>{stages[item.stage]}</StatusPill></td><td>{item.expectedCloseDate ? formatIsoDateAsDdMmYyyy(item.expectedCloseDate) : "Chưa có"}</td></tr>)}</tbody>
    </table></div>}
  </PanelCard>;
}

type Conversation = { id: string; channelType: string; channelName: string; lastMessageAt: string | null; lastMessagePreview: string | null };
export function ConversationsPanel({ enabled }: { enabled: boolean }) {
  const { user } = useSession();
  const conversations = useQuery({ queryKey: ["overview-conversations", user.organization.id, user.id], queryFn: () => api.request<{ items: Conversation[] }>("/api/backend/conversations?size=5", undefined, { suppressForbiddenNavigation: true }), enabled, retry: false });
  if (!enabled) return null;
  return <PanelCard id="recent-conversations-title" title="Hội thoại mới nhất" icon={ChatBubbleLeftRightIcon} href="/app/hoi-thoai" linkLabel="Mở hộp thư">
    {conversations.isPending && <PanelSkeleton label="Đang tải hội thoại…" />}
    {conversations.isError && <div role="alert" className="panel-empty">Không thể tải hội thoại. <Button variant="secondary" onClick={() => void conversations.refetch()}>Thử lại</Button></div>}
    {conversations.data && (conversations.data.items.length ? <ul className="overview-conversations">{conversations.data.items.map(item => <li key={item.id}><Link href="/app/hoi-thoai"><strong>{item.lastMessagePreview ?? "Chưa có tin nhắn"}</strong><span className="overview-conversation-meta"><ChannelChip channel={item.channelType} /><span>{item.channelName}</span>{item.lastMessageAt && <time dateTime={item.lastMessageAt}>{new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(new Date(item.lastMessageAt))}</time>}</span></Link></li>)}</ul> : empty("Chưa có hội thoại."))}
  </PanelCard>;
}
