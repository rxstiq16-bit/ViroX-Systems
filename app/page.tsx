import type { Metadata } from "next";
import { Navigation } from "@/components/navigation";
import { HeroSection } from "@/components/home/hero-section";
import { ServicesSection } from "@/components/home/services-section";
import { ShowcaseSection } from "@/components/home/showcase-section";
import { ProcessSection } from "@/components/home/process-section";
import { TestimonialsSection } from "@/components/home/testimonials-section";
import { CTASection } from "@/components/home/cta-section";
import { Footer } from "@/components/footer";
import { ErrorBoundary } from "@/components/error-boundary";
import { ServiceStatusSection } from "@/components/home/service-status-section";

export const metadata: Metadata = {
  title: "VisoryX | Premium Design Studio - Design Beyond Vision",
  description:
    "Premium design studio specializing in custom logos, branding, Discord servers, gaming liveries, social media graphics, and business kits. Professional designs starting at $3.75 with fast turnaround.",
  openGraph: {
    title: "VisoryX | Premium Design Studio - Design Beyond Vision",
    description:
      "Premium design studio specializing in custom logos, branding, Discord servers, gaming liveries, social media graphics, and business kits.",
    type: "website",
    images: [
      {
        url: "/images/visoryx-social-share.png",
        width: 1200,
        height: 630,
        alt: "VisoryX - Design Beyond Vision",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VisoryX | Premium Design Studio - Design Beyond Vision",
    description:
      "Premium design studio specializing in custom logos, branding, Discord servers, gaming liveries, social media graphics, and business kits.",
    images: ["/images/visoryx-social-share.png"],
  },
};

export default function HomePage() {
  return (
    <main>
      <Navigation />
      <HeroSection />
      <ErrorBoundary>
        <ServicesSection />
      </ErrorBoundary>
      <ErrorBoundary>
        <ServiceStatusSection />
      </ErrorBoundary>
      <ErrorBoundary>
        <ShowcaseSection />
      </ErrorBoundary>
      <ErrorBoundary>
        <ProcessSection />
      </ErrorBoundary>
      <ErrorBoundary>
        <TestimonialsSection />
      </ErrorBoundary>
      <CTASection />
      <Footer />
    </main>
  );
}
