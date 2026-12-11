import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
/** A framed dashboard section: heading with icon, optional "view all" link at a fixed position. */
export function PanelCard({ id, title, icon: Icon, href, linkLabel = "Xem tất cả", note, className = "", children }: { id: string; title: string; icon?: Icon; href?: string; linkLabel?: string; note?: ReactNode; className?: string; children: ReactNode }) {
  return <section className={`panel-card ${className}`.trim()} aria-labelledby={id}>
    <header className="panel-card-head">
      <h2 id={id}>{Icon && <Icon aria-hidden="true" />}{title}</h2>
      {href && <Link className="panel-card-link" href={href}>{linkLabel}<span className="sr-only"> {title}</span></Link>}
    </header>
    {note && <p className="panel-card-note">{note}</p>}
    {children}
  </section>;
}
export function PanelSkeleton({ rows = 3, label }: { rows?: number; label: string }) {
  return <div className="panel-skeleton" aria-busy="true"><p role="status" className="sr-only">{label}</p>{Array.from({ length: rows }, (_, index) => <span key={index} className="skeleton" aria-hidden="true" />)}</div>;
}
