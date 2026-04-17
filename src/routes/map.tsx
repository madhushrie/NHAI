import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState } from "react";
import { MapPin } from "lucide-react";

export const Route = createFileRoute("/map")({
  component: MapPage,
  head: () => ({
    meta: [
      { title: "Highway Map — RetroReflectAI" },
      { name: "description", content: "Interactive map of monitored highway zones across India." },
    ],
  }),
});

type Zone = {
  id: string;
  name: string;
  state: string;
  x: number;
  y: number;
  score: number;
  issues: string[];
};

const zones: Zone[] = [
  { id: "DEL", name: "NH-48 Delhi Hub", state: "Delhi", x: 38, y: 28, score: 82, issues: ["Minor lane fade near KM 12"] },
  { id: "MUM", name: "NH-48 Mumbai Approach", state: "Maharashtra", x: 24, y: 58, score: 67, issues: ["Sign 78% reflectivity", "Studs damaged KM 41"] },
  { id: "BLR", name: "NH-44 Bengaluru South", state: "Karnataka", x: 36, y: 76, score: 74, issues: ["Edge marking faded"] },
  { id: "CHE", name: "NH-32 Chennai Bypass", state: "Tamil Nadu", x: 46, y: 80, score: 58, issues: ["Multiple worn signs", "Wet-weather visibility low"] },
  { id: "KOL", name: "NH-19 Kolkata Belt", state: "West Bengal", x: 70, y: 44, score: 41, issues: ["Critical: 3 signs below threshold", "Studs missing"] },
  { id: "HYD", name: "NH-44 Hyderabad", state: "Telangana", x: 40, y: 64, score: 88, issues: [] },
  { id: "AHM", name: "NH-48 Ahmedabad", state: "Gujarat", x: 22, y: 44, score: 71, issues: ["Centre-line wear"] },
  { id: "GUW", name: "NH-27 Guwahati", state: "Assam", x: 82, y: 36, score: 33, issues: ["Critical degradation", "Heavy rain damage"] },
];

function scoreColor(score: number) {
  if (score >= 75) return "var(--neon)";
  if (score >= 55) return "var(--cyan-accent)";
  if (score >= 35) return "oklch(0.7 0.2 60)";
  return "var(--destructive)";
}

function MapPage() {
  const [selected, setSelected] = useState<Zone>(zones[0]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold">
          <span className="text-foreground">National </span>
          <span className="text-cyan text-glow-cyan">Highway Map</span>
        </h1>
        <p className="text-muted-foreground mt-2">Click any zone to inspect retroreflectivity status.</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        {/* Map */}
        <div className="relative aspect-[4/5] md:aspect-[5/4] rounded-2xl border border-border bg-surface overflow-hidden glow-card">
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="absolute inset-0 bg-scan-line opacity-40 pointer-events-none" />

          {/* Stylized India outline */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <path
              d="M 30 12 L 50 10 L 65 18 L 78 22 L 88 30 L 90 40 L 80 48 L 75 55 L 70 60 L 60 72 L 50 85 L 42 90 L 35 82 L 28 70 L 22 60 L 18 50 L 14 38 L 18 25 L 30 12 Z"
              fill="oklch(0.16 0.02 260 / 0.6)"
              stroke="oklch(0.82 0.22 155 / 0.4)"
              strokeWidth="0.3"
            />
          </svg>

          {/* Pulsing zone markers */}
          {zones.map((z) => {
            const active = selected.id === z.id;
            const color = scoreColor(z.score);
            return (
              <button
                key={z.id}
                onClick={() => setSelected(z)}
                style={{ left: `${z.x}%`, top: `${z.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group"
              >
                <span
                  className="absolute inset-0 rounded-full animate-ping"
                  style={{ background: color, opacity: 0.4, width: 24, height: 24, left: -12, top: -12 }}
                />
                <span
                  className={`relative block rounded-full border-2 transition-all ${active ? "w-5 h-5" : "w-3.5 h-3.5"}`}
                  style={{
                    background: color,
                    borderColor: active ? "white" : "oklch(0.11 0.02 260)",
                    boxShadow: active ? `0 0 20px ${color}` : `0 0 8px ${color}`,
                  }}
                />
                <span className="absolute left-4 top-0 text-[10px] font-mono text-foreground/80 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                  {z.id}
                </span>
              </button>
            );
          })}

          {/* Legend */}
          <div className="absolute bottom-4 left-4 flex flex-col gap-1.5 text-[10px] font-mono">
            {[
              { c: "var(--neon)", l: "GOOD ≥ 75" },
              { c: "var(--cyan-accent)", l: "FAIR 55–74" },
              { c: "oklch(0.7 0.2 60)", l: "POOR 35–54" },
              { c: "var(--destructive)", l: "CRITICAL < 35" },
            ].map((row) => (
              <div key={row.l} className="flex items-center gap-1.5 text-foreground/70">
                <span className="w-2 h-2 rounded-full" style={{ background: row.c }} />
                {row.l}
              </div>
            ))}
          </div>
        </div>

        {/* Details panel */}
        <motion.aside
          key={selected.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-2xl border border-border bg-surface p-6 h-fit"
        >
          <div className="flex items-center gap-2 text-cyan text-sm font-mono mb-2">
            <MapPin className="w-4 h-4" />
            {selected.state}
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-1">{selected.name}</h2>
          <div className="text-xs font-mono text-muted-foreground mb-6">ID · {selected.id}</div>

          <div className="mb-6">
            <div className="text-xs font-mono text-muted-foreground mb-2">RETROREFLECTIVITY SCORE</div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold font-mono" style={{ color: scoreColor(selected.score) }}>
                {selected.score}
              </span>
              <span className="text-muted-foreground font-mono">/100</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-background overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${selected.score}%` }}
                className="h-full"
                style={{ background: scoreColor(selected.score) }}
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-mono text-muted-foreground mb-2">FIELD ISSUES</div>
            {selected.issues.length === 0 ? (
              <div className="text-sm text-neon">✓ No issues reported</div>
            ) : (
              <ul className="space-y-2">
                {selected.issues.map((issue, i) => (
                  <li key={i} className="text-sm text-foreground/90 flex gap-2">
                    <span className="text-cyan">›</span>
                    {issue}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.aside>
      </div>
    </main>
  );
}
