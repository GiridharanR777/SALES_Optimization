import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

/**
 * Extensible Map View Component (ready for future backend geographic coordinates)
 * points: [{ lat, lng, color, label, radius }]
 * center: [lat, lng]
 */
export default function MapView({ points = [], center = [21.5, 79.5], zoom = 5, height = 420, legend = [] }) {
  const validPoints = points.filter((p) => typeof p.lat === "number" && typeof p.lng === "number");

  return (
    <div className="rounded-lg overflow-hidden border border-border relative" style={{ height }}>
      <MapContainer
        key={`${center[0]}-${center[1]}-${zoom}-${validPoints.length}`}
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validPoints.map((p, i) => (
          <CircleMarker
            key={i}
            center={[p.lat, p.lng]}
            radius={p.radius || 4}
            pathOptions={{ color: p.color || "#2F6FED", fillColor: p.color || "#2F6FED", fillOpacity: 0.75, weight: 1 }}
          >
            {p.label && <Tooltip direction="top" offset={[0, -2]}>{p.label}</Tooltip>}
          </CircleMarker>
        ))}
      </MapContainer>

      {legend.length > 0 && (
        <div className="absolute bottom-3 left-3 bg-white/95 border border-border rounded-lg px-3 py-2 shadow-sm z-[400] max-h-40 overflow-y-auto">
          <p className="text-[10px] font-semibold text-ink-500 uppercase tracking-wide mb-1.5">Legend</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {legend.map((item) => (
              <div key={item.label} className="flex items-center gap-1.5 text-[11px] text-ink-700">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
