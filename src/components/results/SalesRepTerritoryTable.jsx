import { CheckCircle2, Users } from "lucide-react";
import EmptyState from "../EmptyState";

export default function SalesRepTerritoryTable({ salesRepChanges = [] }) {
  if (!salesRepChanges.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">Sales Rep Territory Changes</h3>
        <EmptyState
          icon={Users}
          title="No representative comparison"
          description="The optimization response did not include rep_comparison rows."
        />
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">
            Sales Rep Territory Changes
          </h3>
          <p className="text-[12px] text-ink-500 mt-0.5">
            Individual representative workload index, prescriber account count, and travel time adjustments
          </p>
        </div>
        <span className="text-[11px] font-semibold text-ink-600 bg-surface px-2.5 py-1 rounded-md border border-border self-start sm:self-center">
          {salesRepChanges.length} Active Representatives
        </span>
      </div>

      <div className="overflow-x-auto border border-border rounded-xl">
        <table className="w-full text-[13px] text-left min-w-[650px]">
          <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Sales Representative</th>
              <th className="px-4 py-3 text-center">HCPs (Before)</th>
              <th className="px-4 py-3 text-center">HCPs (After)</th>
              <th className="px-4 py-3 text-center">Workload (Before)</th>
              <th className="px-4 py-3 text-center">Workload (After)</th>
              <th className="px-4 py-3 text-center">Travel (Before)</th>
              <th className="px-4 py-3 text-center">Travel (After)</th>
              <th className="px-4 py-3 text-right">Alignment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {salesRepChanges.map((rep) => {
              const hcpDiff = rep.hcpsAfter - rep.hcpsBefore;

              return (
                <tr key={rep.repId} className="hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-navy-900 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {rep.repId.slice(-2)}
                      </div>
                      <div>
                        <p className="font-bold text-ink-900 leading-none">{rep.repId}</p>
                        <p className="text-[11px] text-ink-500 mt-0.5">{rep.repName}</p>
                        {rep.medicineType && rep.medicineType !== "—" && (
                          <p className="text-[11px] text-accent-blue mt-0.5">{rep.medicineType}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* HCPs Before & After */}
                  <td className="px-4 py-3 text-center font-mono-num text-ink-600 font-medium">
                    {rep.hcpsBefore}
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-bold text-ink-900">
                    <div className="inline-flex items-center gap-1">
                      <span>{rep.hcpsAfter}</span>
                      {hcpDiff !== 0 && (
                        <span
                          className={`text-[10px] font-bold ${
                            hcpDiff > 0 ? "text-accent-blue" : "text-amber-700"
                          }`}
                        >
                          ({hcpDiff > 0 ? `+${hcpDiff}` : hcpDiff})
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Workload Before & After */}
                  <td className="px-4 py-3 text-center font-mono-num text-ink-600 font-medium">
                    {rep.workloadBefore}
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-bold text-ink-900">
                    <span className="bg-surface px-2 py-0.5 rounded text-accent-blue-dark border border-border">
                      {rep.workloadAfter}
                    </span>
                  </td>

                  {/* Travel Before & After */}
                  <td className="px-4 py-3 text-center font-mono-num text-ink-600 font-medium">
                    {rep.travelBefore}
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-bold text-emerald-700">
                    {rep.travelAfter}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      <CheckCircle2 size={11} /> Balanced
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
