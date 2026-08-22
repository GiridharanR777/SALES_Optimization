import { useMemo, useState } from "react";
import { ArrowUpDown, Download, Search, Table2 } from "lucide-react";
import EmptyState from "../EmptyState";
import RepNotifyPanel from "./RepNotifyPanel";

const PAGE_SIZE = 12;

const STATUS_STYLES = {
  Unchanged: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Reassigned: "bg-amber-50 text-amber-800 border-amber-200",
  Locked: "bg-slate-100 text-slate-800 border-slate-300",
};

const STATUS_ICON = {
  Unchanged: "🟢",
  Reassigned: "🟡",
  Locked: "🔒",
};

function pick(row, ...keys) {
  for (const key of keys) {
    if (row?.[key] !== undefined && row?.[key] !== null && row[key] !== "") return row[key];
  }
  return "";
}

function assignmentStatus(row) {
  const explicit = pick(row, "assignment_status", "assignmentStatus", "status");
  if (explicit === "Locked" || explicit === "Reassigned" || explicit === "Unchanged") return explicit;
  if (row?.locked === true) return "Locked";
  const previous = String(pick(row, "previous_rep", "previousRep", "from_rep") || "");
  const next = String(pick(row, "new_rep", "newRep", "to_rep") || "");
  if (previous && next && previous !== next) return "Reassigned";
  return "Unchanged";
}

function assignmentReason(row, status) {
  const reason = pick(row, "reason", "rationale", "explanation");
  if (reason) return reason;
  if (status === "Locked") return "Locked Assignment";
  if (status === "Reassigned") return "Workload Balance";
  return "Relationship Preserved";
}

function mapRow(row, index) {
  const status = assignmentStatus(row);
  return {
    docId: String(pick(row, "hcp_id", "hcpId", "doc_id", "docId") || `DOC-${index + 1}`),
    doctorName: pick(row, "hcp_name", "hcpName", "name") || "—",
    phone: pick(row, "phone", "hcp_phone") || "—",
    specialty: pick(row, "specialty", "speciality") || "—",
    previousRep: pick(row, "previous_rep", "previousRep", "from_rep") || "—",
    newRep: pick(row, "new_rep", "newRep", "to_rep") || "—",
    status,
    reason: assignmentReason(row, status),
  };
}

function compareValues(a, b) {
  return String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });
}

function downloadCsv(rows) {
  const header = ["Doc ID", "Doctor Name", "Doc Ph.No", "Specialty", "Previous Representative", "New Representative", "Assignment Status", "Reason"];
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [row.docId, row.doctorName, row.phone, row.specialty, row.previousRep, row.newRep, row.status, row.reason]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "representative-doctor-assignments.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function DoctorAssignmentTable({ assignments = [], sessionId }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState("docId");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const mapped = useMemo(() => (assignments || []).map(mapRow), [assignments]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const rows = term
      ? mapped.filter((row) =>
          [row.docId, row.doctorName, row.phone, row.specialty, row.previousRep, row.newRep, row.status, row.reason]
            .join(" ")
            .toLowerCase()
            .includes(term)
        )
      : mapped;
    const sorted = [...rows].sort((a, b) => {
      const delta = compareValues(a[sortKey], b[sortKey]);
      return sortDir === "asc" ? delta : -delta;
    });
    return sorted;
  }, [mapped, query, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("asc");
    setPage(1);
  };

  const columns = [
    { key: "docId", header: "Doc ID" },
    { key: "doctorName", header: "Doctor Name" },
    { key: "phone", header: "Doc Ph.No" },
    { key: "specialty", header: "Specialty" },
    { key: "previousRep", header: "Previous Representative" },
    { key: "newRep", header: "New Representative" },
    { key: "status", header: "Assignment Status" },
    { key: "reason", header: "Reason" },
  ];

  if (!mapped.length) {
    return (
      <section className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">Representative–Doctor Assignments</h3>
        <EmptyState
          icon={Table2}
          title="No assignment rows"
          description="The optimization response did not include assignment records."
        />
      </section>
    );
  }

  return (
    <section className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Representative–Doctor Assignments</h3>
          <p className="text-[12px] text-ink-500 mt-0.5">
            How each doctor’s representative changed after optimization
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <label className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search doctors, reps, status..."
              className="w-full sm:w-64 pl-8 pr-3 py-2 text-[12.5px] border border-border rounded-lg bg-surface focus:outline-none focus:border-accent-blue"
            />
          </label>
          <button
            type="button"
            onClick={() => downloadCsv(filtered)}
            className="inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold text-accent-blue bg-accent-blue/5 hover:bg-accent-blue/10 border border-accent-blue/20 px-3 py-2 rounded-lg cursor-pointer"
          >
            <Download size={13} />
            Export CSV
          </button>
        </div>
      </div>

      <RepNotifyPanel assignments={assignments} sessionId={sessionId} />

      <div className="overflow-x-auto border border-border rounded-xl">
        <table className="w-full text-[13px] text-left min-w-[980px]">
          <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-ink-900"
                  >
                    {col.header}
                    <ArrowUpDown size={11} className={sortKey === col.key ? "text-accent-blue" : "text-ink-400"} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-ink-400">
                  No rows match the current search.
                </td>
              </tr>
            )}
            {pageRows.map((row, index) => (
              <tr key={`${row.docId}-${index}`} className="hover:bg-surface/60 transition-colors">
                <td className="px-4 py-3 font-mono-num font-semibold text-ink-900">{row.docId}</td>
                <td className="px-4 py-3 text-ink-800">{row.doctorName}</td>
                <td className="px-4 py-3 font-mono-num text-ink-600">{row.phone}</td>
                <td className="px-4 py-3 text-ink-700">{row.specialty}</td>
                <td className="px-4 py-3 font-mono-num text-ink-600">{row.previousRep}</td>
                <td className="px-4 py-3 font-mono-num font-semibold text-ink-900">{row.newRep}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold border px-2.5 py-1 rounded-full ${
                      STATUS_STYLES[row.status]
                    }`}
                  >
                    <span>{STATUS_ICON[row.status]}</span>
                    {row.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink-700">{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-ink-500">
        <span>
          Showing {(currentPage - 1) * PAGE_SIZE + (pageRows.length ? 1 : 0)}–
          {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg border border-border bg-surface disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="font-semibold text-ink-700">
            {currentPage} / {pageCount}
          </span>
          <button
            type="button"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="px-3 py-1.5 rounded-lg border border-border bg-surface disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
