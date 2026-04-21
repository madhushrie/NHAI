import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

type Mode = "day" | "night";

function getInitial(): Mode {
  if (typeof window === "undefined") return "night";
  const saved = window.localStorage.getItem("rr-theme") as Mode | null;
  if (saved === "day" || saved === "night") return saved;
  return "night";
}

function apply(mode: Mode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "day") {
    root.classList.add("day");
    root.classList.remove("night");
  } else {
    root.classList.add("night");
    root.classList.remove("day");
  }
}

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("night");

  useEffect(() => {
    const initial = getInitial();
    setMode(initial);
    apply(initial);
  }, []);

  const toggle = () => {
    const next: Mode = mode === "day" ? "night" : "day";
    setMode(next);
    apply(next);
    try {
      window.localStorage.setItem("rr-theme", next);
    } catch {
      // ignore
    }
  };

  const isDay = mode === "day";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDay ? "Switch to night mode" : "Switch to day mode"}
      title={isDay ? "Switch to Night Mode" : "Switch to Day Mode"}
      className="relative inline-flex items-center gap-2 h-9 px-3 rounded-full border border-border bg-surface text-surface-foreground hover:bg-muted transition-colors"
    >
      <span
        className={`flex items-center gap-1.5 text-xs font-mono ${isDay ? "text-foreground" : "text-muted-foreground"}`}
      >
        <Sun className="w-3.5 h-3.5" />
        Day
      </span>
      <span className="w-px h-4 bg-border" />
      <span
        className={`flex items-center gap-1.5 text-xs font-mono ${!isDay ? "text-neon" : "text-muted-foreground"}`}
      >
        <Moon className="w-3.5 h-3.5" />
        Night
      </span>
    </button>
  );
}
