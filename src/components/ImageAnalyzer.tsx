import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Loader2, ImageIcon, X, MapPin, Crosshair, Sparkles, CloudFog } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AnalysisResults, type AnalysisData } from "./AnalysisResults";
import { getCurrentLocation, saveDetection, recommendation } from "@/lib/detections";
import { enhanceImage } from "@/lib/imageEnhance";

export function ImageAnalyzer() {
  const [image, setImage] = useState<string | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [enhanced, setEnhanced] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const captureLocation = async () => {
    setLocating(true);
    const loc = await getCurrentLocation();
    setLocating(false);
    if (loc) setCoords(loc);
    else setError("Could not get GPS location. Allow location access or set manually.");
  };

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setError(null);
    setResults(null);
    setEnhanced(false);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const url = e.target?.result as string;
      setImage(url);
      setOriginalImage(url);
    };
    reader.readAsDataURL(file);
  }, []);

  const toggleEnhance = async () => {
    if (!originalImage) return;
    if (enhanced) {
      setImage(originalImage);
      setEnhanced(false);
      return;
    }
    setEnhancing(true);
    try {
      const out = await enhanceImage(originalImage);
      setImage(out);
      setEnhanced(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enhancement failed");
    } finally {
      setEnhancing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const analyze = async () => {
    if (!image) return;
    setAnalyzing(true);
    setError(null);
    setResults(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const resp = await fetch(`${supabaseUrl}/functions/v1/analyze-road`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ imageBase64: image }),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || `Analysis failed (${resp.status})`);
      }

      const data = await resp.json();
      setResults(data);

      // Persist detection with GPS so it appears on the map
      let loc = coords;
      if (!loc) loc = await getCurrentLocation();
      // Fallback: random point in India if no GPS available (demo)
      if (!loc) {
        loc = { lat: 22 + Math.random() * 6, lng: 76 + Math.random() * 8 };
      }
      const id = `det_${Date.now()}`;
      saveDetection({
        id,
        lat: loc.lat,
        lng: loc.lng,
        score: data.overallScore,
        grade: data.overallGrade,
        summary: data.summary,
        fileName,
        timestamp: Date.now(),
        thumbnail: image.length < 200_000 ? image : undefined,
      });
      setCoords(loc);
      setSavedId(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null);
    setOriginalImage(null);
    setEnhanced(false);
    setFileName("");
    setResults(null);
    setError(null);
    setCoords(null);
    setSavedId(null);
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-16">
      <div className="text-center mb-10">
        <h2 className="text-3xl md:text-4xl font-bold mb-3">
          <span className="text-foreground">Upload & </span>
          <span className="text-neon text-glow-neon">Analyze</span>
        </h2>
        <p className="text-muted-foreground">
          Drop a road image below — our AI will assess retroreflectivity in seconds.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!image ? (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className="relative border-2 border-dashed border-neon/30 rounded-2xl p-16 text-center cursor-pointer hover:border-neon/60 hover:bg-neon/5 transition-all group"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-neon/10 flex items-center justify-center group-hover:glow-neon transition-shadow">
                <Upload className="w-7 h-7 text-neon" />
              </div>
              <div>
                <p className="text-lg font-medium text-foreground">
                  Drop your road image here
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  or click to browse · JPG, PNG, WebP
                </p>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="relative rounded-2xl overflow-hidden border border-border glow-card">
              {/* Image preview */}
              <div className="relative aspect-video bg-surface">
                <img
                  src={image}
                  alt="Road image to analyze"
                  className="w-full h-full object-contain"
                />
                {analyzing && (
                  <div className="absolute inset-0 bg-background/70 flex items-center justify-center backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-4">
                      <div className="relative">
                        <Loader2 className="w-12 h-12 text-neon animate-spin" />
                        <div className="absolute inset-0 w-12 h-12 rounded-full glow-neon" />
                      </div>
                      <div className="text-center">
                        <p className="text-neon font-mono font-bold">ANALYZING</p>
                        <p className="text-sm text-muted-foreground">Scanning retroreflective elements...</p>
                      </div>
                    </div>
                  </div>
                )}
                {!analyzing && (
                  <button
                    onClick={reset}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center hover:bg-destructive/80 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Actions bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-surface border-t border-border">
                <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  <span className="font-mono truncate max-w-[200px]">{fileName}</span>
                  {enhanced && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan/10 text-cyan border border-cyan/30">
                      ENHANCED
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleEnhance}
                    disabled={enhancing || analyzing}
                    className="gap-2"
                    title="Histogram equalization + dehaze for night/fog/low-light images"
                  >
                    {enhancing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : enhanced ? (
                      <Sparkles className="w-3.5 h-3.5 text-cyan" />
                    ) : (
                      <CloudFog className="w-3.5 h-3.5" />
                    )}
                    {enhanced ? "Show Original" : "Enhance Night/Fog"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={captureLocation}
                    disabled={locating || analyzing}
                    className="gap-2"
                  >
                    {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
                    {coords ? `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : "Capture GPS"}
                  </Button>
                  <Button
                    variant="neon"
                    onClick={analyze}
                    disabled={analyzing}
                    className="gap-2"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : results ? (
                      "Re-analyze"
                    ) : (
                      "Analyze + Log Location"
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {savedId && results && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 rounded-lg bg-cyan/5 border border-cyan/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-cyan mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <div className="text-foreground font-medium">
                      Detection logged at {coords?.lat.toFixed(4)}°, {coords?.lng.toFixed(4)}°
                    </div>
                    <div className="text-muted-foreground mt-0.5">
                      {recommendation(results.overallScore, results.overallGrade)}
                    </div>
                  </div>
                </div>
                <Link
                  to="/map"
                  className="text-xs font-mono text-cyan hover:text-neon underline shrink-0"
                >
                  VIEW ON MAP →
                </Link>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm"
              >
                {error}
              </motion.div>
            )}

            {results && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-8"
              >
                <AnalysisResults data={results} />
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
