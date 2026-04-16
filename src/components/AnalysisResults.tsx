import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, XCircle, Sun, Cloud, MapPin } from "lucide-react";

export interface AnalysisElement {
  type: string;
  name: string;
  score: number;
  grade: "GOOD" | "FAIR" | "POOR" | "CRITICAL";
  issue: string;
  recommendation: string;
}

export interface AnalysisData {
  overallScore: number;
  overallGrade: "GOOD" | "FAIR" | "POOR" | "CRITICAL";
  summary: string;
  elements: AnalysisElement[];
  conditions: {
    lighting: string;
    weather: string;
    roadType: string;
  };
  urgentActions: string[];
}

const gradeConfig = {
  GOOD: { color: "text-neon", bg: "bg-neon/10", border: "border-neon/30", icon: CheckCircle2 },
  FAIR: { color: "text-cyan", bg: "bg-cyan/10", border: "border-cyan/30", icon: Info },
  POOR: { color: "text-chart-3", bg: "bg-chart-3/10", border: "border-chart-3/30", icon: AlertTriangle },
  CRITICAL: { color: "text-destructive", bg: "bg-destructive/10", border: "border-destructive/30", icon: XCircle },
};

function ScoreRing({ score, grade }: { score: number; grade: keyof typeof gradeConfig }) {
  const { color } = gradeConfig[grade];
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-36 h-36">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="6" className="text-border" />
        <motion.circle
          cx="60" cy="60" r="54" fill="none" strokeWidth="6"
          strokeLinecap="round"
          className={color}
          stroke="currentColor"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold font-mono ${color}`}>{score}</span>
        <span className="text-xs text-muted-foreground font-mono">/ 100</span>
      </div>
    </div>
  );
}

export function AnalysisResults({ data }: { data: AnalysisData }) {
  const { overallScore, overallGrade, summary, elements, conditions, urgentActions } = data;
  const gradeStyle = gradeConfig[overallGrade];

  return (
    <div className="space-y-6">
      {/* Overall Score Card */}
      <div className={`rounded-2xl border ${gradeStyle.border} ${gradeStyle.bg} p-6 glow-card`}>
        <div className="flex flex-col md:flex-row items-center gap-6">
          <ScoreRing score={overallScore} grade={overallGrade} />
          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
              <gradeStyle.icon className={`w-5 h-5 ${gradeStyle.color}`} />
              <span className={`font-mono font-bold text-lg ${gradeStyle.color}`}>
                {overallGrade}
              </span>
            </div>
            <p className="text-foreground leading-relaxed">{summary}</p>
            
            {/* Conditions */}
            <div className="flex flex-wrap gap-3 mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-xs text-muted-foreground border border-border">
                <Sun className="w-3 h-3" /> {conditions.lighting}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-xs text-muted-foreground border border-border">
                <Cloud className="w-3 h-3" /> {conditions.weather}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-xs text-muted-foreground border border-border">
                <MapPin className="w-3 h-3" /> {conditions.roadType}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Urgent Actions */}
      {urgentActions.length > 0 && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <h3 className="font-mono font-bold text-destructive flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4" />
            Urgent Maintenance Required
          </h3>
          <ul className="space-y-2">
            {urgentActions.map((action, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <span className="text-destructive mt-0.5">▸</span>
                {action}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Element Cards */}
      <div>
        <h3 className="font-mono font-bold text-lg text-foreground mb-4">Element Analysis</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {elements.map((el, i) => {
            const style = gradeConfig[el.grade];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
                className={`rounded-xl border ${style.border} bg-card p-4`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-xs font-mono text-muted-foreground uppercase">
                      {el.type.replace("_", " ")}
                    </span>
                    <h4 className="font-semibold text-foreground">{el.name}</h4>
                  </div>
                  <div className="text-right">
                    <span className={`text-2xl font-bold font-mono ${style.color}`}>{el.score}</span>
                    <div className={`text-xs font-mono ${style.color}`}>{el.grade}</div>
                  </div>
                </div>
                {/* Score bar */}
                <div className="h-1.5 rounded-full bg-border mb-3 overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${el.grade === "GOOD" ? "bg-neon" : el.grade === "FAIR" ? "bg-cyan" : el.grade === "POOR" ? "bg-chart-3" : "bg-destructive"}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${el.score}%` }}
                    transition={{ duration: 0.8, delay: 0.1 * i }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  <span className="text-foreground font-medium">Issue:</span> {el.issue}
                </p>
                <p className="text-sm text-muted-foreground">
                  <span className="text-neon font-medium">Action:</span> {el.recommendation}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
