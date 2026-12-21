import { CourseBanner } from "@/components/CourseBanner";
import { Masthead } from "@/components/Masthead";
import { BrandMarquee } from "@/components/BrandMarquee";
import { Flagship } from "@/components/Flagship";
import { FloatBand } from "@/components/FloatBand";
import { FacesRow } from "@/components/FacesRow";
import { Bio } from "@/components/Bio";
import { TimelineSlider } from "@/components/TimelineSlider";
import { FooterBig } from "@/components/FooterBig";

export default function Home() {
  return (
    <>
      <CourseBanner />
      <Masthead />
      <main>
        <BrandMarquee />
        <Flagship />
        <FloatBand />
        <FacesRow />
        <Bio />
        <TimelineSlider />
      </main>
      <FooterBig />
    </>
  );
}
