import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, PlayCircle, FlaskConical } from "lucide-react";
import PageHeader from "../components/PageHeader";
import ProgressCard from "../components/ProgressCard";
import { useWorkflow } from "../context/WorkflowContext";
import { MOCK_SOLVER_RESULT } from "../data/mockData";

const PIPELINE_STEPS = [
  "Data validated ✓",
  "K-Means clusters generated ✓",
  "Business requirements validated ✓",
  "MILP model configured ✓",
  "MILP optimization running...",
  "Final alignment generation",
];

export default function Optimization() {
  const navigate = useNavigate();
  const { optimizationComplete, runOptimization } = useWorkflow();
  const [running, setRunning] = useState(false);

  function handleStart() {
    setRunning(true);
  }

  function handleComplete() {
    runOptimization();
    setRunning(false);
  }

  return (
    <div>
      <PageHeader title="Optimization Engine" description="Generate the recommended territory alignment." />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3">
          <div className="bg-card border border-border rounded-xl p-5 mb-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-ink-900">Optimization Pipeline</h3>
              {!running && !optimizationComplete && (
                <button
                  onClick={handleStart}
                  className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13px] font-semibold px-3.5 py-2 rounded-lg transition-colors"
                >
                  <PlayCircle size={15} />
                  Run Optimization
                </button>
              )}
            </div>

            {(running || optimizationComplete) ? (
              <ProgressCard steps={PIPELINE_STEPS} running={running || optimizationComplete} onComplete={handleComplete} stepDurationMs={500} />
            ) : (
              <p className="text-[13px] text-ink-500">
                Click "Run Optimization" to simulate the MILP solver generating the final territory alignment.
              </p>
            )}
          </div>

          {optimizationComplete && (
            <div className="bg-success-bg border border-success/20 rounded-xl p-5 flex items-center gap-3">
              <CheckCircle2 size={22} className="text-success shrink-0" />
              <div>
                <p className="text-[14px] font-semibold text-success">Optimization Complete</p>
                <p className="text-[12.5px] text-success/80 mt-0.5">The MILP solver has produced a recommended territory alignment.</p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-navy-900 rounded-xl p-5 text-slate-200 h-fit">
          <div className="flex items-center gap-2 mb-1">
            <FlaskConical size={15} className="text-accent-teal" />
            <h3 className="text-[13.5px] font-semibold text-white">Solver Statistics</h3>
          </div>
          <span className="inline-block text-[10.5px] font-bold tracking-wide text-amber-300 bg-amber-400/10 border border-amber-400/25 px-2 py-0.5 rounded mb-4 mt-2">
            DEMO / MOCK RESULT
          </span>

          <dl className="space-y-3">
            <StatRow label="Optimization Status" value={optimizationComplete ? MOCK_SOLVER_RESULT.status : "—"} highlight />
            <StatRow label="Objective Score" value={optimizationComplete ? MOCK_SOLVER_RESULT.objectiveScore : "—"} />
            <StatRow label="Iterations" value={optimizationComplete ? MOCK_SOLVER_RESULT.iterations.toLocaleString() : "—"} />
            <StatRow label="Runtime" value={optimizationComplete ? `${MOCK_SOLVER_RESULT.runtimeSeconds} sec` : "—"} />
          </dl>

          <p className="text-[11.5px] text-slate-400 mt-4 leading-relaxed border-t border-navy-700 pt-3">
            These values are simulated for demonstration purposes. A real solver has not been executed.
          </p>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={() => optimizationComplete && navigate("/territories")}
          disabled={!optimizationComplete}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          View Optimized Territories
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function StatRow({ label, value, highlight }) {
  return (
    <div className="flex items-center justify-between text-[13px]">
      <dt className="text-slate-400">{label}</dt>
      <dd className={`font-semibold font-mono-num ${highlight ? "text-accent-teal" : "text-white"}`}>{value}</dd>
    </div>
  );
}
