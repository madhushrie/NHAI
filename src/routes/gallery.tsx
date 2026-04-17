import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Scan } from "lucide-react";

export const Route = createFileRoute("/gallery")({
  component: GalleryPage,
  head: () => ({
    meta: [
      { title: "Sample Gallery — RetroReflectAI" },
      { name: "description", content: "Sample road imagery showing varying retroreflectivity conditions." },
    ],
  }),
});

const samples = [
  {
    title: "Night highway · Fresh markings",
    cond: "GOOD",
    desc: "Recently painted lane lines reflecting headlights at full intensity.",
    img: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop",
  },
  {
    title: "Foggy morning · Faded studs",
    cond: "FAIR",
    desc: "Cat-eye road studs partially obscured. Visibility within tolerance.",
    img: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800&auto=format&fit=crop",
  },
  {
    title: "Urban arterial · Heavy wear",
    cond: "POOR",
    desc: "Centre-line eroded by traffic. Repainting recommended within 30 days.",
    img: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&auto=format&fit=crop",
  },
  {
    title: "Rural sign · Dust caked",
    cond: "CRITICAL",
    desc: "Reflective coating obscured. Sign reads at <15% required brightness.",
    img: "https://images.unsplash.com/photo-1518176258769-f227c798150e?w=800&auto=format&fit=crop",
  },
  {
    title: "Wet asphalt · Glare conditions",
    cond: "FAIR",
    desc: "Water film reduces marking contrast. Requires high-grade beads.",
    img: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=800&auto=format&fit=crop",
  },
  {
    title: "Highway tunnel · Lit segment",
    cond: "GOOD",
    desc: "Artificial lighting + retroreflective markings perform within spec.",
    img: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop",
  },
];

const condColor: Record<string, string> = {
  GOOD: "text-neon border-neon/40 bg-neon/10",
  FAIR: "text-cyan border-cyan/40 bg-cyan/10",
  POOR: "text-orange-400 border-orange-400/40 bg-orange-400/10",
  CRITICAL: "text-destructive border-destructive/40 bg-destructive/10",
};

function GalleryPage() {
  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold">
            <span className="text-foreground">Sample </span>
            <span className="text-neon text-glow-neon">Gallery</span>
          </h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            Reference imagery across road conditions our AI is trained to assess.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-neon text-neon-foreground font-bold text-sm glow-neon hover:brightness-110 transition-all"
        >
          <Scan className="w-4 h-4" />
          Try the Analyzer
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {samples.map((s, i) => (
          <motion.article
            key={s.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="group rounded-xl border border-border bg-surface overflow-hidden hover:border-neon/50 transition-colors"
          >
            <div className="relative aspect-video overflow-hidden bg-background">
              <img
                src={s.img}
                alt={s.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${condColor[s.cond]}`}>
                {s.cond}
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-bold text-foreground text-sm mb-1">{s.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          </motion.article>
        ))}
      </div>
    </main>
  );
}
