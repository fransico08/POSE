import Image from "next/image";
import education from "@/assets/landing/frames/education.jpg";
import property from "@/assets/landing/frames/property.jpg";
import software from "@/assets/landing/frames/software.jpg";
import logistics from "@/assets/landing/frames/logistics.jpg";
import clinic from "@/assets/landing/frames/clinic.jpg";
import educationWash from "@/assets/landing/frames/wash/education.jpg";
import propertyWash from "@/assets/landing/frames/wash/property.jpg";
import softwareWash from "@/assets/landing/frames/wash/software.jpg";
import logisticsWash from "@/assets/landing/frames/wash/logistics.jpg";
import clinicWash from "@/assets/landing/frames/wash/clinic.jpg";
import { heroFrames } from "@/content/landing";
import { HeroBackdrop } from "./HeroBackdrop";
import { RetailArt } from "@/components/shared/RetailArt";
const photos = { education, property, software, logistics, clinic };
// 48x64 washes stay under Chrome's low-content LCP threshold when stretched behind the hero.
const washes = { education: educationWash, property: propertyWash, software: softwareWash, logistics: logisticsWash, clinic: clinicWash };
const retailWash = "linear-gradient(135deg, #1e293b, #78350f)";
export function HeroFrames() {
  // Cards mount client-side on wide screens only, so eager loading never reaches mobile and adds no preload.
  const cards = heroFrames.map(frame => {
    const photo = photos[frame.id as keyof typeof photos];
    return photo ? <Image key={frame.id} src={photo} alt="" width={1200} height={1600} sizes="42vw" loading="eager" /> : <RetailArt key={frame.id} />;
  });
  const backgrounds = heroFrames.map(frame => {
    const wash = washes[frame.id as keyof typeof washes];
    return { backgroundImage: wash ? `url("${wash.src}")` : retailWash };
  });
  return <HeroBackdrop frames={heroFrames} cards={cards} washes={backgrounds} />;
}
