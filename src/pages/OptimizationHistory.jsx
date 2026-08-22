import { useNavigate } from "react-router-dom";
import { Sparkles, CheckCircle2, Eye, History } from "lucide-react";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import { useWorkflow } from "../context/WorkflowContext";

export default function OptimizationHistory() {
  const navigate = useNavigate();
  const { optimizationHistory = [], viewHistoricalResult } = useWorkflow();

  const handleViewResults = async (id) => {
    await viewHistoricalResult(id);
    navigate("/results");
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Optimization History"
        description="Audit log and performance repository of previous territory alignment runs across commercial regions."
        actions={
          <button
            type="button"
            onClick={() => navigate("/new-optimization")}
            className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13px] font-semibold px-4 py-2 rounded-lg transition-all shadow-xs cursor-pointer"
          >
            <Sparkles size={14} />
            <span>New Optimization</span>
          </button>
        }
      />

      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">
              Completed Alignment Runs ({optimizationHistory.length})
            </h3>
            <p className="text-[12px] text-ink-500 mt-0.5">
              Select any historical run to inspect granular territory metrics, workload deltas, and rep reassignments.
            </p>
          </div>
        </div>

        {optimizationHistory.length === 0 ? (
          <EmptyState
            icon={History}
            title="No optimization runs yet"
                description="Completed hybrid MILP runs are saved to your account after you accept them."
          />
        ) : (
        <div className="overflow-x-auto border border-border rounded-xl">
          <table className="w-full text-[13px] text-left min-w-[760px]">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Run ID &amp; Date</th>
                <th className="px-4 py-3">Geographic Scope</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">HCPs</th>
                <th className="px-4 py-3 text-center">Sales Reps</th>
                <th className="px-4 py-3">Workload Delta</th>
                <th className="px-4 py-3">Travel Delta</th>
                <th className="px-4 py-3">Continuity</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {optimizationHistory.map((run) => (
                <tr key={run.id} className="hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-bold text-ink-900 leading-none">{run.date}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono mt-0.5">{run.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 font-semibold text-ink-800">
                      <span>{run.city}</span>
                      <span className="text-ink-400 font-normal">→</span>
                      <span className="text-accent-blue font-bold">{run.region}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 size={11} /> {run.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-medium text-ink-800">
                    {run.hcps}
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-medium text-ink-800">
                    {run.salesReps}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[12px] font-semibold text-emerald-700">
                      {run.improvement}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[12px] font-semibold text-ink-700">
                    ↓ {run.travelReduction}
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[12px] font-semibold text-emerald-700">
                    {run.continuity}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleViewResults(run.id)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent-blue hover:text-accent-blue-dark bg-accent-blue-light/50 hover:bg-accent-blue-light px-3 py-1.5 rounded-lg border border-accent-blue/20 transition-colors cursor-pointer"
                    >
                      <Eye size={12} />
                      <span>View Results</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}
