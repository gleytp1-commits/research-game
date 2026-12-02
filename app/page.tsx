import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { StudentHubOverview } from "@/components/sections/StudentHubOverview";
import { BackToTop } from "@/components/ui/BackToTop";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <StudentHubOverview />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
