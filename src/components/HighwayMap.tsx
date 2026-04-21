import { useEffect, useRef, useState } from "react";
import Map, { Source, Layer, Marker, Popup, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Detection } from "@/lib/detections";

export type Zone = {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  score: number;
  issues: string[];
};

function scoreColor(score: number) {
  if (score >= 75) return "#22ee88";
  if (score >= 55) return "#22d4ff";
  if (score >= 35) return "#ffaa33";
  return "#ff4466";
}

// Build a style dynamically based on day/night mode.
// Uses key-less tile sources:
// - ESRI World Imagery (satellite) for realistic terrain feel
// - CARTO voyager / dark for label-friendly base
// - AWS Terrarium DEM for real 3D terrain
function buildMapStyle(mode: "day" | "night"): maplibregl.StyleSpecification {
  const skyColor = mode === "day" ? "#9fc7ff" : "#05080f";
  const horizonColor = mode === "day" ? "#dbe8fb" : "#0f1a30";
  const fogColor = mode === "day" ? "#dde6f2" : "#05080f";

  return {
    version: 8,
    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
    sources: {
      satellite: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© Esri, Maxar, Earthstar Geographics",
      },
      labels: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© Esri",
      },
      transportation: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© Esri",
      },
      terrain: {
        type: "raster-dem",
        tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 15,
        encoding: "terrarium",
      },
    },
    layers: [
      {
        id: "satellite",
        type: "raster",
        source: "satellite",
        paint: {
          "raster-opacity": 1,
          "raster-saturation": mode === "day" ? 0.05 : -0.15,
          "raster-brightness-min": mode === "day" ? 0 : 0,
          "raster-brightness-max": mode === "day" ? 1 : 0.75,
          "raster-contrast": mode === "day" ? 0.05 : 0.15,
        },
      },
      {
        id: "hillshade",
        type: "hillshade",
        source: "terrain",
        paint: {
          "hillshade-shadow-color": mode === "day" ? "#3a4055" : "#000010",
          "hillshade-highlight-color": mode === "day" ? "#ffffff" : "#2a3a5a",
          "hillshade-exaggeration": 0.35,
        },
      },
      {
        id: "transportation",
        type: "raster",
        source: "transportation",
        paint: { "raster-opacity": 0.85 },
      },
      {
        id: "labels",
        type: "raster",
        source: "labels",
        paint: { "raster-opacity": mode === "day" ? 0.9 : 0.75 },
      },
    ],
    terrain: { source: "terrain", exaggeration: 1.4 },
    sky: {
      "sky-color": skyColor,
      "sky-horizon-blend": 0.6,
      "horizon-color": horizonColor,
      "horizon-fog-blend": 0.5,
      "fog-color": fogColor,
      "fog-ground-blend": 0.2,
    } as unknown as maplibregl.StyleSpecification["sky"],
  };
}

export default function HighwayMap({
  zones,
  corridors,
  selected,
  onSelect,
  detections = [],
  flyToDetectionId,
}: {
  zones: Zone[];
  corridors: Array<{ from: string; to: string }>;
  selected: Zone;
  onSelect: (z: Zone) => void;
  detections?: Detection[];
  flyToDetectionId?: string | null;
}) {
  const mapRef = useRef<MapRef>(null);
  const [popupZone, setPopupZone] = useState<Zone | null>(null);
  const [popupDet, setPopupDet] = useState<Detection | null>(null);
  const [highways, setHighways] = useState<GeoJSON.FeatureCollection | null>(null);
  const [mode, setMode] = useState<"day" | "night">("night");

  // Track day/night theme by observing <html> class
  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () => {
      setMode(document.documentElement.classList.contains("day") ? "day" : "night");
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const mapStyle = buildMapStyle(mode);

  // Fly to selected zone
  useEffect(() => {
    mapRef.current?.flyTo({
      center: [selected.lng, selected.lat],
      zoom: 6.5,
      pitch: 60,
      bearing: -20,
      duration: 1800,
    });
  }, [selected]);

  // Fly to specific detection when requested
  useEffect(() => {
    if (!flyToDetectionId) return;
    const realId = flyToDetectionId.split(":")[0];
    const d = detections.find((x) => x.id === realId);
    if (!d) return;
    mapRef.current?.flyTo({
      center: [d.lng, d.lat],
      zoom: 18.5,
      pitch: 75,
      bearing: -20,
      duration: 900,
      essential: true,
    });
    setPopupDet(d);
  }, [flyToDetectionId, detections]);

  // Fetch real National Highway geometry from Overpass API (key-less)
  useEffect(() => {
    let cancelled = false;
    const query = `[out:json][timeout:60];
area["ISO3166-1"="IN"][admin_level=2]->.in;
way["highway"~"^(trunk|motorway)$"]["ref"~"^NH"](area.in);
out geom;`;
    fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query,
      headers: { "Content-Type": "text/plain" },
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data?.elements) return;
        const features: GeoJSON.Feature[] = data.elements
          .filter((el: any) => el.type === "way" && Array.isArray(el.geometry))
          .map((el: any) => ({
            type: "Feature" as const,
            properties: { ref: el.tags?.ref ?? "NH", name: el.tags?.name ?? "" },
            geometry: {
              type: "LineString" as const,
              coordinates: el.geometry.map((p: any) => [p.lon, p.lat]),
            },
          }));
        setHighways({ type: "FeatureCollection", features });
      })
      .catch(() => {
        // Silently ignore — corridors fallback still renders
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fallback corridor lines (so map is never empty if Overpass is slow)
  const corridorGeo: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: corridors
      .map((c) => {
        const a = zones.find((z) => z.id === c.from);
        const b = zones.find((z) => z.id === c.to);
        if (!a || !b) return null;
        return {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: [
              [a.lng, a.lat],
              [b.lng, b.lat],
            ],
          },
        };
      })
      .filter(Boolean) as GeoJSON.Feature[],
  };

  const isDay = mode === "day";
  const haloColor = isDay ? "#ffffff" : "#0a0f1a";
  const labelColor = isDay ? "#0d3a1f" : "#22ee88";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Map
        ref={mapRef}
        mapLib={maplibregl as never}
        initialViewState={{ longitude: 80, latitude: 22.5, zoom: 4.2, pitch: 55, bearing: -15 }}
        mapStyle={mapStyle}
        maxPitch={80}
        attributionControl={false}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" visualizePitch />

        {/* Fallback dashed corridors */}
        <Source id="corridors" type="geojson" data={corridorGeo}>
          <Layer
            id="corridors-line"
            type="line"
            paint={{
              "line-color": isDay ? "#1a7a3d" : "#22ee88",
              "line-width": 1.2,
              "line-opacity": 0.35,
              "line-dasharray": [2, 3],
            }}
          />
        </Source>

        {/* Real National Highways — navigation-style casing + fill + center dash */}
        {highways && (
          <Source id="nh" type="geojson" data={highways}>
            {/* Outer glow */}
            <Layer
              id="nh-glow"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": isDay ? "#2563eb" : "#22d4ff",
                "line-width": ["interpolate", ["linear"], ["zoom"], 4, 3, 10, 14, 16, 28],
                "line-opacity": 0.18,
                "line-blur": 6,
              }}
            />
            {/* Dark casing (road edge) */}
            <Layer
              id="nh-casing"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": isDay ? "#0f172a" : "#020617",
                "line-width": ["interpolate", ["linear"], ["zoom"], 4, 2.2, 10, 9, 16, 22],
                "line-opacity": 0.9,
              }}
            />
            {/* Bright road surface */}
            <Layer
              id="nh-surface"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": isDay ? "#fde68a" : "#facc15",
                "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.2, 10, 6, 16, 16],
                "line-opacity": 0.95,
              }}
            />
            {/* Center lane dashes */}
            <Layer
              id="nh-center"
              type="line"
              minzoom={8}
              layout={{ "line-cap": "butt", "line-join": "round" }}
              paint={{
                "line-color": "#ffffff",
                "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.6, 14, 1.6],
                "line-dasharray": [2, 3],
                "line-opacity": 0.85,
              }}
            />
            <Layer
              id="nh-labels"
              type="symbol"
              minzoom={6}
              layout={{
                "symbol-placement": "line",
                "text-field": ["get", "ref"],
                "text-size": 11,
                "text-font": ["Noto Sans Regular"],
              }}
              paint={{
                "text-color": labelColor,
                "text-halo-color": haloColor,
                "text-halo-width": 1.4,
              }}
            />
          </Source>
        )}

      {zones.map((z) => {
        const color = scoreColor(z.score);
        const active = selected.id === z.id;
        return (
          <Marker
            key={z.id}
            longitude={z.lng}
            latitude={z.lat}
            anchor="center"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onSelect(z);
              setPopupZone(z);
            }}
          >
            <div
              style={{
                width: active ? 22 : 14,
                height: active ? 22 : 14,
                borderRadius: "50%",
                background: color,
                border: `2px solid ${active ? "#fff" : color}`,
                boxShadow: `0 0 ${active ? 24 : 12}px ${color}`,
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            />
          </Marker>
        );
      })}

      {/* AI detection markers (pulsing) */}
      {detections.map((d) => {
        const color = scoreColor(d.score);
        return (
          <Marker
            key={d.id}
            longitude={d.lng}
            latitude={d.lat}
            anchor="center"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              mapRef.current?.flyTo({
                center: [d.lng, d.lat],
                zoom: 18.5,
                pitch: 75,
                bearing: -20,
                duration: 900,
                essential: true,
              });
              setPopupDet(d);
            }}
          >
            <div className="relative" style={{ width: 18, height: 18, cursor: "pointer" }}>
              <span
                className="absolute inset-0 rounded-full animate-ping"
                style={{ background: color, opacity: 0.5 }}
              />
              <span
                className="absolute inset-0 rounded-full"
                style={{
                  background: color,
                  border: "2px solid #fff",
                  boxShadow: `0 0 14px ${color}`,
                }}
              />
            </div>
          </Marker>
        );
      })}

      {popupZone && (
        <Popup
          longitude={popupZone.lng}
          latitude={popupZone.lat}
          anchor="bottom"
          onClose={() => setPopupZone(null)}
          closeButton={false}
          offset={16}
        >
          <div className="text-xs text-black">
            <div className="font-bold">{popupZone.name}</div>
            <div>Score: {popupZone.score}/100</div>
          </div>
        </Popup>
      )}

      {popupDet && (
        <Popup
          longitude={popupDet.lng}
          latitude={popupDet.lat}
          anchor="bottom"
          onClose={() => setPopupDet(null)}
          closeButton
          offset={16}
        >
          <div className="text-xs text-black max-w-[220px]">
            <div className="font-bold">AI Detection · {popupDet.grade}</div>
            <div>Score: {popupDet.score}/100</div>
            <div className="opacity-70 mt-1 truncate">{popupDet.fileName}</div>
            <div className="opacity-70">{popupDet.lat.toFixed(4)}, {popupDet.lng.toFixed(4)}</div>
          </div>
        </Popup>
      )}
    </Map>

      {/* Reflectivity status legend */}
      <div
        className="absolute bottom-3 left-3 z-10 rounded-lg border border-border bg-background/85 backdrop-blur-md px-3 py-2 shadow-lg"
        style={{ pointerEvents: "none" }}
      >
        <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
          Reflectivity Status
        </div>
        <div className="flex items-center gap-3 text-xs text-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#22ee88", boxShadow: "0 0 8px #22ee88" }} />
            Good
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#ffaa33", boxShadow: "0 0 8px #ffaa33" }} />
            Medium
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#ff4466", boxShadow: "0 0 8px #ff4466" }} />
            Poor
          </span>
        </div>
      </div>
    </div>
  );
}
