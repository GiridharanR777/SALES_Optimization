import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, AlertTriangle } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MapView from "../components/MapView";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import { useWorkflow } from "../context/WorkflowContext";
import { REGIONS, HCP_DATA, CLUSTER_COLORS, HCP_REASSIGNMENTS } from "../data/mockData";

export default function OptimizedTerritories() {
  const navigate = useNavigate();
  const { optimizationComplete, optimizedTerritories, clusters } = useWorkflow();

  const [regionFilter, setRegionFilter] = useState("All Regions");
  const [repFilter, setRepFilter] = useState("All Reps");
  const [territoryFilter, setTerritoryFilter] = useState("All Territories");

  const filteredRows = useMemo(() => {
    return optimizedTerritories.filter((t) =>
      (regionFilter === "All Regions" || t.region === regionFilter) &&
      (repFilter === "All Reps" || t.rep === repFilter) &&
      (territoryFilter === "All Territories" || t.territory === territoryFilter)
    );
  }, [optimizedTerritories, regionFilter, repFilter, territoryFilter]);

  const mapPoints = clusters.length
    ? clusters.flatMap((c, ci) => c.hcps.slice(0, 200).map((h) => ({
        lat: h.lat, lng: h.lng, color: CLUSTER_COLORS[ci % CLUSTER_COLORS.length], radius: 3.5, label: `${h.name} — ${optimizedTerritories[ci % optimizedTerritories.length]?.territory || ""}`,
      })))
    : HCP_DATA.filter((h) => h.lat).slice(0, 300).map((h) => ({ lat: h.lat, lng: h.lng, color: "#94A3B8", radius: 3 }));

  if (!optimizationComplete) {
    return (
      <div>
        <PageHeader title="Optimized Territory Alignment" description="Review the recommended territory structure and HCP assignments." />
        <div className="flex items-center gap-2 bg-warning-bg text-warning rounded-lg px-3 py-2.5 text-[13px] font-medium">
          <AlertTriangle size={15} />
          Run the MILP optimization first to view the recommended alignment.
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Optimized Territory Alignment" description="Review the recommended territory structure and HCP assignments." />

      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <h3 className="text-[14px] font-semibold text-ink-900 mb-3">Optimized Territory Map</h3>
        <MapView
          points={mapPoints}
          center={[21.5, 79.5]}
          zoom={5}
          height={440}
          legend={optimizedTerritories.slice(0, 8).map((t, i) => ({ label: t.territory, color: CLUSTER_COLORS[i % CLUSTER_COLORS.length] }))}
        />
      </div>

      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="text-[14px] font-semibold text-ink-900">Territory Summary</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <FilterSelect value={regionFilter} onChange={setRegionFilter} options={["All Regions", ...REGIONS.map((r) => r.name)]} />
            <FilterSelect value={repFilter} onChange={setRepFilter} options={["All Reps", ...optimizedTerritories.map((t) => t.rep)]} />
            <FilterSelect value={territoryFilter} onChange={setTerritoryFilter} options={["All Territories", ...optimizedTerritories.map((t) => t.territory)]} />
          </div>
        </div>

        <DataTable
          columns={[
            { key: "rep", header: "Sales Rep" },
            { key: "territory", header: "Territory" },
            { key: "hcpCount", header: "HCP Count" },
            { key: "potential", header: "Rx Potential" },
            { key: "workload", header: "Workload" },
            { key: "travelTime", header: "Avg. Travel Time", render: (r) => `${r.travelTime} min` },
            { key: "status", header: "Status", render: (r) => <StatusBadge label={r.status} tone={r.status === "Balanced" ? "success" : "warning"} /> },
          ]}
          rows={filteredRows}
        />
      </div>

      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <h3 className="text-[14px] font-semibold text-ink-900 mb-1">HCP Reassignments</h3>
        <p className="text-[12.5px] text-ink-500 mb-4">Sample of HCPs affected by the recommended realignment</p>
        <DataTable
          columns={[
            { key: "hcp", header: "HCP" },
            { key: "name", header: "Name" },
            { key: "currentRep", header: "Current Rep" },
            { key: "recommendedRep", header: "Recommended Rep" },
            { key: "reason", header: "Reason" },
          ]}
          rows={HCP_REASSIGNMENTS}
        />
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => navigate("/results")}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          View Results &amp; Insights
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function FilterSelect({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border border-border rounded-lg px-2.5 py-1.5 text-[12.5px] bg-white text-ink-700 focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue"
    >
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
