import { useNavigate } from "react-router-dom";
import { Sparkles, Download, Loader2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import RegionSummaryCard from "../components/results/RegionSummaryCard";
import OptimizationImpactCards from "../components/results/OptimizationImpactCards";
import TargetMetricsTable from "../components/results/TargetMetricsTable";
import SalesRepTerritoryTable from "../components/results/SalesRepTerritoryTable";
import HCPReassignmentCard from "../components/results/HCPReassignmentCard";
import CompletionStatusBanner from "../components/results/CompletionStatusBanner";
import TerritoryMap from "../components/results/TerritoryMap";
import DoctorAssignmentTable from "../components/results/DoctorAssignmentTable";
import ChatPanel from "../components/results/ChatPanel";
import ErrorAlert from "../components/ErrorAlert";
import AcceptRejectBar from "../components/results/AcceptRejectBar";
import { useWorkflow } from "../context/WorkflowContext";

export default function ResultsDashboard() {
  const navigate = useNavigate();
  const {
    latestOptimizationResult,
    exportResults,
    isExporting,
    exportError,
    chatMessages,
    isChatLoading,
    chatError,
    sendChat,
    sessionId,
    acceptOptimizationResult,
    rejectOptimizationResult,
    isAccepting,
    isRejecting,
    decisionError,
  } = useWorkflow();

  const handleExport = async () => {
    try {
      await exportResults();
    } catch {
      /* exportError is rendered */
    }
  };

  const handleReject = async () => {
    try {
      await rejectOptimizationResult();
      navigate("/");
    } catch {
      /* decisionError is rendered */
    }
  };

  if (!latestOptimizationResult) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <h2 className="text-lg font-bold text-ink-900">No Optimization Results Yet</h2>
        <p className="text-[13px] text-ink-500 mt-1 mb-6">
          Configure and run a territory optimization to view dashboard metrics, charts, map, and assignments.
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

  const {
    regionSummary,
    salesRepChanges,
    hcpReassignment,
    optimizationImpact,
    completionMessage,
    assignments,
    map_data,
    beforeAfter,
  } = latestOptimizationResult;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Optimization Results & Insights"
        description="Territory alignment outcomes, operational workload equity comparisons, and representative assignments."
        actions={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/new-optimization")}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent-blue hover:bg-accent-blue/10 bg-accent-blue/5 border border-accent-blue/20 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles size={13} />
              <span>New Optimization</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting || !sessionId}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white bg-accent-blue hover:bg-accent-blue-dark px-3.5 py-1.5 rounded-lg transition-colors shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              <span>{isExporting ? "Exporting..." : "Export Excel"}</span>
            </button>
          </div>
        }
      />

      {exportError && <ErrorAlert error={exportError} />}
      {decisionError && <ErrorAlert error={decisionError} />}

      <section className="space-y-5">
        <RegionSummaryCard regionSummary={regionSummary} />
        <OptimizationImpactCards impact={optimizationImpact} />
      </section>

      <TargetMetricsTable metrics={beforeAfter} />

      <section className="space-y-5">
        <SalesRepTerritoryTable salesRepChanges={salesRepChanges} />
        <DoctorAssignmentTable assignments={assignments} sessionId={sessionId} />
        <HCPReassignmentCard hcpReassignment={hcpReassignment} />
      </section>

      <TerritoryMap mapData={map_data} />

      <ChatPanel
        messages={chatMessages}
        loading={isChatLoading}
        error={chatError}
        onSend={sendChat}
        disabled={!sessionId}
      />
      <CompletionStatusBanner
        message={completionMessage}
        onExport={handleExport}
        exporting={isExporting}
      />

      <AcceptRejectBar
        accepted={Boolean(latestOptimizationResult.accepted)}
        onAccept={acceptOptimizationResult}
        onReject={handleReject}
        accepting={isAccepting}
        rejecting={isRejecting}
        disabled={!sessionId}
        error={decisionError?.message || (typeof decisionError === "string" ? decisionError : null)}
      />
    </div>
  );
}
