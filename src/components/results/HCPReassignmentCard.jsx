import { useState } from "react";
import { ShieldCheck, UserCheck, ChevronDown, ChevronUp, Stethoscope } from "lucide-react";

export default function HCPReassignmentCard({ hcpReassignment }) {
  const [expanded, setExpanded] = useState(false);

  if (!hcpReassignment) return null;

  const {
    reassignedCount = 11,
    totalHCPs = 51,
    relationshipContinuity = 78.4,
    continuityPreservedCount = 40,
    sampleReassignments = [],
  } = hcpReassignment;

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">
            HCP Assignment &amp; Relationship Continuity
          </h3>
          <p className="text-[12px] text-ink-500 mt-0.5">
            Territory structure optimized with minimal disruption to established healthcare professional relationships
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            <ShieldCheck size={13} className="text-emerald-600" />
            {relationshipContinuity}% Relationship Continuity
          </span>
        </div>
      </div>

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-5">
        <div className="bg-surface border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              Continuity Preserved
            </p>
            <p className="text-[17px] font-bold text-ink-900 font-mono-num">
              {continuityPreservedCount}{" "}
              <span className="text-[12px] font-normal text-ink-500">
                of {totalHCPs} HCPs ({relationshipContinuity}%)
              </span>
            </p>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent-blue/10 text-accent-blue flex items-center justify-center shrink-0">
            <UserCheck size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              HCPs Reassigned
            </p>
            <p className="text-[17px] font-bold text-ink-900 font-mono-num">
              {reassignedCount}{" "}
              <span className="text-[12px] font-normal text-ink-500">
                HCPs ({(100 - relationshipContinuity).toFixed(1)}%)
              </span>
            </p>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
            <Stethoscope size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              Disruption Impact
            </p>
            <p className="text-[13.5px] font-bold text-emerald-700">
              Low / Controlled
            </p>
            <p className="text-[10.5px] text-ink-400">Within commercial threshold (&lt;25%)</p>
          </div>
        </div>
      </div>

      {/* Continuity Progress Bar */}
      <div className="bg-surface border border-border rounded-xl p-3.5 mb-4">
        <div className="flex items-center justify-between text-[11.5px] font-semibold mb-1.5 font-mono-num">
          <span className="text-ink-700">Preserved Accounts vs Reassignments</span>
          <span className="text-emerald-700">
            {continuityPreservedCount} Preserved • {reassignedCount} Reassigned
          </span>
        </div>
        <div className="h-2 w-full bg-border rounded-full overflow-hidden flex">
          <div
            style={{ width: `${relationshipContinuity}%` }}
            className="bg-emerald-600 h-full transition-all duration-300"
            title={`Preserved Accounts: ${relationshipContinuity}%`}
          />
          <div
            style={{ width: `${100 - relationshipContinuity}%` }}
            className="bg-accent-blue h-full transition-all duration-300"
            title={`Reassigned Accounts: ${(100 - relationshipContinuity).toFixed(1)}%`}
          />
        </div>
      </div>

      {/* Reassignments Toggleable Table */}
      {sampleReassignments.length > 0 && (
        <div className="border border-border rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="w-full bg-surface hover:bg-surface-alt/70 px-4 py-2.5 flex items-center justify-between text-[12px] font-semibold text-ink-700 transition-colors cursor-pointer"
          >
            <span>
              {expanded ? "Hide" : "Show"} Detailed HCP Reassignment Sample ({sampleReassignments.length} items)
            </span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {expanded && (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px] text-left">
                <thead className="bg-surface-alt border-b border-border text-[10.5px] font-semibold text-ink-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">HCP Name / ID</th>
                    <th className="px-4 py-2.5">Specialty</th>
                    <th className="px-4 py-2.5">Previous Rep</th>
                    <th className="px-4 py-2.5">New Rep</th>
                    <th className="px-4 py-2.5">Rx Potential</th>
                    <th className="px-4 py-2.5">Reassignment Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sampleReassignments.map((item) => (
                    <tr key={item.hcpId} className="hover:bg-surface/50">
                      <td className="px-4 py-2.5">
                        <p className="font-bold text-ink-900 leading-tight">{item.hcpName}</p>
                        <p className="text-[10px] text-ink-400 font-mono">{item.hcpId}</p>
                      </td>
                      <td className="px-4 py-2.5 text-ink-700">{item.specialty}</td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-ink-500 bg-surface px-1.5 py-0.5 rounded border border-border">
                          {item.previousRep}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-accent-blue font-bold bg-accent-blue/10 px-1.5 py-0.5 rounded border border-accent-blue/20">
                          {item.newRep}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono-num text-ink-800 font-semibold">
                        {item.rxPotential}
                      </td>
                      <td className="px-4 py-2.5 text-ink-600 text-[11px]">{item.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
