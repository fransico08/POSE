"use client";
import Link from "next/link";
import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from "@heroicons/react/24/outline";
import { IconButton } from "@/components/ui/Button";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { implementedNavigation } from "@/config/navigation";
import { displayRoles, initials } from "@/config/roles";
import type { SessionUser } from "@/lib/session/types";
export function AppSidebar({ user, collapsed = false, mobile = false, onToggle, onNavigate }: { user: SessionUser; collapsed?: boolean; mobile?: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const path = usePathname() ?? "", items = implementedNavigation(user.permissions, user.roles);
  const groups = [...new Set(items.map(entry => entry.group))];
  const navRef = useRef<HTMLElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || collapsed) { setHasMoreBelow(false); return; }
    const update = () => setHasMoreBelow(nav.scrollHeight - nav.scrollTop - nav.clientHeight > 2);
    const keepActiveVisible = () => {
      const active = nav.querySelector<HTMLElement>('.navigation-link[aria-current="page"]');
      active?.scrollIntoView?.({ block: "nearest" });
      update();
    };
    keepActiveVisible();
    nav.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", keepActiveVisible);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(keepActiveVisible) : null;
    observer?.observe(nav);
    return () => { nav.removeEventListener("scroll", update); window.removeEventListener("resize", keepActiveVisible); observer?.disconnect(); };
  }, [collapsed, items.length, path]);
  return <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobile ? "sidebar-mobile" : ""}`}>
    <div className="sidebar-top">
      <header className="sidebar-brand"><span className="brand-symbol" aria-hidden="true">P</span><strong className="sidebar-copy">POSE CRM</strong></header>
      {!mobile && <IconButton variant="on-dark" className="sidebar-toggle" aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"} aria-expanded={!collapsed} aria-controls="desktop-sidebar-navigation" onClick={onToggle}>{collapsed ? <ChevronDoubleRightIcon aria-hidden="true" /> : <ChevronDoubleLeftIcon aria-hidden="true" />}</IconButton>}
    </div>
    <div className="sidebar-nav-wrap" data-scroll-more={hasMoreBelow ? "true" : undefined}>
      <nav ref={navRef} id={mobile ? "drawer-sidebar-navigation" : "desktop-sidebar-navigation"} aria-label="Điều hướng chính">
        {groups.map(group => { const entries = items.filter(entry => entry.group === group); const activeIndex = entries.findIndex(entry => path === entry.route || (entry.route !== "/app" && path.startsWith(`${entry.route}/`))); const indicatorStyle: CSSProperties & { "--active-index": number } = { "--active-index": activeIndex, opacity: activeIndex < 0 ? 0 : 1 }; return <div className="navigation-section" key={group}><p className="navigation-group sidebar-copy">{group}</p><div className="navigation-track"><span className="navigation-indicator" aria-hidden="true" style={indicatorStyle} /><ul>{entries.map(entry => { const Icon = entry.icon, active = path === entry.route || (entry.route !== "/app" && path.startsWith(`${entry.route}/`)); return <li key={entry.route}><Link href={entry.route} aria-current={active ? "page" : undefined} aria-label={entry.label} className="navigation-link" onClick={onNavigate}><Icon aria-hidden="true" /><span className="navigation-label">{entry.label}</span></Link></li>; })}</ul></div></div>; })}
      </nav>
      {hasMoreBelow && !collapsed && <span className="sidebar-scroll-hint" aria-hidden="true">Cuộn để xem thêm</span>}
    </div>
    <footer className="sidebar-user"><span className="avatar" aria-hidden="true">{initials(user.fullName)}</span><span className="sidebar-copy"><strong>{user.fullName}</strong><small>{displayRoles(user.roles)}</small></span><small className="sidebar-email sidebar-copy">{user.email}</small>{collapsed && <span className="sr-only">{user.fullName}, {displayRoles(user.roles)}</span>}</footer>
  </aside>;
}
