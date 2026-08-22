import { useState } from "react";
import { Sparkles, Loader2, MessageSquareText } from "lucide-react";
import ErrorAlert from "../ErrorAlert";

export default function PromptIntent({
  prompt,
  onPromptChange,
  explanation,
  isExtracting,
  error,
  onExtract,
  disabled,
}) {
  const [localError, setLocalError] = useState("");

  const handleExtract = async () => {
    if (!prompt?.trim()) {
      setLocalError("Enter a natural language prompt before extracting intent.");
      return;
    }
    setLocalError("");
    try {
      await onExtract();
    } catch {
      /* surfaced via error prop */
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-start gap-3 mb-5">
        <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
          3
        </span>
        <div>
          <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
            Natural Language Prompt
          </h3>
          <p className="text-[12.5px] text-ink-500 mt-0.5">
            Describe the business goal. AI intent extraction will autofill optimization parameters.
          </p>
        </div>
      </div>

      <textarea
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        disabled={disabled || isExtracting}
        rows={4}
        placeholder="Example: Balance workload across reps in this region, keep reassignments under 20%, and do not overload high-potential territories."
        className="w-full bg-surface border border-border rounded-xl px-3.5 py-3 text-[13px] text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-accent-blue resize-y min-h-[96px] disabled:opacity-60"
      />

      {(localError || error) && (
        <ErrorAlert error={error || localError} className="mt-3" />
      )}

      {explanation && (
        <div className="mt-3 bg-accent-blue/5 border border-accent-blue/20 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 text-accent-blue mb-1">
            <MessageSquareText size={13} />
            <span className="text-[11.5px] font-bold uppercase tracking-wide">Intent explanation</span>
          </div>
          <p className="text-[12.5px] text-ink-700 leading-relaxed">{explanation}</p>
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={handleExtract}
          disabled={disabled || isExtracting || !prompt?.trim()}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors ${
            !disabled && !isExtracting && prompt?.trim()
              ? "bg-accent-blue hover:bg-accent-blue-dark text-white cursor-pointer"
              : "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
          }`}
        >
          {isExtracting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          <span>{isExtracting ? "Extracting intent..." : "Extract AI Intent"}</span>
        </button>
      </div>
    </div>
  );
}
