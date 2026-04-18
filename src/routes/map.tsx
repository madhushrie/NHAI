import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { lazy, Suspense, useEffect, useState } from "react";
import { MapPin, Trash2, Radar } from "lucide-react";
import type { Zone } from "@/components/HighwayMap";
import { loadDetections, clearDetections, type Detection } from "@/lib/detections";

const HighwayMap = lazy(() => import("@/components/HighwayMap"));

export const Route = createFileRoute("/map")({
  component: MapPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "Highway Map — RetroReflectAI" },
      { name: "description", content: "Real interactive map of monitored highway zones across India." },
    ],
  }),
});

const zones: Zone[] = [
  { id: "DEL", name: "NH-48 Delhi Hub", state: "Delhi", lat: 28.6139, lng: 77.2090, score: 82, issues: ["Minor lane fade near KM 12"] },
  { id: "MUM", name: "NH-48 Mumbai Approach", state: "Maharashtra", lat: 19.0760, lng: 72.8777, score: 67, issues: ["Sign 78% reflectivity", "Studs damaged KM 41"] },
  { id: "BLR", name: "NH-44 Bengaluru South", state: "Karnataka", lat: 12.9716, lng: 77.5946, score: 74, issues: ["Edge marking faded"] },
  { id: "CHE", name: "NH-32 Chennai Bypass", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, score: 58, issues: ["Multiple worn signs", "Wet-weather visibility low"] },
  { id: "KOL", name: "NH-19 Kolkata Belt", state: "West Bengal", lat: 22.5726, lng: 88.3639, score: 41, issues: ["Critical: 3 signs below threshold", "Studs missing"] },
  { id: "HYD", name: "NH-44 Hyderabad", state: "Telangana", lat: 17.3850, lng: 78.4867, score: 88, issues: [] },
  { id: "AHM", name: "NH-48 Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, score: 71, issues: ["Centre-line wear"] },
  { id: "GUW", name: "NH-27 Guwahati", state: "Assam", lat: 26.1445, lng: 91.7362, score: 33, issues: ["Critical degradation", "Heavy rain damage"] },
  { id: "JAI", name: "NH-48 Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873, score: 76, issues: [] },
  { id: "LKO", name: "NH-27 Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462, score: 62, issues: ["Sign reflectivity dropping"] },
  { id: "BHO", name: "NH-46 Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126, score: 69, issues: ["Lane stud wear"] },
  { id: "PUN", name: "NH-48 Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, score: 79, issues: [] },
];

const corridors = [
  { from: "DEL", to: "JAI" },
  { from: "JAI", to: "AHM" },
  { from: "AHM", to: "MUM" },
  { from: "MUM", to: "PUN" },
  { from: "PUN", to: "BLR" },
  { from: "BLR", to: "CHE" },
  { from: "CHE", to: "HYD" },
  { from: "HYD", to: "BHO" },
  { from: "BHO", to: "DEL" },
  { from: "DEL", to: "LKO" },
  { from: "LKO", to: "KOL" },
  { from: "KOL", to: "GUW" },
];

function scoreColor(score: number) {
  if (score >= 75) return "#22ee88";
  if (score >= 55) return "#22d4ff";
  if (score >= 35) return "#ffaa33";
  return "#ff4466";
}

function MapPage() {
  const [selected, setSelected] = useState<Zone>(zones[0]);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [flyToId, setFlyToId] = useState<string | null>(null);

  useEffect(() => {
    const initial = loadDetections();
    setDetections(initial);
    // Auto fly-to newest detection on mount (e.g. arriving from analyzer)
    if (initial.length > 0) {
      setFlyToId(initial[0].id + ":" + Date.now());
    }
    const handler = () => {
      const next = loadDetections();
      setDetections(next);
      if (next.length > 0) {
        // Append timestamp so re-saving the same detection still triggers fly-to
        setFlyToId(next[0].id + ":" + Date.now());
      }
    };
    window.addEventListener("rr:detections-updated", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("rr:detections-updated", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold">
          <span className="text-foreground">National </span>
          <span className="text-cyan text-glow-cyan">Highway Map</span>
        </h1>
        <p className="text-muted-foreground mt-2">
          Live OpenStreetMap view. Click any zone marker to inspect retroreflectivity status.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="relative aspect-[4/5] md:aspect-[5/4] rounded-2xl border border-border bg-surface overflow-hidden glow-card">
          <Suspense fallback={<div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">Loading map…</div>}>
            <HighwayMap
              zones={zones}
              corridors={corridors}
              selected={selected}
              onSelect={setSelected}
              detections={detections}
              flyToDetectionId={flyToId}
            />
          </Suspense>

          <div className="absolute bottom-4 left-4 z-[400] flex flex-col gap-1.5 text-[10px] font-mono bg-background/80 backdrop-blur px-3 py-2 rounded-md border border-border">
            {[
              { c: "#22ee88", l: "GOOD ≥ 75" },
              { c: "#22d4ff", l: "FAIR 55–74" },
              { c: "#ffaa33", l: "POOR 35–54" },
              { c: "#ff4466", l: "CRITICAL < 35" },
            ].map((row) => (
              <div key={row.l} className="flex items-center gap-1.5 text-foreground/80">
                <span className="w-2 h-2 rounded-full" style={{ background: row.c }} />
                {row.l}
              </div>
            ))}
          </div>
        </div>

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
          <div className="text-xs font-mono text-muted-foreground mb-6">
            ID · {selected.id} · {selected.lat.toFixed(2)}°N, {selected.lng.toFixed(2)}°E
          </div>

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

          <div className="mb-6">
            <div className="text-xs font-mono text-muted-foreground mb-2">JUMP TO ZONE</div>
            <div className="flex flex-wrap gap-1.5">
              {zones.map((z) => (
                <button
                  key={z.id}
                  onClick={() => setSelected(z)}
                  className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                    selected.id === z.id
                      ? "border-neon text-neon bg-neon/10"
                      : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
                  }`}
                >
                  {z.id}
                </button>
              ))}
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

          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                <Radar className="w-3 h-3 text-neon" />
                AI DETECTIONS ({detections.length})
              </div>
              {detections.length > 0 && (
                <button
                  onClick={() => clearDetections()}
                  className="text-[10px] font-mono text-muted-foreground hover:text-destructive flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> CLEAR
                </button>
              )}
            </div>
            {detections.length === 0 ? (
              <div className="text-xs text-muted-foreground">
                Run an AI analysis on the home page — detections with GPS will appear here as pulsing markers.
              </div>
            ) : (
              <ul className="space-y-1.5 max-h-64 overflow-y-auto">
                {detections.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setFlyToId(d.id)}
                      className="w-full text-left text-xs font-mono p-2 rounded border border-border hover:border-neon/60 hover:bg-neon/5 transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-foreground/80">
                        {d.lat.toFixed(3)}, {d.lng.toFixed(3)}
                      </span>
                      <span style={{ color: scoreColor(d.score) }}>{d.score} · {d.grade}</span>
                    </button>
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
