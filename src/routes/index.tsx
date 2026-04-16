import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { HeroSection } from "@/components/HeroSection";
import { ImageAnalyzer } from "@/components/ImageAnalyzer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "RetroReflectAI — Smart Highway Retroreflectivity Analysis" },
      { name: "description", content: "AI-powered retroreflectivity analysis for Indian highways. Upload a road image and get instant safety assessments." },
      { property: "og:title", content: "RetroReflectAI — Smart Highway Safety" },
      { property: "og:description", content: "AI-powered retroreflectivity analysis for Indian highways." },
    ],
  }),
});

function Index() {
  const analyzerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="min-h-screen bg-background">
      <HeroSection
        onScrollToAnalyzer={() =>
          analyzerRef.current?.scrollIntoView({ behavior: "smooth" })
        }
      />
      <div ref={analyzerRef}>
        <ImageAnalyzer />
      </div>
      {/* Footer */}
      <footer className="border-t border-border py-8 text-center">
        <p className="text-sm text-muted-foreground font-mono">
          RetroReflectAI · Built for NHAI Smart Highway Hackathon
        </p>
      </footer>
    </div>
  );
}
