import { useMemo, useState } from "react";
import { Bell, CheckSquare, Loader2, Mail, Square } from "lucide-react";
import { notifyRepresentatives } from "../../services/notifyService";
import { formatApiError } from "../../services/apiClient";
import ErrorAlert from "../ErrorAlert";

function pick(row, ...keys) {
  for (const key of keys) {
    if (row?.[key] !== undefined && row?.[key] !== null && row[key] !== "") return row[key];
  }
  return "";
}

function groupReps(assignments) {
  const map = new Map();
  (assignments || []).forEach((row) => {
    const repId = String(pick(row, "new_rep", "newRep") || "");
    if (!repId) return;
    if (!map.has(repId)) {
      map.set(repId, {
        repId,
        repName: pick(row, "new_rep_name", "newRepName") || repId,
        email: pick(row, "new_rep_email", "newRepEmail") || "",
        doctors: 0,
      });
    }
    const item = map.get(repId);
    item.doctors += 1;
    if (!item.email) item.email = pick(row, "new_rep_email", "newRepEmail") || "";
    if (item.repName === repId) item.repName = pick(row, "new_rep_name", "newRepName") || repId;
  });
  return [...map.values()].sort((a, b) => a.repId.localeCompare(b.repId, undefined, { numeric: true }));
}

export default function RepNotifyPanel({ assignments = [], sessionId }) {
  const reps = useMemo(() => groupReps(assignments), [assignments]);
  const [selected, setSelected] = useState(() => new Set());
  const [busyId, setBusyId] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const allSelected = reps.length > 0 && reps.every((rep) => selected.has(rep.repId));
  const selectedIds = reps.filter((rep) => selected.has(rep.repId)).map((rep) => rep.repId);

  const toggle = (repId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(repId)) next.delete(repId);
      else next.add(repId);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(reps.map((rep) => rep.repId)));
  };

  const send = async (repIds) => {
    if (!repIds.length) return;
    setError(null);
    setSuccess("");
    try {
      const result = await notifyRepresentatives(sessionId, repIds);
      const skipped = result.skipped_count || (result.skipped || []).length || 0;
      setSuccess(
        skipped
          ? `Notified ${result.sent_count} representative${result.sent_count === 1 ? "" : "s"}. ${skipped} skipped.`
          : `Notified ${result.sent_count} representative${result.sent_count === 1 ? "" : "s"}.`
      );
    } catch (err) {
      setError(formatApiError(err));
    }
  };

  const notifyOne = async (repId) => {
    setBusyId(repId);
    try {
      await send([repId]);
    } finally {
      setBusyId("");
    }
  };

  const notifySelected = async () => {
    setBulkBusy(true);
    try {
      await send(selectedIds);
    } finally {
      setBulkBusy(false);
    }
  };

  if (!reps.length) return null;

  const busy = bulkBusy || Boolean(busyId);

  return (
    <div className="mb-4 border border-border rounded-xl overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3 bg-surface border-b border-border">
        <div>
          <h4 className="text-[13px] font-bold text-ink-900">Notify representatives</h4>
          <p className="text-[12px] text-ink-500 mt-0.5">
            Select reps and email each one their assigned doctors (Doc ID, name, phone, specialty).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-semibold border border-border bg-card hover:bg-surface cursor-pointer"
          >
            {allSelected ? <CheckSquare size={13} /> : <Square size={13} />}
            {allSelected ? "Clear all" : "Select all"}
          </button>
          <button
            type="button"
            onClick={notifySelected}
            disabled={busy || !selectedIds.length || !sessionId}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-semibold text-white bg-accent-blue hover:bg-accent-blue-dark cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {bulkBusy ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
            Notify selected ({selectedIds.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 pt-3">
          <ErrorAlert error={error} />
        </div>
      )}
      {success && (
        <p className="px-4 pt-3 text-[12.5px] font-medium text-emerald-700">{success}</p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-[13px] text-left min-w-[640px]">
          <thead className="bg-card border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-2.5 w-10">
                <button type="button" onClick={toggleAll} className="cursor-pointer">
                  {allSelected ? <CheckSquare size={14} className="text-accent-blue" /> : <Square size={14} className="text-ink-400" />}
                </button>
              </th>
              <th className="px-4 py-2.5">Rep ID</th>
              <th className="px-4 py-2.5">Rep Name</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5 text-right">Doctors</th>
              <th className="px-4 py-2.5 text-right">Get notified</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {reps.map((rep) => (
              <tr key={rep.repId} className="hover:bg-surface/60">
                <td className="px-4 py-2.5">
                  <button type="button" onClick={() => toggle(rep.repId)} className="cursor-pointer">
                    {selected.has(rep.repId) ? (
                      <CheckSquare size={14} className="text-accent-blue" />
                    ) : (
                      <Square size={14} className="text-ink-400" />
                    )}
                  </button>
                </td>
                <td className="px-4 py-2.5 font-mono-num font-semibold text-ink-900">{rep.repId}</td>
                <td className="px-4 py-2.5 text-ink-800">{rep.repName}</td>
                <td className="px-4 py-2.5 text-ink-600">{rep.email || "—"}</td>
                <td className="px-4 py-2.5 text-right font-mono-num">{rep.doctors}</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => notifyOne(rep.repId)}
                    disabled={busy || !sessionId}
                    className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-accent-blue bg-accent-blue/5 hover:bg-accent-blue/10 border border-accent-blue/20 px-2.5 py-1.5 rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {busyId === rep.repId ? <Loader2 size={12} className="animate-spin" /> : <Bell size={12} />}
                    Get notified
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
