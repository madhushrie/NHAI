import { motion } from "framer-motion";
import { Scan } from "lucide-react";

export function HeroSection({ onScrollToAnalyzer }: { onScrollToAnalyzer: () => void }) {
  return (
    <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="absolute inset-0 bg-scan-line opacity-20 pointer-events-none" />
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-neon bg-neon/5 mb-8">
            <span className="w-2 h-2 rounded-full bg-neon animate-pulse" />
            <span className="text-sm font-mono text-neon">NHAI Smart Highway Safety</span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
            <span className="text-foreground">Retro</span>
            <span className="text-neon text-glow-neon">Reflect</span>
            <span className="text-cyan text-glow-cyan">AI</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            AI-powered retroreflectivity analysis for Indian highways. 
            Upload a road image and get instant safety assessments — no handheld devices, 
            no traffic stops, no risk.
          </p>

          {/* Feature headings — text only, minimal government-grade layout */}
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-3 mb-10 text-sm font-mono uppercase tracking-widest text-muted-foreground">
            <span>Image Analysis</span>
            <span className="hidden md:inline opacity-40">·</span>
            <span>Instant Results</span>
            <span className="hidden md:inline opacity-40">·</span>
            <span>Safety Grading</span>
          </div>

          <motion.button
            onClick={onScrollToAnalyzer}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-neon text-neon-foreground font-bold text-lg glow-neon hover:brightness-110 transition-all cursor-pointer"
          >
            <Scan className="w-5 h-5" />
            Analyze Road Image
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
