import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { loadDetections, recommendation, type Detection } from "@/lib/detections";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Download, FileBarChart2, AlertTriangle, CheckCircle2, MapPin } from "lucide-react";

export const Route = createFileRoute("/reports")({
  component: ReportsPage,
  head: () => ({
    meta: [
      { title: "Reports — RetroReflect AI" },
      {
        name: "description",
        content:
          "Auto-generated daily and weekly reports on road marking retroreflectivity, with maintenance priorities and CSV export.",
      },
    ],
  }),
});

type Range = "day" | "week" | "all";

function withinRange(ts: number, range: Range) {
  if (range === "all") return true;
  const now = Date.now();
  const ms = range === "day" ? 24 * 3600 * 1000 : 7 * 24 * 3600 * 1000;
  return now - ts <= ms;
}

function toCSV(rows: Detection[]) {
  const header = [
    "id",
    "timestamp_iso",
    "lat",
    "lng",
    "score",
    "grade",
    "fileName",
    "recommendation",
    "summary",
  ];
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [header.join(",")];
  for (const d of rows) {
    lines.push(
      [
        d.id,
        new Date(d.timestamp).toISOString(),
        d.lat.toFixed(6),
        d.lng.toFixed(6),
        d.score,
        d.grade,
        d.fileName,
        recommendation(d.score, d.grade),
        d.summary,
      ]
        .map(escape)
        .join(",")
    );
  }
  return lines.join("\n");
}

function ReportsPage() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [range, setRange] = useState<Range>("week");

  useEffect(() => {
    const refresh = () => setDetections(loadDetections());
    refresh();
    window.addEventListener("rr:detections-updated", refresh);
    return () => window.removeEventListener("rr:detections-updated", refresh);
  }, []);

  const filtered = useMemo(
    () => detections.filter((d) => withinRange(d.timestamp, range)),
    [detections, range]
  );

  const stats = useMemo(() => {
    const total = filtered.length;
    const good = filtered.filter((d) => d.grade === "GOOD").length;
    const fair = filtered.filter((d) => d.grade === "FAIR").length;
    const poor = filtered.filter((d) => d.grade === "POOR").length;
    const critical = filtered.filter((d) => d.grade === "CRITICAL").length;
    const avg = total ? Math.round(filtered.reduce((s, d) => s + d.score, 0) / total) : 0;
    const goodPct = total ? Math.round((good / total) * 100) : 0;
    const poorPct = total ? Math.round(((poor + critical) / total) * 100) : 0;
    return { total, good, fair, poor, critical, avg, goodPct, poorPct };
  }, [filtered]);

  const maintenance = useMemo(
    () =>
      filtered
        .filter((d) => d.grade === "POOR" || d.grade === "CRITICAL")
        .sort((a, b) => a.score - b.score),
    [filtered]
  );

  const downloadCSV = () => {
    const csv = toCSV(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `retroreflect-report-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const bars = [
    { label: "Good", value: stats.good, color: "#22ee88" },
    { label: "Fair", value: stats.fair, color: "#22d4ff" },
    { label: "Poor", value: stats.poor, color: "#ffaa33" },
    { label: "Critical", value: stats.critical, color: "#ff4466" },
  ];
  const maxBar = Math.max(1, ...bars.map((b) => b.value));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileBarChart2 className="w-7 h-7 text-neon" />
              Automatic Reports
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              NHAI-style summary of road-marking retroreflectivity across all logged detections.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-border overflow-hidden">
              {(["day", "week", "all"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    range === r
                      ? "bg-neon/15 text-neon"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r === "day" ? "Last 24h" : r === "week" ? "Last 7 days" : "All time"}
                </button>
              ))}
            </div>
            <Button onClick={downloadCSV} disabled={!filtered.length} className="gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </Button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Total Inspections</div>
            <div className="text-3xl font-bold mt-1">{stats.total}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Average Score</div>
            <div className="text-3xl font-bold mt-1">{stats.avg}<span className="text-base text-muted-foreground">/100</span></div>
          </Card>
          <Card className="p-4 border-[#22ee88]/30">
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Good Roads
            </div>
            <div className="text-3xl font-bold mt-1 text-[#22ee88]">{stats.goodPct}%</div>
          </Card>
          <Card className="p-4 border-[#ff4466]/30">
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Need Repainting
            </div>
            <div className="text-3xl font-bold mt-1 text-[#ff4466]">{stats.poorPct}%</div>
          </Card>
        </div>

        {/* Distribution bar chart */}
        <Card className="p-6 mb-6">
          <h2 className="font-semibold mb-4">Condition Distribution</h2>
          {stats.total === 0 ? (
            <p className="text-sm text-muted-foreground">
              No detections in this range yet. Analyze a road image on the{" "}
              <Link to="/" className="text-neon underline">Analyzer</Link> page.
            </p>
          ) : (
            <div className="space-y-3">
              {bars.map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{b.label}</span>
                    <span className="font-mono">{b.value}</span>
                  </div>
                  <div className="h-3 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(b.value / maxBar) * 100}%`,
                        background: b.color,
                        boxShadow: `0 0 12px ${b.color}80`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Maintenance priority list */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#ff4466]" />
              Locations Needing Maintenance
            </h2>
            <span className="text-xs text-muted-foreground">{maintenance.length} location(s)</span>
          </div>

          {maintenance.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              ✅ No poor or critical road markings logged in this range.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {maintenance.map((d) => {
                const color = d.grade === "CRITICAL" ? "#ff4466" : "#ffaa33";
                return (
                  <div
                    key={d.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                          style={{ background: `${color}20`, color }}
                        >
                          {d.grade}
                        </span>
                        <span className="truncate">{d.fileName}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {d.lat.toFixed(4)}, {d.lng.toFixed(4)} ·{" "}
                        {new Date(d.timestamp).toLocaleString()}
                      </div>
                      <div className="text-xs mt-1">{recommendation(d.score, d.grade)}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-lg font-bold" style={{ color }}>
                        {d.score}
                      </div>
                      <Link
                        to="/map"
                        className="text-[11px] text-neon hover:underline"
                      >
                        View on map →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
