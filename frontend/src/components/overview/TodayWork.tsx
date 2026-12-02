"use client";
import Link from "next/link";
import { useId, useState, type ComponentType, type SVGProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDaysIcon, ClockIcon, CurrencyDollarIcon, PhoneIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import { useSession } from "@/components/session/SessionGate";
import { Alert } from "@/components/ui/Alert";
import { ErrorState } from "@/components/ui/ErrorState";
import { PanelCard, PanelSkeleton } from "@/components/ui/PanelCard";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { dashboardKey } from "@/lib/dashboard";
import { StatusPill } from "@/components/ui/StatusPill";
import { Button } from "@/components/ui/Button";

type TodayItem = { type: string; rank: number; subjectId: string; title: string; ownerName?: string; reason: string; href: string };
type TodayResponse = { applicable: boolean; items: TodayItem[] };
const names: Record<string, string> = {
  OVERDUE_TASK: "Nhiệm vụ quá hạn", LEAD_RESPONSE_OVERDUE: "Lead chờ phản hồi",
  HANDOVER_NOT_CONTACTED: "Khách hàng chờ liên hệ", IDLE_OPPORTUNITY: "Cơ hội chưa chăm sóc",
  TASK_DUE_TODAY: "Nhiệm vụ đến hạn hôm nay",
};
type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const icons: Record<string, Icon> = {
  OVERDUE_TASK: ClockIcon, LEAD_RESPONSE_OVERDUE: UserPlusIcon, HANDOVER_NOT_CONTACTED: PhoneIcon,
  IDLE_OPPORTUNITY: CurrencyDollarIcon, TASK_DUE_TODAY: CalendarDaysIcon,
};

export function TodayWork() {
  const { user } = useSession();
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const allowed = user.permissions.includes("dashboard.read");
  const query = useQuery({
    queryKey: [...dashboardKey(user), "today"],
    queryFn: () => api.request<TodayResponse>("/api/backend/dashboard/today", undefined, { suppressForbiddenNavigation: true }),
    enabled: allowed, retry: false,
  });
  if (!allowed || query.data?.applicable === false) return null;
  return <PanelCard id="today-work-title" title="Việc hôm nay" icon={CalendarDaysIcon} className="today-work" href={user.permissions.includes("task.manage") ? "/app/nhiem-vu" : undefined} linkLabel="Xem tất cả">
    {query.isPending && <PanelSkeleton label="Đang tải việc hôm nay…" />}
    {query.isError && (query.error instanceof ApiError && query.error.status === 403
      ? <Alert>Bạn không có quyền xem việc hôm nay.</Alert>
      : <ErrorState inline message="Không thể tải việc hôm nay." reset={() => void query.refetch()} />)}
    {query.data && (query.data.items.length === 0 ? <p className="panel-empty">Hôm nay chưa có việc cần ưu tiên</p> :
      <><ol id={listId} className="today-work-list">{[...query.data.items].sort((a, b) => a.rank - b.rank).slice(0, expanded ? undefined : 5).map((item, index) => {
        const TypeIcon = icons[item.type] ?? ClockIcon;
        return <li key={`${item.type}-${item.subjectId}-${index}`}>
          <span className={`today-work-icon${item.rank === 1 ? " today-work-icon-urgent" : ""}`} aria-hidden="true"><TypeIcon /></span>
          <div className="today-work-body">
            <StatusPill tone={item.rank === 1 ? "danger" : "accent"}>{names[item.type] ?? "Việc cần xử lý"}</StatusPill>
            <Link className="today-work-title" href={item.href}>Mở {item.title}</Link><p className="today-work-reason">{item.reason}</p>{item.ownerName && <p className="today-work-owner">Phụ trách: {item.ownerName}</p>}
          </div>
        </li>;
      })}</ol>{query.data.items.length > 5 && <Button variant="secondary" className="today-work-toggle" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(!expanded)}>{expanded ? "Thu gọn" : `Xem thêm (${query.data.items.length - 5})`}</Button>}</>)}
  </PanelCard>;
}
