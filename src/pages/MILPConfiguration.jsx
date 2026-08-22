import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowDown } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { useWorkflow } from "../context/WorkflowContext";

export default function MILPConfiguration() {
  const navigate = useNavigate();
  const { businessRequirements, setMilpConfigured } = useWorkflow();
  const req = businessRequirements;

  const constraints = [
    { label: "Territory Contiguity", detail: req.maintainContiguity ? "Enforced" : "Not enforced" },
    { label: "Maximum Travel Time", detail: `${req.maxTravelTime} min per rep` },
    { label: "HCP Assignment", detail: "Each HCP assigned to exactly one territory" },
    { label: "Rep Capacity", detail: `${req.minHcps}–${req.maxHcps} HCPs per rep` },
    { label: "Territory Size", detail: `${req.numReps} territories` },
    { label: "Current Alignment Disruption", detail: `≤ ${req.maxDisruption}% of current assignments changed` },
  ];

  function handleRun() {
    setMilpConfigured(true);
    navigate("/optimization");
  }

  return (
    <div>
      <PageHeader
        title="Optimization Model"
        description="Convert validated business requirements into optimization objectives and constraints."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Objective Function</h3>
          <div className="space-y-3">
            <ObjectiveRow label="Workload Balance" value={req.workloadWeight} color="#2F6FED" />
            <ObjectiveRow label="Travel Efficiency" value={req.travelWeight} color="#0FA8A0" />
            <ObjectiveRow label="Rx Potential Balance" value={req.potentialWeight} color="#C2760C" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Constraints</h3>
          <ul className="space-y-3">
            {constraints.map((c) => (
              <li key={c.label} className="flex items-start justify-between gap-3 text-[13px] border-b border-border last:border-0 pb-2.5 last:pb-0">
                <span className="text-ink-700 font-medium">{c.label}</span>
                <span className="text-ink-500 text-right">{c.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-navy-900 rounded-xl p-6 mb-6 text-center">
        <div className="inline-flex flex-col items-center gap-3 text-slate-200">
          <span className="px-4 py-2 rounded-lg bg-navy-800 text-[13px] font-semibold text-white">Business Requirements</span>
          <ArrowDown size={16} className="text-accent-teal" />
          <div className="flex items-center gap-3">
            <span className="px-4 py-2 rounded-lg bg-navy-800 text-[13px] font-semibold text-white">Optimization Objectives</span>
            <span className="text-slate-500 text-[13px] font-semibold">+</span>
            <span className="px-4 py-2 rounded-lg bg-navy-800 text-[13px] font-semibold text-white">Constraints</span>
          </div>
          <ArrowDown size={16} className="text-accent-teal" />
          <span className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-accent-blue to-accent-teal text-[13.5px] font-bold text-white">MILP Model</span>
        </div>
        <p className="text-[12.5px] text-slate-400 max-w-xl mx-auto mt-5 leading-relaxed">
          The validated business requirements are translated into optimization objectives and constraints for the MILP model.
        </p>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleRun}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Run Optimization
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function ObjectiveRow({ label, value, color }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[13px] mb-1.5">
        <span className="text-ink-700 font-medium">{label}</span>
        <span className="font-semibold font-mono-num text-ink-900">{value}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-surface-alt overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
