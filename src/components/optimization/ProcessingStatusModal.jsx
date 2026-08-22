import { CheckCircle2, Loader2, Cpu, ShieldCheck } from "lucide-react";
import { BACKEND_PROCESSING_STAGES } from "../../services/optimizationService";

export default function ProcessingStatusModal({ progress, city, region }) {
  const { stageIndex = 0, currentStage, completedStages = [], percent = 0 } = progress || {};

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-xl">
        {/* Header */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-xl bg-accent-blue/10 text-accent-blue mx-auto flex items-center justify-center mb-3">
            <Cpu size={24} className="animate-pulse" />
          </div>
          <h2 className="text-[18px] sm:text-[19px] font-bold text-ink-900 tracking-tight">
            Optimization in Progress
          </h2>
          <p className="text-[12.5px] text-ink-500 mt-1 max-w-md mx-auto">
            Analyzing commercial workload and calculating balanced territory assignments for{" "}
            <span className="font-semibold text-ink-800">{city} → {region}</span>.
          </p>
        </div>

        {/* Global Progress Bar */}
        <div className="mb-5">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-700 mb-1.5 font-mono-num">
            <span>Automated Optimization Pipeline</span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 w-full bg-surface-alt rounded-full overflow-hidden border border-border">
            <div
              className="h-full bg-accent-blue rounded-full transition-all duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Pipeline Stage Indicators */}
        <div className="bg-surface border border-border rounded-xl p-3 mb-5 space-y-1.5 max-h-[280px] overflow-y-auto">
          {BACKEND_PROCESSING_STAGES.map((stage, idx) => {
            const isCompleted = completedStages.some((s) => s.key === stage.key);
            const isCurrent = currentStage?.key === stage.key && !isCompleted;
            const isPending = idx > stageIndex;

            return (
              <div
                key={stage.key}
                className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-[12.5px] transition-colors ${
                  isCompleted
                    ? "text-ink-900 font-medium"
                    : isCurrent
                    ? "bg-accent-blue/10 text-accent-blue font-semibold"
                    : "text-ink-400 opacity-60"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isCompleted ? (
                    <CheckCircle2 size={15} className="text-success shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 size={15} className="text-accent-blue animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-ink-300 flex items-center justify-center text-[10px] text-ink-400 shrink-0 font-mono">
                      {stage.id}
                    </span>
                  )}
                  <span className="truncate">{stage.label}</span>
                </div>

                <div className="text-[11px] font-mono shrink-0">
                  {isCompleted && <span className="text-success font-semibold">Done</span>}
                  {isCurrent && <span className="text-accent-blue font-semibold">Processing...</span>}
                  {isPending && <span className="text-ink-400">Queued</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-ink-500 text-center">
          <ShieldCheck size={13} className="text-accent-teal" />
          <span>Generating equitable balance and relationship continuity...</span>
        </div>
      </div>
    </div>
  );
}
