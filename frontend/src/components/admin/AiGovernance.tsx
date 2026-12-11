"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { can } from "@/config/navigation";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { PanelCard } from "@/components/ui/PanelCard";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { StatCard } from "@/components/ui/StatCard";
import { StatusPill } from "@/components/ui/StatusPill";
import {
  adminErrorMessage,
  adminKey,
  aiProviderLabel,
  aiStatusLabel,
  aiStatusTone,
  aiUseCaseLabel,
  getAiAdminStatus,
  getAiMetrics,
} from "@/lib/admin";

const RANGE_OPTIONS = [
  { value: "7", label: "7 ngày" },
  { value: "30", label: "30 ngày" },
  { value: "90", label: "90 ngày" },
];

const intFormatter = new Intl.NumberFormat("vi-VN");

function formatUsd(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `$${value.toFixed(digits)}`;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "Chưa có dữ liệu";
  return `${(value * 100).toFixed(1).replace(".", ",")}%`;
}

export function AiGovernance() {
  const { user } = useSession();
  const canAccess = can(user.permissions, ["ai.admin", "ai.metrics.read"]);
  const canReadStatus = can(user.permissions, "ai.assist.use");
  const canReadMetrics = can(user.permissions, "ai.metrics.read");

  const [days, setDays] = useState("30");

  const { startIso, endIso } = useMemo(() => {
    const end = new Date();
    const start = new Date(end.getTime() - Number(days) * 24 * 60 * 60 * 1000);
    return { startIso: start.toISOString(), endIso: end.toISOString() };
  }, [days]);

  const statusQuery = useQuery({
    queryKey: adminKey("ai-status", user),
    enabled: canAccess && canReadStatus,
    queryFn: getAiAdminStatus,
  });

  const metricsQuery = useQuery({
    queryKey: [...adminKey("ai-metrics", user), days],
    enabled: canAccess && canReadMetrics,
    queryFn: () => getAiMetrics(startIso, endIso),
  });

  if (!canAccess) {
    return (
      <EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">
        Tài khoản hiện tại không có quyền xem thông tin quản trị và thống kê AI.
      </EmptyState>
    );
  }

  const status = statusQuery.data;
  const metrics = metricsQuery.data;
  const counts = metrics?.counts ?? [];
  const totalCalls = counts.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="Quản trị"
        title="Quản trị AI"
        description={`Giám sát trạng thái nhà cung cấp, hạn mức tháng và hiệu năng sử dụng AI tại ${user.organization.name}.`}
      />

      <Alert tone="info">
        Giao diện quản trị chỉ hiển thị số liệu tổng hợp và trạng thái cấu hình; không hiển thị khóa API, prompt hay nội dung hội thoại thô.
      </Alert>

      {canReadStatus && (
        <PanelCard id="admin-ai-status-panel" title="Trạng thái và hạn mức tháng">
          {statusQuery.isPending ? (
            <p role="status" className="helper">
              Đang tải trạng thái AI…
            </p>
          ) : statusQuery.isError ? (
            <ErrorState
              inline
              message={adminErrorMessage(statusQuery.error, "Không thể tải trạng thái AI.")}
              reset={() => void statusQuery.refetch()}
            />
          ) : status ? (
            <div className="admin-stat-grid">
              <StatCard
                label="Trạng thái AI"
                value={status.enabled ? "Đang bật" : "Đang tắt"}
                tone={status.enabled ? "success" : "default"}
                hint={status.enabled ? "Sẵn sàng phục vụ các tác vụ AI" : "Tính năng AI đang tạm tắt ở cấu hình máy chủ"}
              />
              <StatCard
                label="Nhà cung cấp"
                value={status.provider ? aiProviderLabel(status.provider) : "Ẩn theo quyền"}
                hint={status.provider ? "Cấu hình qua biến môi trường máy chủ" : "Cần quyền Quản trị AI (ai.admin)"}
              />
              <StatCard
                label="Hạn mức tháng còn lại"
                value={
                  status.remainingBudgetUsd !== undefined && status.remainingBudgetUsd !== null
                    ? formatUsd(status.remainingBudgetUsd, 2)
                    : "Ẩn theo quyền"
                }
                tone="accent"
                hint="Tính bằng USD trong tháng hiện tại"
              />
            </div>
          ) : null}
        </PanelCard>
      )}

      {canReadMetrics && (
        <PanelCard
          id="admin-ai-metrics-panel"
          title="Thống kê vận hành AI"
          note={`${intFormatter.format(totalCalls)} lượt gọi trong ${days} ngày`}
        >
          <div className="admin-toolbar" style={{ marginBottom: "var(--space-4)" }}>
            <SegmentedTabs
              label="Chọn khoảng thời gian thống kê AI"
              options={RANGE_OPTIONS}
              value={days}
              onChange={setDays}
            />
          </div>

          {metricsQuery.isPending ? (
            <p role="status" className="helper">
              Đang tải thống kê AI…
            </p>
          ) : metricsQuery.isError ? (
            <ErrorState
              inline
              message={adminErrorMessage(metricsQuery.error, "Không thể tải thống kê sử dụng AI.")}
              reset={() => void metricsQuery.refetch()}
            />
          ) : metrics ? (
            <div className="admin-form">
              <div className="admin-stat-grid">
                <StatCard
                  label="Chi phí ước tính"
                  value={formatUsd(metrics.costEstimateUsd, 4)}
                  hint={`Trong ${days} ngày gần đây (USD)`}
                />
                <StatCard
                  label="Token đầu vào"
                  value={intFormatter.format(metrics.inputTokens)}
                  hint={`Đầu ra: ${intFormatter.format(metrics.outputTokens)} token`}
                />
                <StatCard
                  label="Tỷ lệ chấp nhận gợi ý"
                  value={formatPercent(metrics.acceptanceRate)}
                  tone="success"
                  hint="Dựa trên các gợi ý đã duyệt"
                />
                <StatCard
                  label="Độ trễ (p50 / p95)"
                  value={
                    metrics.latencyP50Ms !== null && metrics.latencyP95Ms !== null
                      ? `${intFormatter.format(metrics.latencyP50Ms)} / ${intFormatter.format(metrics.latencyP95Ms)} ms`
                      : "Chưa có dữ liệu"
                  }
                  hint="Thời gian phản hồi nhà cung cấp"
                />
              </div>

              {counts.length === 0 ? (
                <EmptyState title="Chưa có lượt gọi AI trong khoảng thời gian này">
                  Thử chọn khoảng thời gian rộng hơn hoặc sử dụng các tính năng Copilot / trích xuất tín hiệu để ghi nhận số liệu.
                </EmptyState>
              ) : (
                <div className="offering-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th scope="col">Nghiệp vụ AI</th>
                        <th scope="col">Trạng thái</th>
                        <th scope="col" className="cell-num">Số lượt gọi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {counts.map(row => (
                        <tr key={`${row.useCase}-${row.status}`}>
                          <td>{aiUseCaseLabel(row.useCase)}</td>
                          <td>
                            <StatusPill tone={aiStatusTone(row.status)}>
                              {aiStatusLabel(row.status)}
                            </StatusPill>
                          </td>
                          <td className="cell-num">{intFormatter.format(row.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="helper" style={{ margin: 0 }}>
                Lưu ý: Backend hiện cung cấp API trạng thái và số liệu tổng hợp theo kỳ; danh sách chi tiết từng lượt gọi (model, phiên bản prompt, mã lỗi riêng lẻ) cần bổ sung endpoint chuyên biệt ở giai đoạn tiếp theo.
              </p>
            </div>
          ) : null}
        </PanelCard>
      )}
    </div>
  );
}
