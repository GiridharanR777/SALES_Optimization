import { useNavigate } from "react-router-dom";
import { ArrowRight, AlertTriangle, RotateCcw } from "lucide-react";
import PageHeader from "../components/PageHeader";
import WeightSlider from "../components/WeightSlider";
import { useWorkflow } from "../context/WorkflowContext";
import { DEFAULT_BUSINESS_REQUIREMENTS } from "../data/mockData";

export default function BusinessRequirements() {
  const navigate = useNavigate();
  const { businessRequirements, setBusinessRequirements, clusterGenerated } = useWorkflow();
  const req = businessRequirements;

  function update(key, value) {
    setBusinessRequirements({ ...req, [key]: value });
  }

  const totalWeight = req.workloadWeight + req.travelWeight + req.potentialWeight;
  const weightValid = totalWeight === 100;

  return (
    <div>
      <PageHeader
        title="Define Business Requirements"
        description="Configure the business priorities and constraints that will guide territory optimization."
        actions={
          <button
            onClick={() => setBusinessRequirements(DEFAULT_BUSINESS_REQUIREMENTS)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900 border border-border rounded-lg px-3 py-2 transition-colors"
          >
            <RotateCcw size={13} />
            Reset to defaults
          </button>
        }
      />

      {!clusterGenerated && (
        <div className="flex items-center gap-2 bg-warning-bg text-warning rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          Clusters haven't been generated yet. You can still configure requirements, but generate clusters first for best results.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-1">Objective Weights</h3>
          <p className="text-[12.5px] text-ink-500 mb-5">
            Balance the priorities the MILP optimizer should weigh when constructing final territories.
          </p>

          <div className="space-y-5">
            <WeightSlider label="Workload Balance Weight" value={req.workloadWeight} onChange={(v) => update("workloadWeight", v)} />
            <WeightSlider label="Travel Efficiency Weight" value={req.travelWeight} onChange={(v) => update("travelWeight", v)} color="var(--color-accent-teal)" />
            <WeightSlider label="Rx Potential Weight" value={req.potentialWeight} onChange={(v) => update("potentialWeight", v)} color="#C2760C" />
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <div className="flex h-2.5 rounded-full overflow-hidden bg-surface-alt mb-2">
              <div style={{ width: `${req.workloadWeight}%`, backgroundColor: "#2F6FED" }} />
              <div style={{ width: `${req.travelWeight}%`, backgroundColor: "#0FA8A0" }} />
              <div style={{ width: `${req.potentialWeight}%`, backgroundColor: "#C2760C" }} />
            </div>
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-ink-500">
                Workload {req.workloadWeight}% · Travel {req.travelWeight}% · Potential {req.potentialWeight}%
              </span>
              <span className={`font-semibold font-mono-num ${weightValid ? "text-success" : "text-danger"}`}>
                Total {totalWeight}%
              </span>
            </div>
            {!weightValid && (
              <p className="text-[12px] text-danger mt-1.5">Objective weights must total 100%.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Constraints</h3>

          <div className="space-y-4">
            <div>
              <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Number of Sales Representatives</label>
              <input type="number" min={2} max={30} value={req.numReps} onChange={(e) => update("numReps", Number(e.target.value))}
                className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue" />
            </div>

            <div>
              <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Maximum Travel Time per Rep (min)</label>
              <input type="number" min={10} max={180} value={req.maxTravelTime} onChange={(e) => update("maxTravelTime", Number(e.target.value))}
                className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Min HCPs / Territory</label>
                <input type="number" min={10} max={req.maxHcps} value={req.minHcps} onChange={(e) => update("minHcps", Number(e.target.value))}
                  className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue" />
              </div>
              <div>
                <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Max HCPs / Territory</label>
                <input type="number" min={req.minHcps} max={400} value={req.maxHcps} onChange={(e) => update("maxHcps", Number(e.target.value))}
                  className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue" />
              </div>
            </div>

            <div>
              <label className="text-[12.5px] font-medium text-ink-700 block mb-1.5">Maximum Territory Disruption (%)</label>
              <input type="range" min={0} max={50} value={req.maxDisruption} onChange={(e) => update("maxDisruption", Number(e.target.value))}
                className="w-full" />
              <div className="text-[12px] text-ink-500 mt-1 font-mono-num">{req.maxDisruption}%</div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-[13px] text-ink-700 font-medium">Maintain Territory Contiguity</span>
              <Toggle checked={req.maintainContiguity} onChange={(v) => update("maintainContiguity", v)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-ink-700 font-medium">Allow HCP Reassignment</span>
              <Toggle checked={req.allowReassignment} onChange={(v) => update("allowReassignment", v)} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => navigate("/validation")}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Continue to Validation
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-10 h-5.5 rounded-full relative transition-colors ${checked ? "bg-accent-blue" : "bg-surface-alt border border-border"}`}
      style={{ height: 22, width: 40 }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform"
        style={{ left: 2, transform: checked ? "translateX(18px)" : "translateX(0)" }}
      />
    </button>
  );
}
