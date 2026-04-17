import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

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

function FlyTo({ zone }: { zone: Zone }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([zone.lat, zone.lng], 6, { duration: 1.2 });
  }, [zone, map]);
  return null;
}

export default function HighwayMap({
  zones,
  corridors,
  selected,
  onSelect,
}: {
  zones: Zone[];
  corridors: Array<{ from: string; to: string }>;
  selected: Zone;
  onSelect: (z: Zone) => void;
}) {
  const byId = (id: string) => zones.find((z) => z.id === id)!;

  return (
    <MapContainer
      center={[22.5, 80]}
      zoom={4}
      scrollWheelZoom
      className="w-full h-full"
      style={{ background: "#0a0f1a" }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap &copy; CARTO'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />

      {corridors.map((c, i) => {
        const a = byId(c.from);
        const b = byId(c.to);
        if (!a || !b) return null;
        return (
          <Polyline
            key={i}
            positions={[[a.lat, a.lng], [b.lat, b.lng]]}
            pathOptions={{ color: "#22ee88", weight: 1.5, opacity: 0.35, dashArray: "4 6" }}
          />
        );
      })}

      {zones.map((z) => {
        const color = scoreColor(z.score);
        const active = selected.id === z.id;
        return (
          <CircleMarker
            key={z.id}
            center={[z.lat, z.lng]}
            radius={active ? 11 : 7}
            pathOptions={{
              color: active ? "#ffffff" : color,
              fillColor: color,
              fillOpacity: 0.85,
              weight: active ? 2 : 1.5,
            }}
            eventHandlers={{ click: () => onSelect(z) }}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-bold">{z.name}</div>
                <div>Score: {z.score}/100</div>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}

      <FlyTo zone={selected} />
    </MapContainer>
  );
}
