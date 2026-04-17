import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
  head: () => ({
    meta: [
      { title: "Live Dashboard — RetroReflectAI" },
      { name: "description", content: "Real-time retroreflectivity monitoring across Indian highway networks." },
    ],
  }),
});

const initialSegments = [
  { id: "NH-44", name: "Delhi → Hyderabad", score: 87, trend: 2, status: "GOOD" },
  { id: "NH-48", name: "Delhi → Mumbai", score: 62, trend: -4, status: "FAIR" },
  { id: "NH-19", name: "Delhi → Kolkata", score: 41, trend: -8, status: "POOR" },
  { id: "NH-66", name: "Panvel → Kanyakumari", score: 78, trend: 1, status: "GOOD" },
  { id: "NH-27", name: "Porbandar → Silchar", score: 28, trend: -12, status: "CRITICAL" },
  { id: "NH-7", name: "Mangalore → Solapur", score: 71, trend: 3, status: "GOOD" },
];

const statusColor: Record<string, string> = {
  GOOD: "text-neon border-neon/40 bg-neon/10",
  FAIR: "text-cyan border-cyan/40 bg-cyan/10",
  POOR: "text-orange-400 border-orange-400/40 bg-orange-400/10",
  CRITICAL: "text-destructive border-destructive/40 bg-destructive/10",
};

function DashboardPage() {
  const [segments, setSegments] = useState(initialSegments);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const i = setInterval(() => {
      setSegments((prev) =>
        prev.map((s) => {
          const drift = Math.round((Math.random() - 0.5) * 4);
          const score = Math.max(10, Math.min(99, s.score + drift));
          const status =
            score >= 75 ? "GOOD" : score >= 55 ? "FAIR" : score >= 35 ? "POOR" : "CRITICAL";
          return { ...s, score, trend: drift, status };
        })
      );
      setTick((t) => t + 1);
    }, 2200);
    return () => clearInterval(i);
  }, []);

  const avg = Math.round(segments.reduce((a, s) => a + s.score, 0) / segments.length);
  const critical = segments.filter((s) => s.status === "CRITICAL" || s.status === "POOR").length;
  const healthy = segments.filter((s) => s.status === "GOOD").length;

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-neon/40 bg-neon/5 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse" />
          <span className="text-xs font-mono text-neon">LIVE · {tick} updates</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold">
          <span className="text-foreground">Network </span>
          <span className="text-neon text-glow-neon">Dashboard</span>
        </h1>
        <p className="text-muted-foreground mt-2">Simulated real-time monitoring of national highway segments.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        <KPI icon={Activity} label="Network Avg Score" value={avg} color="text-neon" />
        <KPI icon={CheckCircle2} label="Healthy Segments" value={healthy} color="text-neon" />
        <KPI icon={AlertTriangle} label="Needs Attention" value={critical} color="text-orange-400" />
      </div>

      {/* Segments table */}
      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-bold text-foreground">Highway Segments</h2>
          <span className="text-xs font-mono text-muted-foreground">auto-refreshing every 2.2s</span>
        </div>
        <div className="divide-y divide-border">
          {segments.map((s) => (
            <motion.div
              key={s.id}
              layout
              className="px-6 py-4 flex items-center gap-4 hover:bg-background/40 transition-colors"
            >
              <div className="font-mono text-sm text-cyan w-16">{s.id}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">{s.name}</div>
                <div className="mt-1.5 h-1.5 rounded-full bg-background overflow-hidden">
                  <motion.div
                    animate={{ width: `${s.score}%` }}
                    transition={{ duration: 0.8 }}
                    className={`h-full ${
                      s.score >= 75 ? "bg-neon" : s.score >= 55 ? "bg-cyan" : s.score >= 35 ? "bg-orange-400" : "bg-destructive"
                    }`}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-mono w-14 justify-end">
                <TrendingUp className={`w-3 h-3 ${s.trend >= 0 ? "text-neon" : "text-destructive rotate-180"}`} />
                <span className={s.trend >= 0 ? "text-neon" : "text-destructive"}>
                  {s.trend > 0 ? "+" : ""}{s.trend}
                </span>
              </div>
              <div className="font-mono font-bold text-lg w-12 text-right text-foreground">{s.score}</div>
              <div className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border w-24 text-center ${statusColor[s.status]}`}>
                {s.status}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  );
}

function KPI({ icon: Icon, label, value, color }: { icon: typeof Activity; label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 glow-card">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <motion.div
        key={value}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-2 text-4xl font-bold font-mono ${color}`}
      >
        {value}
      </motion.div>
    </div>
  );
}
