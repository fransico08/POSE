import { Squares2X2Icon } from "@heroicons/react/24/outline";
export function EmptyState({ title, children, headingLevel = "h3" }: { title: string; children: React.ReactNode; headingLevel?: "h1" | "h2" | "h3" }) {
  const Heading = headingLevel;
  return <section className="empty-state"><Squares2X2Icon aria-hidden="true" /><Heading className="empty-state-title">{title}</Heading><p>{children}</p></section>;
}
