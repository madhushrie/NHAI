import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  CameraOff,
  Radio,
  MapPin,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ScanLine,
  Upload,
  Sun,
  Moon,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveDetection, getCurrentLocation, recommendation, type Detection } from "@/lib/detections";
import { enhanceImage } from "@/lib/imageEnhance";

export const Route = createFileRoute("/live")({
  component: LivePage,
  head: () => ({
    meta: [
      { title: "Live Vehicle Scan — RetroReflectAI" },
      {
        name: "description",
        content:
          "Vehicle-mounted real-time road retroreflectivity scanning with GPS tagging, video upload simulation, and Day/Night dual-mode.",
      },
    ],
  }),
});

type ScanEvent = {
  id: string;
  ts: number;
  score: number;
  grade: Detection["grade"];
  lat?: number;
  lng?: number;
  summary: string;
};

type SourceMode = "camera" | "video";
type DayNightMode = "day" | "night";

function LivePage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const watchRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);
  const videoUrlRef = useRef<string | null>(null);

  const [sourceMode, setSourceMode] = useState<SourceMode>("camera");
  const [dayNight, setDayNight] = useState<DayNightMode>("day");
  const [active, setActive] = useState(false);
  const [intervalSec, setIntervalSec] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<ScanEvent[]>([]);
  const [scanning, setScanning] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number; speed?: number | null } | null>(null);
  const [scanCount, setScanCount] = useState(0);
  const [videoName, setVideoName] = useState<string | null>(null);

  const stopAll = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (watchRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    setActive(false);
  }, []);

  const startCamera = async () => {
    setError(null);
    stopAll();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.src = "";
        videoRef.current.muted = true;
        videoRef.current.loop = false;
        await videoRef.current.play();
      }
      if (navigator.geolocation) {
        watchRef.current = navigator.geolocation.watchPosition(
          (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, speed: pos.coords.speed }),
          () => {},
          { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
        );
      }
      setActive(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not access camera. Allow camera permissions.");
    }
  };

  const handleVideoUpload = async (file: File) => {
    setError(null);
    stopAll();
    try {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      const url = URL.createObjectURL(file);
      videoUrlRef.current = url;
      setVideoName(file.name);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.src = url;
        videoRef.current.muted = true;
        videoRef.current.loop = true;
        videoRef.current.playsInline = true;
        await videoRef.current.play();
      }
      setActive(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load video.");
    }
  };

  useEffect(() => {
    return () => {
      stopAll();
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    };
  }, [stopAll]);

  const captureAndAnalyze = useCallback(async () => {
    if (inFlightRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    inFlightRef.current = true;
    setScanning(true);

    try {
      const w = 640;
      const h = Math.round((video.videoHeight / video.videoWidth) * w) || 360;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      let dataUrl = canvas.toDataURL("image/jpeg", 0.8);

      // Night mode: enhance frame before analysis (histogram eq + dehaze + contrast)
      if (dayNight === "night") {
        try {
          dataUrl = await enhanceImage(dataUrl, {
            equalize: true,
            contrast: 1.4,
            brightness: 20,
            dehaze: 0.4,
          });
        } catch {
          // fall back to raw frame on failure
        }
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const resp = await fetch(`${supabaseUrl}/functions/v1/analyze-road`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${supabaseKey}` },
        body: JSON.stringify({ imageBase64: dataUrl }),
      });
      if (!resp.ok) throw new Error(`Analysis failed (${resp.status})`);
      const data = await resp.json();

      let loc = coords;
      if (!loc) loc = (await getCurrentLocation()) as typeof coords;
      if (!loc) loc = { lat: 22 + Math.random() * 6, lng: 76 + Math.random() * 8 };

      const id = `live_${Date.now()}`;
      saveDetection({
        id,
        lat: loc.lat,
        lng: loc.lng,
        score: data.overallScore,
        grade: data.overallGrade,
        summary: data.summary,
        fileName: `${sourceMode}-${dayNight}-${new Date().toISOString().slice(11, 19)}.jpg`,
        timestamp: Date.now(),
        thumbnail: dataUrl.length < 200_000 ? dataUrl : undefined,
      });

      setEvents((prev) =>
        [
          {
            id,
            ts: Date.now(),
            score: data.overallScore,
            grade: data.overallGrade,
            lat: loc!.lat,
            lng: loc!.lng,
            summary: data.summary,
          },
          ...prev,
        ].slice(0, 20)
      );
      setScanCount((c) => c + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      inFlightRef.current = false;
      setScanning(false);
    }
  }, [coords, dayNight, sourceMode]);

  // Auto-scan loop
  useEffect(() => {
    if (!active) return;
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    intervalRef.current = window.setInterval(() => {
      captureAndAnalyze();
    }, intervalSec * 1000) as unknown as number;
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [active, intervalSec, captureAndAnalyze]);

  const speedKmh = coords?.speed != null && coords.speed >= 0 ? (coords.speed * 3.6).toFixed(0) : null;

  const gradeColor = (g: Detection["grade"]) => {
    if (g === "GOOD") return "text-neon border-neon/40 bg-neon/10";
    if (g === "FAIR") return "text-cyan border-cyan/40 bg-cyan/10";
    if (g === "POOR") return "text-yellow-400 border-yellow-400/40 bg-yellow-400/10";
    return "text-destructive border-destructive/40 bg-destructive/10";
  };

  return (
    <div className="min-h-screen bg-background">
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-neon mb-2">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              VEHICLE-MOUNTED MODE
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">
              <span className="text-foreground">Live </span>
              <span className="text-neon text-glow-neon">Road Scan</span>
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Use a phone camera or upload a road video — the system processes frames continuously, detecting
              retroreflectivity in real time. Switch Day/Night to adapt for sunlight or low-light/fog.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!active ? (
              sourceMode === "camera" ? (
                <Button variant="neon" onClick={startCamera} className="gap-2">
                  <Camera className="w-4 h-4" />
                  Start Live Scan
                </Button>
              ) : (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleVideoUpload(f);
                    }}
                  />
                  <span className="inline-flex items-center gap-2 h-9 px-4 rounded-md bg-neon text-neon-foreground font-bold glow-neon hover:brightness-110 transition-all text-sm">
                    <Upload className="w-4 h-4" />
                    Upload Road Video
                  </span>
                </label>
              )
            ) : (
              <Button variant="outline" onClick={stopAll} className="gap-2">
                <CameraOff className="w-4 h-4" />
                Stop
              </Button>
            )}
          </div>
        </div>

        {/* Source + Day/Night toggles */}
        <div className="grid sm:grid-cols-2 gap-3 mb-6">
          <div className="rounded-lg bg-surface border border-border p-2 flex items-center gap-1">
            <span className="text-xs font-mono text-muted-foreground px-2">SOURCE</span>
            <button
              onClick={() => {
                stopAll();
                setSourceMode("camera");
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono transition-all ${
                sourceMode === "camera"
                  ? "bg-neon/15 text-neon border border-neon/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> WEBCAM
            </button>
            <button
              onClick={() => {
                stopAll();
                setSourceMode("video");
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono transition-all ${
                sourceMode === "video"
                  ? "bg-neon/15 text-neon border border-neon/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Film className="w-3.5 h-3.5" /> VIDEO FILE
            </button>
          </div>
          <div className="rounded-lg bg-surface border border-border p-2 flex items-center gap-1">
            <span className="text-xs font-mono text-muted-foreground px-2">MODE</span>
            <button
              onClick={() => setDayNight("day")}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono transition-all ${
                dayNight === "day"
                  ? "bg-yellow-400/15 text-yellow-400 border border-yellow-400/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> DAY · SUNLIGHT + AI
            </button>
            <button
              onClick={() => setDayNight("night")}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono transition-all ${
                dayNight === "night"
                  ? "bg-cyan/15 text-cyan border border-cyan/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> NIGHT · LED + ENHANCE
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Camera / video feed */}
          <div className="lg:col-span-2">
            <div className="relative rounded-2xl overflow-hidden border border-border glow-card bg-black aspect-video">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />

              {!active && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-3 bg-surface/80">
                  <div className="w-16 h-16 rounded-full bg-neon/10 flex items-center justify-center">
                    {sourceMode === "camera" ? (
                      <Camera className="w-7 h-7 text-neon" />
                    ) : (
                      <Film className="w-7 h-7 text-neon" />
                    )}
                  </div>
                  <div>
                    <p className="text-lg font-medium text-foreground">
                      {sourceMode === "camera" ? "Camera idle" : "No video loaded"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {sourceMode === "camera"
                        ? 'Tap "Start Live Scan" to begin'
                        : 'Tap "Upload Road Video" to simulate a vehicle dashcam'}
                    </p>
                  </div>
                </div>
              )}

              {active && (
                <>
                  {/* Scanning HUD overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-4 left-4 w-10 h-10 border-l-2 border-t-2 border-neon" />
                    <div className="absolute top-4 right-4 w-10 h-10 border-r-2 border-t-2 border-neon" />
                    <div className="absolute bottom-4 left-4 w-10 h-10 border-l-2 border-b-2 border-neon" />
                    <div className="absolute bottom-4 right-4 w-10 h-10 border-r-2 border-b-2 border-neon" />

                    <motion.div
                      className="absolute left-4 right-4 h-0.5 bg-neon shadow-[0_0_12px_var(--neon)]"
                      initial={{ top: "10%" }}
                      animate={{ top: ["10%", "90%", "10%"] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    />

                    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-background/70 backdrop-blur px-3 py-1.5 rounded-full border border-neon/40">
                      <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                      <span className="text-xs font-mono text-neon tracking-widest">
                        {scanning ? "ANALYZING..." : "LIVE · SCANNING"}
                      </span>
                      <span className="text-[10px] font-mono opacity-70 ml-1">
                        {dayNight === "night" ? "· NIGHT" : "· DAY"}
                      </span>
                    </div>

                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-background/70 backdrop-blur px-4 py-2 rounded-lg border border-border font-mono text-xs">
                      <div className="flex items-center gap-1.5 text-cyan">
                        <Gauge className="w-3.5 h-3.5" />
                        {speedKmh ? `${speedKmh} km/h` : "— km/h"}
                      </div>
                      <div className="flex items-center gap-1.5 text-neon">
                        <ScanLine className="w-3.5 h-3.5" />
                        {scanCount} scans
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" />
                        {coords ? `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : "GPS…"}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Controls */}
            <div className="mt-4 p-4 rounded-lg bg-surface border border-border flex flex-col sm:flex-row sm:items-center gap-4">
              <label className="text-sm font-mono text-muted-foreground">
                Scan interval: <span className="text-foreground">{intervalSec}s</span>
              </label>
              <input
                type="range"
                min={3}
                max={15}
                step={1}
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
                className="flex-1 accent-[color:var(--neon)]"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={captureAndAnalyze}
                disabled={!active || scanning}
                className="gap-2"
              >
                {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanLine className="w-3.5 h-3.5" />}
                Scan now
              </Button>
            </div>

            {sourceMode === "video" && videoName && (
              <p className="mt-2 text-xs font-mono text-muted-foreground truncate">
                Source: <span className="text-foreground">{videoName}</span> · loops continuously
              </p>
            )}

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Detections log */}
          <div>
            <div className="rounded-2xl border border-border bg-surface p-4 h-full">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-mono text-sm text-neon tracking-widest">LIVE LOG</h2>
                <Link to="/map" className="text-xs font-mono text-cyan hover:text-neon underline">
                  MAP →
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground font-mono">
                  {active ? "Waiting for first scan..." : "No detections yet."}
                </p>
              ) : (
                <ul className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {events.map((ev) => (
                      <motion.li
                        key={ev.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-3 rounded-lg border text-sm ${gradeColor(ev.grade)}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono font-bold">{ev.grade}</span>
                          <span className="font-mono text-xs opacity-70">
                            {new Date(ev.ts).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-xs opacity-80">Score {ev.score}/100</span>
                          {ev.lat != null && ev.lng != null && (
                            <span className="font-mono text-[10px] opacity-70">
                              {ev.lat.toFixed(3)}, {ev.lng.toFixed(3)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs opacity-90 mt-1 flex items-start gap-1.5">
                          {ev.grade === "GOOD" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          )}
                          <span>{recommendation(ev.score, ev.grade)}</span>
                        </p>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
