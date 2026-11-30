import type { ReactNode, Ref } from "react";
export function PageHeader({ title, eyebrow, description, actions, headingRef }: { title: string; eyebrow?: string; description?: ReactNode; actions?: ReactNode; headingRef?: Ref<HTMLHeadingElement> }) {
  return <header className="pose-page-header">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h1>{description && <div>{description}</div>}{actions && <div>{actions}</div>}</header>;
}
