import { useState } from "react";
import { Lock, Unlock, Loader2, ShieldCheck } from "lucide-react";
import ErrorAlert from "../ErrorAlert";
import EmptyState from "../EmptyState";

export default function LockAssignments({
  lockedHcps = [],
  isLocking,
  error,
  onLock,
  onUnlock,
  disabled,
}) {
  const [hcpId, setHcpId] = useState("");
  const [repId, setRepId] = useState("");

  const handleLock = async (e) => {
    e.preventDefault();
    if (!hcpId.trim() || isLocking || disabled) return;
    try {
      await onLock(hcpId.trim(), repId.trim());
      setHcpId("");
      setRepId("");
    } catch {
      /* lockError is rendered below */
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-start gap-3 mb-5">
        <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
          5
        </span>
        <div>
          <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
            Lock Optional HCP Assignments
          </h3>
          <p className="text-[12.5px] text-ink-500 mt-0.5">
            Keep selected HCP-to-rep relationships fixed during MILP optimization. This step is optional.
          </p>
        </div>
      </div>

      <form onSubmit={handleLock} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
        <input
          value={hcpId}
          onChange={(e) => setHcpId(e.target.value)}
          disabled={disabled || isLocking}
          placeholder="HCP ID"
          className="sm:col-span-5 bg-surface border border-border rounded-lg px-3 py-2.5 text-[13px] focus:outline-none focus:border-accent-blue disabled:opacity-60"
        />
        <input
          value={repId}
          onChange={(e) => setRepId(e.target.value)}
          disabled={disabled || isLocking}
          placeholder="Rep ID (optional)"
          className="sm:col-span-4 bg-surface border border-border rounded-lg px-3 py-2.5 text-[13px] focus:outline-none focus:border-accent-blue disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || isLocking || !hcpId.trim()}
          className={`sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold ${
            !disabled && !isLocking && hcpId.trim()
              ? "bg-navy-900 text-white cursor-pointer hover:bg-navy-800"
              : "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
          }`}
        >
          {isLocking ? <Loader2 size={14} className="animate-spin" /> : <Lock size={13} />}
          <span>Lock</span>
        </button>
      </form>

      {error && <ErrorAlert error={error} className="mb-4" />}

      {lockedHcps.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No locked assignments"
          description="Locked HCPs stay with their current or specified representative during optimization."
        />
      ) : (
        <div className="overflow-x-auto border border-border rounded-xl">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5">HCP ID</th>
                <th className="px-4 py-2.5">Locked Rep</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lockedHcps.map((item) => (
                <tr key={item.hcpId}>
                  <td className="px-4 py-2.5 font-mono font-semibold text-ink-900">{item.hcpId}</td>
                  <td className="px-4 py-2.5 font-mono text-ink-600">{item.repId || "Current assignment"}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onUnlock(item.hcpId)}
                      disabled={isLocking}
                      className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-danger hover:bg-danger-bg border border-danger/20 px-2.5 py-1 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <Unlock size={11} />
                      Unlock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
