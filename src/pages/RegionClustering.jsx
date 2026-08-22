import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, AlertTriangle, Sparkles, Info } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MapView from "../components/MapView";
import ProgressCard from "../components/ProgressCard";
import { useWorkflow } from "../context/WorkflowContext";
import { REGIONS, HCP_DATA, CLUSTER_COLORS } from "../data/mockData";

const CLUSTER_STEPS = [
  "Preparing HCP locations...",
  "Initializing clusters...",
  "Assigning HCPs...",
  "Updating cluster centers...",
  "Clusters generated ✓",
];

export default function RegionClustering() {
  const navigate = useNavigate();
  const {
    datasetLoaded, preprocessingComplete,
    selectedRegion, setSelectedRegion,
    numTerritories, setNumTerritories,
    clusterGenerated, clusters, runGenerateClusters,
  } = useWorkflow();

  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  const regionMeta = REGIONS.find((r) => r.name === selectedRegion);
  const mapCenter = regionMeta ? regionMeta.center : [21.5, 79.5];
  const mapZoom = selectedRegion === "All Regions" ? 5 : 7;

  const rawPoints = (selectedRegion === "All Regions" ? HCP_DATA : HCP_DATA.filter((h) => h.region === selectedRegion))
    .filter((h) => h.lat)
    .slice(0, 400)
    .map((h) => ({ lat: h.lat, lng: h.lng, color: "#94A3B8", radius: 3, label: h.name }));

  const clusterPoints = clusters.flatMap((c, ci) =>
    c.hcps.slice(0, 250).map((h) => ({
      lat: h.lat, lng: h.lng, color: CLUSTER_COLORS[ci % CLUSTER_COLORS.length], radius: 3.5, label: `${h.name} — Cluster ${c.id}`,
    }))
  );

  function handleGenerate() {
    if (!preprocessingComplete) {
      setError("Please complete data preprocessing first.");
      return;
    }
    setError("");
    setRunning(true);
  }

  function handleComplete() {
    runGenerateClusters();
    setRunning(false);
  }

  function handleContinue() {
    if (!clusterGenerated) {
      setError("Please generate clusters before continuing.");
      return;
    }
    navigate("/requirements");
  }

  return (
    <div>
      <PageHeader
        title="Region Exploration & Clustering"
        description="Explore the geographical distribution of HCPs and generate initial territory clusters."
      />

      {!datasetLoaded && (
        <div className="flex items-center gap-2 bg-warning-bg text-warning rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          Required data fields are missing. Please load a dataset first.
        </div>
      )}

      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Region</label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-[13px] text-ink-900 bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue"
            >
              <option>All Regions</option>
              {REGIONS.map((r) => (
                <option key={r.id}>{r.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Number of Territories / Sales Reps</label>
            <input
              type="number"
              min={2}
              max={10}
              value={numTerritories}
              onChange={(e) => setNumTerritories(Math.max(2, Math.min(10, Number(e.target.value) || 2)))}
              className="w-full border border-border rounded-lg px-3 py-2 text-[13px] text-ink-900 bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={running}
            className="inline-flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white text-[13.5px] font-semibold px-4 py-2.5 rounded-lg transition-colors"
          >
            <Sparkles size={15} />
            Generate Clusters
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-danger-bg text-danger rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      {running && (
        <div className="mb-6">
          <ProgressCard steps={CLUSTER_STEPS} running={running} onComplete={handleComplete} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-3">
            {clusterGenerated ? "Clustered HCP Map" : "HCP Locations"}
          </h3>
          <MapView
            points={clusterGenerated ? clusterPoints : rawPoints}
            center={mapCenter}
            zoom={mapZoom}
            legend={clusterGenerated ? clusters.map((c, i) => ({ label: c.name, color: CLUSTER_COLORS[i % CLUSTER_COLORS.length] })) : []}
          />
        </div>

        <div className="lg:col-span-2 bg-navy-900 text-slate-200 rounded-xl p-5">
          <div className="flex items-start gap-2.5 mb-3">
            <Info size={16} className="text-accent-teal mt-0.5 shrink-0" />
            <h3 className="text-[13.5px] font-semibold text-white">How K-Means fits in</h3>
          </div>
          <p className="text-[12.5px] leading-relaxed text-slate-300">
            K-Means clustering creates an initial geographical grouping of HCPs based primarily on location.
            These clusters provide the starting structure for the subsequent MILP optimization.
          </p>
          <p className="text-[12.5px] leading-relaxed text-slate-400 mt-3">
            K-Means does not balance workload, travel efficiency, or Rx potential — that refinement happens later,
            in the MILP optimization stage.
          </p>
        </div>
      </div>

      {clusterGenerated && (
        <div className="mb-6">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-3">Generated Clusters</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {clusters.map((c, i) => (
              <div key={c.id} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CLUSTER_COLORS[i % CLUSTER_COLORS.length] }} />
                  <span className="text-[13px] font-semibold text-ink-900">{c.name}</span>
                </div>
                <dl className="space-y-1.5 text-[12.5px]">
                  <div className="flex justify-between"><dt className="text-ink-500">HCPs</dt><dd className="font-mono-num font-medium text-ink-900">{c.hcpCount}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-500">Potential</dt><dd className="font-mono-num font-medium text-ink-900">{(c.potential / 1000).toFixed(1)}K</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-500">Workload</dt><dd className="font-mono-num font-medium text-ink-900">{c.avgWorkload}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-500">Travel</dt><dd className="font-mono-num font-medium text-ink-900">{c.avgTravel} min</dd></div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleContinue}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Continue to Business Requirements
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
