import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import PageHeader from "../components/PageHeader";
import ObjectMetricsCard from "../components/results/ObjectMetricsCard";
import HypothesisPanel from "../components/results/HypothesisPanel";
import { useWorkflow } from "../context/WorkflowContext";

export default function ValidationMetricsPage() {
  const navigate = useNavigate();
  const {
    latestOptimizationResult,
    hypothesis,
    runHypothesisTest,
  } = useWorkflow();
  const ranForId = useRef(null);

  useEffect(() => {
    const id = latestOptimizationResult?.id;
    if (!id) return;
    if (hypothesis.data || hypothesis.loading) return;
    if (ranForId.current === id) return;
    ranForId.current = id;
    runHypothesisTest();
  }, [latestOptimizationResult?.id, hypothesis.data, hypothesis.loading, runHypothesisTest]);

  if (!latestOptimizationResult) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <h2 className="text-lg font-bold text-ink-900">No Optimization Results Yet</h2>
        <p className="text-[13px] text-ink-500 mt-1 mb-6">
          Run a territory optimization to view proof metrics, audit results, and hypothesis testing.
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

  const { proof_metrics, audit_results } = latestOptimizationResult;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Validation Metrics"
        description="Proof metrics, audit results, and statistical hypothesis testing calculated from Results & Insights."
      />

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ObjectMetricsCard
          title="Proof Metrics"
          description="Solver quality and feasibility diagnostics"
          data={proof_metrics}
        />
        <ObjectMetricsCard
          title="Audit Results"
          description="Constraint and feasibility audit output"
          data={audit_results}
        />
      </section>

      <HypothesisPanel
        hypothesis={hypothesis}
        onRun={runHypothesisTest}
        disabled={!latestOptimizationResult}
      />
    </div>
  );
}
