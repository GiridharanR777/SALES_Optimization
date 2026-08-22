import { useMemo, useState } from "react";
import { MapPinned } from "lucide-react";
import MapView from "../MapView";
import EmptyState from "../EmptyState";

const REP_COLORS = [
  "#1E50D8",
  "#0D9488",
  "#D97706",
  "#7C3AED",
  "#BE123C",
  "#0284C7",
  "#15803D",
  "#C026D3",
  "#EA580C",
  "#4338CA",
  "#0F766E",
  "#B45309",
];

function readCoord(point, keys) {
  for (const key of keys) {
    const value = point?.[key];
    if (typeof value === "number") return value;
    if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
      return Number(value);
    }
  }
  if (point?.location) return readCoord(point.location, keys);
  if (Array.isArray(point?.coordinates) && point.coordinates.length >= 2) {
    return keys.includes("lng") || keys.includes("lon") ? Number(point.coordinates[0]) : Number(point.coordinates[1]);
  }
  return null;
}

function normalizePoint(point, layer) {
  const lat = readCoord(point, ["lat", "latitude", "y"]);
  const lng = readCoord(point, ["lng", "lon", "longitude", "x"]);
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  const repId = String(point.rep_id || point.repId || point.rep || point.sales_rep || point.optimized_rep || "Unassigned");
  const hcpId = point.hcp_id || point.hcpId || point.id || "";
  const name = point.hcp_name || point.name || hcpId || "HCP";
  return {
    lat,
    lng,
    repId,
    layer,
    label: `${name} · ${repId} · ${layer}`,
    hcpId,
  };
}

export default function TerritoryMap({ mapData }) {
  const [showCurrent, setShowCurrent] = useState(true);
  const [showOptimized, setShowOptimized] = useState(true);

  const { currentPoints, optimizedPoints, legend, center } = useMemo(() => {
    const current = (mapData?.current || []).map((p) => normalizePoint(p, "Current")).filter(Boolean);
    const optimized = (mapData?.optimized || []).map((p) => normalizePoint(p, "Optimized")).filter(Boolean);
    const reps = [...new Set([...current, ...optimized].map((p) => p.repId))];
    const colorByRep = Object.fromEntries(reps.map((rep, i) => [rep, REP_COLORS[i % REP_COLORS.length]]));
    const all = [...current, ...optimized];
    const lat = all.length ? all.reduce((s, p) => s + p.lat, 0) / all.length : 21.5;
    const lng = all.length ? all.reduce((s, p) => s + p.lng, 0) / all.length : 79.5;

    return {
      currentPoints: current.map((p) => ({ ...p, color: colorByRep[p.repId], radius: 5 })),
      optimizedPoints: optimized.map((p) => ({ ...p, color: colorByRep[p.repId], radius: 6 })),
      legend: reps.map((rep) => ({ label: rep, color: colorByRep[rep] })),
      center: [lat, lng],
    };
  }, [mapData]);

  const points = [
    ...(showCurrent ? currentPoints : []),
    ...(showOptimized ? optimizedPoints : []),
  ];

  if (!currentPoints.length && !optimizedPoints.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">Territory Map</h3>
        <EmptyState
          icon={MapPinned}
          title="No map data returned"
          description="The optimization response did not include map_data points with latitude and longitude."
        />
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Territory Map</h3>
          <p className="text-[12px] text-ink-500 mt-0.5">
            Current and optimized territories, colored by sales representative
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-700 bg-surface border border-border px-2.5 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showCurrent}
              onChange={(e) => setShowCurrent(e.target.checked)}
            />
            Current Territory
          </label>
          <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-700 bg-surface border border-border px-2.5 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showOptimized}
              onChange={(e) => setShowOptimized(e.target.checked)}
            />
            Optimized Territory
          </label>
        </div>
      </div>
      <MapView points={points} center={center} zoom={11} height={440} legend={legend} />
    </div>
  );
}
