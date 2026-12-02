import Link from "next/link";
import type { ReactNode } from "react";
export function StatCard({ label, value, hint, compare, tone = "default", featured = false, href, icon, heading = false, metric }: { label: string; value: ReactNode; hint?: ReactNode; compare?: ReactNode; tone?: "default" | "accent" | "success" | "danger"; featured?: boolean; href?: string; icon?: ReactNode; heading?: boolean; metric?: string }) {
  const content = <>{icon && <span className="pose-stat-icon" aria-hidden="true">{icon}</span>}{heading ? <h3 className="pose-stat-label">{label}</h3> : <span className="pose-stat-label">{label}</span>}{" "}<strong className="pose-stat-value">{value}</strong>{hint && <span className="pose-stat-hint">{hint}</span>}{compare}</>;
  const className = `pose-stat pose-stat-${tone}${featured ? " pose-stat-featured" : ""}`;
  return href ? <Link href={href} className={className} data-metric={metric}>{content}</Link> : <article className={className} data-metric={metric}>{content}</article>;
}
