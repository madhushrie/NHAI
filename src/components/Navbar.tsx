import { Link } from "@tanstack/react-router";
import { Activity, Map, Info, Scan, Menu, X, FileBarChart2, Radio } from "lucide-react";
import { useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

const links = [
  { to: "/", label: "Analyzer", icon: Scan },
  { to: "/live", label: "Live Scan", icon: Radio },
  { to: "/dashboard", label: "Dashboard", icon: Activity },
  { to: "/map", label: "Highway Map", icon: Map },
  { to: "/reports", label: "Reports", icon: FileBarChart2 },
  { to: "/about", label: "About", icon: Info },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-background/70 border-b border-border">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
          <span className="w-2 h-2 rounded-full bg-neon animate-pulse glow-neon" />
          <span className="text-foreground">Retro</span>
          <span className="text-neon">Reflect</span>
          <span className="text-cyan">AI</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              activeProps={{ className: "text-neon bg-neon/10" }}
              inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setOpen((o) => !o)}
            className="md:hidden p-2 text-foreground"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-border bg-background/95 px-6 py-3 flex flex-col gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              activeOptions={{ exact: true }}
              activeProps={{ className: "text-neon bg-neon/10" }}
              inactiveProps={{ className: "text-muted-foreground" }}
              className="flex items-center gap-2 px-3 py-2 rounded-md text-sm"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
