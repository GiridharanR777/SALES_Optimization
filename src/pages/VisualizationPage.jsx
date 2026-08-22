import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import PageHeader from "../components/PageHeader";
import WorkloadPotentialCharts from "../components/results/WorkloadPotentialCharts";
import { useWorkflow } from "../context/WorkflowContext";

export default function VisualizationPage() {
  const navigate = useNavigate();
  const { latestOptimizationResult } = useWorkflow();

  if (!latestOptimizationResult) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <h2 className="text-lg font-bold text-ink-900">No Optimization Results Yet</h2>
        <p className="text-[13px] text-ink-500 mt-1 mb-6">
          Run a territory optimization to view workload, sales potential, territory balance, and reassignment charts.
        </p>
        <button
          type="button"
          onClick={() => navigate("/new-optimization")}
          className="inline-flex items-center gap-2 bg-accent-blue text-white font-semibold text-[13.5px] px-5 py-2.5 rounded-lg cursor-pointer"
        >
          <Sparkles size={15} />
          <span>New Optimization</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Visualization"
        description="Workload, sales potential, territory balance, and reassignment charts from the latest optimization."
      />
      <WorkloadPotentialCharts
        chartData={latestOptimizationResult.chart_data}
        flows={latestOptimizationResult.flows}
        view="all"
      />
    </div>
  );
}
