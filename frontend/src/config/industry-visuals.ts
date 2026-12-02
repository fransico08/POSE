import education from "@/assets/landing/frames/education.jpg";
import property from "@/assets/landing/frames/property.jpg";
import software from "@/assets/landing/frames/software.jpg";
import logistics from "@/assets/landing/frames/logistics.jpg";
import clinic from "@/assets/landing/frames/clinic.jpg";

const industries = { EDU: education, REA: property, TECH: software, LOG: logistics, CLI: clinic } as const;

export function industryVisual(code?: string | null) {
  const key = code?.trim().toUpperCase();
  if (key === "RET") return { kind: "retail" as const };
  if (key && key in industries) return { kind: "photo" as const, image: industries[key as keyof typeof industries] };
  return { kind: "fallback" as const };
}
