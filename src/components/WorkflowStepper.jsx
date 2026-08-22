import { useNavigate, useLocation } from "react-router-dom";
import { Check } from "lucide-react";
import { WORKFLOW_STAGES, useWorkflow } from "../context/WorkflowContext";

export default function WorkflowStepper() {
  const navigate = useNavigate();
  const location = useLocation();
  const { completedStages } = useWorkflow();

  const currentIndex = WORKFLOW_STAGES.findIndex((s) => s.path === location.pathname);

  return (
    <div className="bg-white border border-border rounded-xl px-5 py-4 mb-6 overflow-x-auto">
      <div className="flex items-center min-w-max">
        {WORKFLOW_STAGES.map((stage, idx) => {
          const isDone = completedStages.includes(stage.key);
          const isCurrent = idx === currentIndex;
          const isClickable = isDone || isCurrent || idx === 0;

          return (
            <div key={stage.key} className="flex items-center">
              <button
                onClick={() => isClickable && navigate(stage.path)}
                disabled={!isClickable}
                className={`flex flex-col items-center gap-1.5 group ${isClickable ? "cursor-pointer" : "cursor-not-allowed"}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold border-2 transition-colors ${
                    isCurrent
                      ? "bg-accent-blue border-accent-blue text-white"
                      : isDone
                      ? "bg-accent-teal/15 border-accent-teal text-accent-teal-dark"
                      : "bg-white border-border text-ink-400"
                  }`}
                >
                  {isDone && !isCurrent ? <Check size={15} strokeWidth={2.5} /> : idx + 1}
                </div>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap ${
                    isCurrent ? "text-ink-900" : isDone ? "text-ink-700" : "text-ink-400"
                  }`}
                >
                  {stage.label}
                </span>
              </button>

              {idx < WORKFLOW_STAGES.length - 1 && (
                <div
                  className={`h-[2px] w-10 sm:w-14 mx-1.5 mb-5 rounded ${
                    isDone ? "bg-accent-teal" : "bg-border"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
