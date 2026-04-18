// Local persistence for AI detections with GPS coordinates.
export type Detection = {
  id: string;
  lat: number;
  lng: number;
  score: number;
  grade: "GOOD" | "FAIR" | "POOR" | "CRITICAL";
  summary: string;
  fileName: string;
  timestamp: number;
  thumbnail?: string; // small data URL preview
};

const KEY = "rr_detections_v1";

export function loadDetections(): Detection[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Detection[]) : [];
  } catch {
    return [];
  }
}

export function saveDetection(d: Detection) {
  if (typeof window === "undefined") return;
  const all = loadDetections();
  all.unshift(d);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, 100)));
  window.dispatchEvent(new CustomEvent("rr:detections-updated"));
}

export function clearDetections() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent("rr:detections-updated"));
}

export function getCurrentLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

export function recommendation(score: number, grade: string) {
  if (grade === "CRITICAL" || score < 35)
    return "URGENT: This road marking needs immediate repainting. Dispatch maintenance crew.";
  if (grade === "POOR" || score < 55)
    return "This road marking needs repainting within the next maintenance cycle.";
  if (grade === "FAIR" || score < 75)
    return "Monitor this location. Schedule preventive maintenance soon.";
  return "Marking is in good condition. No action required.";
}
