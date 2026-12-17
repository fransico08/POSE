import { SparklesIcon } from "@heroicons/react/20/solid";

/** Marks AI-generated content. Decorative: the sentence next to it carries the meaning. */
export function AiBadge() {
  return (
    <span className="ai-badge" aria-hidden="true">
      <SparklesIcon className="ai-badge-icon" />
      <span>AI</span>
    </span>
  );
}
