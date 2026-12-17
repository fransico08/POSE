"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/components/session/SessionGate";
import { Alert } from "@/components/ui/Alert";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusPill, statusTone } from "@/components/ui/StatusPill";
import { Avatar } from "@/components/ui/Avatar";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ApiError } from "@/lib/api/client";
import { formatInstantAsDdMmYyyyHhMm } from "@/lib/date-format";
import { getLeads } from "@/lib/leads";
import { getCustomers } from "@/lib/customers";
import { canCreateCrm, canReadCrm, crmBase, crmErrorMessage, crmKey, crmTitle, customerStatuses, customerTypes, displayValue, getCrmOwners, getScopedOfferings, hasRole, leadStatuses, mayReadOfferings, sources, type CrmKind } from "@/lib/crm";

function formatEmailCell(email: string | null) {
  if (!email) return displayValue(email);
  const at = email.indexOf("@");
  if (at <= 0) return email;
  return <>{email.slice(0, at + 1)}<wbr />{email.slice(at + 1)}</>;
}
const keys = ["search", "status", "offeringId", "customerType", "ownerUserId", "page", "size"] as const;
export function CrmList({ kind }: { kind: CrmKind }) {
  const { user } = useSession();
  const [filters, setFilters] = useState<Record<string, string>>({ page: "0", size: "20" });
  const [search, setSearch] = useState("");
  const [ownerNotice, setOwnerNotice] = useState(false);
  const [ready, setReady] = useState(false);
  const manager = hasRole(user, ["ADMIN", "MANAGER"]);
  const allowed = canReadCrm(user, kind);
  useEffect(() => {
    function restore() {
      const query = new URLSearchParams(window.location.search);
      const next: Record<string, string> = { page: "0", size: "20" };
      keys.forEach(key => { const value = query.get(key); if (value && (key !== "ownerUserId" || manager)) next[key] = value; });
      setFilters(next); setSearch(next.search ?? ""); setOwnerNotice(false); setReady(true);
    }
    restore(); window.addEventListener("popstate", restore); return () => window.removeEventListener("popstate", restore);
  }, [manager]);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setFilters(current => current.search === search.trim() ? current : { ...current, search: search.trim(), page: "0" }), 350);
    return () => window.clearTimeout(timer);
  }, [search, ready]);
  useEffect(() => {
    if (!ready) return;
    const query = new URLSearchParams();
    keys.forEach(key => { if (filters[key] && !(key === "ownerUserId" && !manager) && !(kind === "customer" && key === "offeringId") && !(kind === "lead" && key === "customerType")) query.set(key, filters[key]); });
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${query}`);
  }, [filters, ready, manager, kind]);
  const owners = useQuery({ queryKey: [...crmKey(kind, user), "filter-owners"], queryFn: () => getCrmOwners(kind), enabled: allowed && manager });
  const ownerValid = !filters.ownerUserId || Boolean(owners.data?.some(owner => owner.id === filters.ownerUserId));
  useEffect(() => {
    if (!manager || !owners.isSuccess || !filters.ownerUserId || ownerValid) return;
    const timer = window.setTimeout(() => { setFilters(current => ({ ...current, ownerUserId: "", page: "0" })); setOwnerNotice(true); }, 0);
    return () => window.clearTimeout(timer);
  }, [manager, owners.isSuccess, filters.ownerUserId, ownerValid]);
  const query = new URLSearchParams(Object.entries(filters).filter(([key, value]) => Boolean(value) && !(key === "ownerUserId" && (!manager || !ownerValid)) && !(kind === "customer" && key === "offeringId") && !(kind === "lead" && key === "customerType")));
  const list = useQuery({ queryKey: [...crmKey(kind, user), "list", query.toString()], queryFn: () => kind === "lead" ? getLeads(query) : getCustomers(query), enabled: allowed && ready && (!manager || !filters.ownerUserId || owners.isSuccess) });
  const offerings = useQuery({ queryKey: ["crm-offering-filter", user.organization.id, user.id], queryFn: () => getScopedOfferings(false), enabled: allowed && kind === "lead" && mayReadOfferings(user) });
  const change = (name: string, value: string) => setFilters(current => ({ ...current, [name]: value, page: name === "page" ? value : "0" }));
  if (!allowed) return <section className="offering-section"><EmptyState headingLevel="h1" title="Bạn không có quyền truy cập">Liên hệ quản trị viên để được cấp quyền phù hợp.</EmptyState></section>;
  const statuses = kind === "lead" ? leadStatuses : customerStatuses;
  const hasFilters = Boolean(filters.search || filters.status || filters.offeringId || filters.customerType || filters.ownerUserId);
  return <div className="offering-page">
    <PageHeader eyebrow="Bán hàng" title={crmTitle(kind)} description="Tra cứu hồ sơ trong phạm vi được phân công." actions={canCreateCrm(user, kind) && <ButtonLink variant="primary" shape="pill" arrow href={`${crmBase(kind)}/them`}>{kind === "lead" ? "Thêm Lead" : "Thêm khách hàng"}</ButtonLink>} />
    <section className="offering-section" aria-label="Tìm kiếm và bộ lọc"><div className="offering-filters">
      <div className="field list-status-filter"><span>Trạng thái</span><SegmentedTabs label="Trạng thái" value={filters.status ?? ""} onChange={value => change("status", value)} options={[{value:"",label:"Tất cả"},...Object.entries(statuses).map(([value,label]) => ({value,label}))]} /></div>
      <div className="field offering-search-field"><label htmlFor="crm-search">Tìm theo tên, email hoặc điện thoại</label><input id="crm-search" className="input" value={search} maxLength={200} onChange={event => setSearch(event.target.value)} /></div>

      {kind === "lead" && <div className="field"><label htmlFor="crm-offering">Sản phẩm/dịch vụ</label><select className="input" id="crm-offering" value={filters.offeringId ?? ""} onChange={event => change("offeringId", event.target.value)}><option value="">Tất cả</option>{offerings.data?.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select>{offerings.isError && <p>Không tải được sản phẩm/dịch vụ để lọc.</p>}</div>}
      {kind === "customer" && <div className="field"><label htmlFor="crm-type">Loại khách hàng</label><select className="input" id="crm-type" value={filters.customerType ?? ""} onChange={event => change("customerType", event.target.value)}><option value="">Tất cả</option>{Object.entries(customerTypes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>}
      {manager && <div className="field"><label htmlFor="crm-owner">Người phụ trách</label><select className="input" id="crm-owner" value={ownerValid ? filters.ownerUserId ?? "" : ""} disabled={owners.isPending || owners.isError} onChange={event => { setOwnerNotice(false); change("ownerUserId", event.target.value); }}><option value="">Tất cả</option>{owners.data?.map(owner => <option key={owner.id} value={owner.id}>{owner.fullName}</option>)}</select>{owners.isError && <><p>Không tải được người phụ trách.</p><Button variant="secondary" onClick={() => void owners.refetch()}>Thử lại</Button></>}</div>}
      {hasFilters && <Button variant="ghost" onClick={() => { setSearch(""); setOwnerNotice(false); setFilters({ page: "0", size: "20" }); }}>Xóa bộ lọc</Button>}
    </div></section>
    {ownerNotice && <p role="status">Người phụ trách trong liên kết không còn trong phạm vi; đã bỏ bộ lọc.</p>}
    {(!ready || list.isPending) && <section className="offering-section" aria-busy="true"><p role="status">Đang tải danh sách…</p><div className="offering-skeleton" /><div className="offering-skeleton" /></section>}
    {list.isError && <section className="offering-section">{list.error instanceof ApiError && list.error.status === 403 ? <Alert>{crmErrorMessage(list.error)}</Alert> : <ErrorState inline message={crmErrorMessage(list.error)} reset={() => void list.refetch()} />}</section>}
    {list.data && !list.data.items.length && <section className="offering-section"><EmptyState title={hasFilters ? "Không tìm thấy kết quả" : `Chưa có ${kind === "lead" ? "Lead" : "khách hàng"}`} action={!hasFilters && canCreateCrm(user, kind) ? <ButtonLink variant="primary" shape="pill" arrow href={`${crmBase(kind)}/them`}>{kind === "lead" ? "Tạo Lead đầu tiên" : "Tạo khách hàng đầu tiên"}</ButtonLink> : undefined}>{hasFilters ? "Thử đổi từ khóa hoặc xóa bộ lọc." : "Chưa có hồ sơ trong phạm vi của bạn."}</EmptyState></section>}
    {list.data && list.data.items.length > 0 && <section className="offering-section"><div className="offering-table-scroll"><table className="offering-table crm-list-table"><caption className="sr-only">Danh sách {crmTitle(kind)}</caption><thead><tr><th scope="col">Tên</th><th scope="col">Liên hệ</th><th scope="col">{kind === "lead" ? "Nguồn" : "Loại"}</th><th scope="col">Sản phẩm/dịch vụ</th><th scope="col">Người phụ trách</th><th scope="col">Trạng thái</th><th scope="col">Cập nhật</th></tr></thead><tbody>{list.data.items.map(item => <tr key={item.id}><th scope="row"><Link className="offering-name" href={`${crmBase(kind)}/${item.id}`}>{item.displayName}</Link></th><td><span className="crm-contact-email" title={displayValue(item.email)}>{formatEmailCell(item.email)}</span><span className="crm-contact-phone">{displayValue(item.phone)}</span></td><td>{displayValue((kind === "lead" ? sources[item.source ?? ""] : customerTypes[item.customerType ?? ""]))}</td><td>{displayValue(item.offeringName)}</td><td><span className="list-owner" title={displayValue(item.ownerName)}>{item.ownerName && <Avatar name={item.ownerName} decorative />}<span className="list-owner-name">{displayValue(item.ownerName)}</span></span></td><td><StatusPill tone={statusTone(item.status)}>{statuses[item.status] ?? item.status}</StatusPill></td><td>{formatInstantAsDdMmYyyyHhMm(item.updatedAt)}</td></tr>)}</tbody></table></div><div className="offering-mobile-cards">{list.data.items.map(item => <article className="offering-mobile-card" key={item.id}><header><Link className="offering-name" href={`${crmBase(kind)}/${item.id}`}>{item.displayName}</Link><StatusPill tone={statusTone(item.status)}>{statuses[item.status] ?? item.status}</StatusPill></header><dl><div><dt>Liên hệ</dt><dd>{displayValue(item.email)} · {displayValue(item.phone)}</dd></div><div><dt>{kind === "lead" ? "Nguồn" : "Loại"}</dt><dd>{displayValue(kind === "lead" ? sources[item.source ?? ""] : customerTypes[item.customerType ?? ""])}</dd></div><div><dt>Sản phẩm/dịch vụ</dt><dd>{displayValue(item.offeringName)}</dd></div><div><dt>Người phụ trách</dt><dd>{displayValue(item.ownerName)}</dd></div><div><dt>Cập nhật</dt><dd>{formatInstantAsDdMmYyyyHhMm(item.updatedAt)}</dd></div></dl></article>)}</div><footer className="offering-pagination"><p>Trang {list.data.page + 1} / {Math.max(1, list.data.totalPages)}</p><div><Button variant="secondary" disabled={list.data.page <= 0} onClick={() => change("page", String(list.data.page - 1))}>Trước</Button><Button variant="secondary" disabled={list.data.page + 1 >= list.data.totalPages} onClick={() => change("page", String(list.data.page + 1))}>Sau</Button></div></footer></section>}
  </div>;
}
