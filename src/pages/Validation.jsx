import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { useWorkflow } from "../context/WorkflowContext";
import { DASHBOARD_KPIS } from "../data/mockData";

export default function Validation() {
  const navigate = useNavigate();
  const { datasetLoaded, clusterGenerated, businessRequirements, requirementsValidated, setRequirementsValidated } = useWorkflow();
  const req = businessRequirements;
  const totalWeight = req.workloadWeight + req.travelWeight + req.potentialWeight;

  const checks = [
    { label: "Territory count is valid", pass: req.numReps >= 2 },
    { label: "HCP dataset is available", pass: datasetLoaded },
    { label: "Location data is available", pass: datasetLoaded },
    { label: "Workload data is available", pass: datasetLoaded },
    { label: "Rx potential data is available", pass: datasetLoaded },
    { label: "Travel constraint is defined", pass: !!req.maxTravelTime },
    { label: "Objective weights total 100%", pass: totalWeight === 100 },
    { label: "Business constraints are consistent", pass: req.minHcps < req.maxHcps },
  ];

  const allValid = checks.every((c) => c.pass);

  function handleBuild() {
    if (!allValid) return;
    setRequirementsValidated(true);
    navigate("/milp-config");
  }

  return (
    <div>
      <PageHeader
        title="Validate Optimization Requirements"
        description="Review the selected requirements before building the optimization model."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Validation Checklist</h3>
          <ul className="space-y-2.5">
            {checks.map((c) => (
              <li key={c.label} className="flex items-center gap-2.5 text-[13.5px]">
                {c.pass ? (
                  <CheckCircle2 size={17} className="text-success shrink-0" />
                ) : (
                  <XCircle size={17} className="text-danger shrink-0" />
                )}
                <span className={c.pass ? "text-ink-700" : "text-danger font-medium"}>{c.label}</span>
              </li>
            ))}
          </ul>

          <div className={`mt-5 rounded-lg px-4 py-3 text-[13px] font-medium ${allValid ? "bg-success-bg text-success" : "bg-warning-bg text-warning"}`}>
            {allValid
              ? "All requirements are ready for optimization."
              : "Some requirements need attention before the MILP model can be built."}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <SummaryCard label="HCPs" value={DASHBOARD_KPIS.totalHCPs.toLocaleString()} />
          <SummaryCard label="Territories" value={req.numReps} />
          <SummaryCard label="Workload Target" value={`±${req.maxDisruption}%`} />
          <SummaryCard label="Maximum Travel" value={`${req.maxTravelTime} min`} />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleBuild}
          disabled={!allValid}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Build MILP Model
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
      <span className="text-[13px] font-medium text-ink-500">{label}</span>
      <span className="text-[16px] font-bold font-mono-num text-ink-900">{value}</span>
    </div>
  );
}
