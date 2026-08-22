import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function AcceptRejectBar({
  accepted = false,
  onAccept,
  onReject,
  accepting = false,
  rejecting = false,
  disabled = false,
  error = null,
}) {
  if (accepted) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-ink-900 leading-tight">Optimization accepted</h3>
            <p className="text-[12.5px] text-ink-600 mt-1">
              This result is saved to your account. Run another optimization and accept it to replace this as the latest stored run.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const busy = accepting || rejecting || disabled;

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-bold text-ink-900 leading-tight">Accept or reject this optimization</h3>
          <p className="text-[12.5px] text-ink-500 mt-1 max-w-2xl">
            Accept saves this MILP result to your database. Reject discards it and keeps only your uploaded dataset metrics.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReject}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[13px] font-semibold border border-rose-200 text-rose-800 bg-rose-50 hover:bg-rose-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {rejecting ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
            <span>{rejecting ? "Rejecting..." : "Reject"}</span>
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[13px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {accepting ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
            <span>{accepting ? "Saving..." : "Accept"}</span>
          </button>
        </div>
      </div>
      {error && <p className="text-[12.5px] text-rose-700 mt-3">{error}</p>}
    </div>
  );
}
