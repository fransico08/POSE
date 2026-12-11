import Image from "next/image";
import type { ReactNode } from "react";
import { industryVisual } from "@/config/industry-visuals";
import { RetailArt } from "@/components/shared/RetailArt";

/** Welcome strip. The picture is decorative and always sits under a dark overlay so white text keeps its contrast. */
export function IndustryBanner({ code, children }: { code?: string | null; children: ReactNode }) {
  const visual = industryVisual(code);
  return <div className={`overview-hero overview-hero-${visual.kind}`} data-industry={visual.kind}>
    {visual.kind === "photo" && <Image className="overview-hero-image" src={visual.image} alt="" fill sizes="(max-width: 767px) 100vw, 60vw" />}
    {visual.kind === "retail" && <RetailArt className="overview-hero-art" slice />}
    {children}
  </div>;
}
