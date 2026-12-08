import fs from "fs";
import path from "path";
import { BentoFeatures } from "@/components/landing/BentoFeatures";
import { HeroSection } from "@/components/landing/HeroSection";
import { LandingFooterCta } from "@/components/landing/LandingFooterCta";

function resolvePublicImage(baseName: string): string | null {
  const folders = ["image", "images"];
  const extensions = [".jpg", ".jpeg", ".png", ".webp"];

  for (const folder of folders) {
    for (const ext of extensions) {
      const fullPath = path.join(process.cwd(), "public", folder, `${baseName}${ext}`);
      if (fs.existsSync(fullPath)) {
        return `/${folder}/${baseName}${ext}`;
      }
    }
  }
  return null;
}

export default function HomePage() {
  const heroImageSrc = resolvePublicImage("hero-ai-nexus");

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#030305] text-white selection:bg-[#6366F1]/35 selection:text-indigo-200">
      <HeroSection heroImageSrc={heroImageSrc} />
      <BentoFeatures />
      <LandingFooterCta />
    </div>
  );
}
