import { CheckCircle2, Download, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function CompletionStatusBanner({ message, onExport, exporting = false }) {
  const {
    title = "Optimization Completed Successfully",
    description = "Territory workload and travel were improved with minimal disruption to existing HCP relationships.",
  } = message || {};

  return (
    <div className="bg-surface border border-emerald-300/60 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
          <CheckCircle2 size={20} strokeWidth={2.2} />
        </div>
        <div>
          <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
            {title}
          </h3>
          <p className="text-[12px] text-ink-600 mt-1 max-w-xl">
            {description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-700 bg-card hover:bg-surface border border-border px-3.5 py-2 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={13} />
          <span>{exporting ? "Exporting..." : "Export Excel"}</span>
        </button>

        <Link
          to="/new-optimization"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white bg-accent-blue hover:bg-accent-blue-dark px-3.5 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
        >
          <Sparkles size={13} />
          <span>New Optimization</span>
        </Link>
      </div>
    </div>
  );
}
