import DataTable from "../DataTable";
import EmptyState from "../EmptyState";
import { Table2 } from "lucide-react";

function flattenRow(row) {
  if (!row || typeof row !== "object") return { value: String(row ?? "") };
  return row;
}

const PREFERRED_COLUMNS = [
  "hcp_id",
  "specialty",
  "previous_rep",
  "new_rep",
  "new_rep_medicine_type",
  "medicine_matched",
  "rx_potential",
  "workload",
  "travel_after",
  "reason",
];

function inferColumns(rows) {
  const present = new Set();
  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (key !== "raw") present.add(key);
    });
  });
  const keys = [
    ...PREFERRED_COLUMNS.filter((key) => present.has(key)),
    ...[...present].filter((key) => !PREFERRED_COLUMNS.includes(key)),
  ].slice(0, 10);
  return keys.map((key) => ({
    key,
    header: key.replace(/_/g, " "),
    render: (row) => {
      const value = row[key];
      if (value == null) return "—";
      if (typeof value === "boolean") return value ? "Yes" : "No";
      if (typeof value === "object") return JSON.stringify(value);
      return String(value);
    },
  }));
}

export default function AssignmentTable({ assignments = [], title = "Assignments", description }) {
  const rows = (assignments || []).map(flattenRow);

  if (!rows.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">{title}</h3>
        <EmptyState
          icon={Table2}
          title="No assignment rows"
          description="The optimization response did not include assignment records."
        />
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">{title}</h3>
          {description && <p className="text-[12px] text-ink-500 mt-0.5">{description}</p>}
        </div>
        <span className="text-[11px] font-semibold text-ink-600 bg-surface px-2.5 py-1 rounded-md border border-border">
          {rows.length} rows
        </span>
      </div>
      <DataTable columns={inferColumns(rows)} rows={rows} dense />
    </div>
  );
}
