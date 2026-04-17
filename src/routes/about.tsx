import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Camera, Cpu, ShieldCheck, Zap, AlertTriangle, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About — RetroReflectAI" },
      { name: "description", content: "How AI-driven retroreflectivity analysis solves the NHAI highway safety challenge." },
    ],
  }),
});

function AboutPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan/40 bg-cyan/5 mb-4">
          <span className="text-xs font-mono text-cyan">NHAI · SMART HIGHWAY HACKATHON</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-bold mb-4">
          <span className="text-foreground">The </span>
          <span className="text-neon text-glow-neon">Problem</span>
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed mb-12">
          Lane markings, road studs, and signs lose reflectivity over time. Today, NHAI checks them with handheld
          devices — slow, dangerous, and impractical at national scale. Faded reflectivity directly causes
          accidents at night, in fog, and on wet roads.
        </p>

        <h2 className="text-2xl font-bold text-foreground mb-4">Our Approach</h2>
        <div className="grid md:grid-cols-2 gap-4 mb-12">
          {[
            { icon: Camera, title: "Image capture", body: "Vehicle or drone-mounted cameras feed road imagery in real time." },
            { icon: Cpu, title: "AI inference", body: "Vision model scores retroreflectivity per element — markings, signs, studs." },
            { icon: Zap, title: "Instant grading", body: "Each segment ranked GOOD → CRITICAL with actionable recommendations." },
            { icon: ShieldCheck, title: "Zero risk", body: "No personnel on highways. Continuous coverage at network scale." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="p-5 rounded-xl border border-border bg-surface">
              <Icon className="w-5 h-5 text-neon mb-3" />
              <h3 className="font-bold text-foreground mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-4">Conditions Handled</h2>
        <div className="flex flex-wrap gap-2 mb-12">
          {["Night driving", "Dense fog", "Heavy rain", "Wet roads", "Daylight glare", "Low-light tunnels", "Unlit rural stretches"].map((c) => (
            <span key={c} className="px-3 py-1.5 rounded-md bg-surface border border-border text-sm text-foreground">
              {c}
            </span>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-4">Impact</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-12">
          {[
            { v: "10×", l: "Faster inspection vs handheld" },
            { v: "0", l: "Personnel exposed to traffic" },
            { v: "24/7", l: "Continuous coverage capable" },
          ].map((m) => (
            <div key={m.l} className="p-5 rounded-xl border border-neon/30 bg-neon/5 text-center">
              <div className="text-3xl font-bold font-mono text-neon text-glow-neon">{m.v}</div>
              <div className="text-xs text-muted-foreground mt-1">{m.l}</div>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mb-12">
          <div className="p-5 rounded-xl border border-destructive/30 bg-destructive/5">
            <AlertTriangle className="w-5 h-5 text-destructive mb-2" />
            <h3 className="font-bold text-foreground mb-1">Before</h3>
            <p className="text-sm text-muted-foreground">Workers stop traffic, walk highways with handheld retroreflectometers.</p>
          </div>
          <div className="p-5 rounded-xl border border-neon/30 bg-neon/5">
            <CheckCircle2 className="w-5 h-5 text-neon mb-2" />
            <h3 className="font-bold text-foreground mb-1">After</h3>
            <p className="text-sm text-muted-foreground">A single drive-through scans kilometres. AI flags every degraded element.</p>
          </div>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neon text-neon-foreground font-bold glow-neon hover:brightness-110 transition-all"
          >
            Try the Analyzer
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
