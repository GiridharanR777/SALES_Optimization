import { useEffect, useState } from "react";
import { Database, Users, Building2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import ErrorAlert from "../components/ErrorAlert";
import { listUploadHcps, listUploadReps, listUploads } from "../services/authService";
import { formatApiError } from "../services/apiClient";
import { useWorkflow } from "../context/WorkflowContext";
import { useAuth } from "../context/AuthContext";

export default function Datasets() {
  const { restoreDataset } = useWorkflow();
  const { user } = useAuth();
  const [uploads, setUploads] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [hcps, setHcps] = useState([]);
  const [reps, setReps] = useState([]);
  const [previewError, setPreviewError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const rows = await listUploads();
        if (!cancelled) {
          setUploads(rows);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(formatApiError(err));
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function openUpload(upload) {
    setSelected(upload);
    setPreviewError(null);
    try {
      const [hcpRows, repRows] = await Promise.all([
        listUploadHcps(upload.id, 50),
        listUploadReps(upload.id, 50),
      ]);
      setHcps(hcpRows);
      setReps(repRows);
    } catch (err) {
      setPreviewError(formatApiError(err));
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Uploaded Datasets"
        description={`Your data lives in a private Neon schema for ${user?.email || "this account"} only${user?.data_schema ? ` (${user.data_schema})` : ""}. Other users cannot see or mix these rows.`}
      />

      {error && <ErrorAlert error={error} />}

      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        {loading ? (
          <p className="text-[13px] text-ink-500">Loading datasets...</p>
        ) : uploads.length === 0 ? (
          <EmptyState
            icon={Database}
            title="No datasets stored yet"
            description="Upload HCP and representative files from New Optimization. Rows are saved to Neon automatically."
          />
        ) : (
          <div className="overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-[13px] text-left min-w-[720px]">
              <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3">HCP file</th>
                  <th className="px-4 py-3">Rep file</th>
                  <th className="px-4 py-3 text-center">Doctors</th>
                  <th className="px-4 py-3 text-center">Reps</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {uploads.map((row) => (
                  <tr key={row.id} className="hover:bg-surface/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{row.user_email || user?.email || "—"}</p>
                      {row.is_current && (
                        <span className="text-[10.5px] font-semibold text-emerald-700">Current</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-700">
                      {row.created_at ? new Date(row.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink-900">{row.hcp_filename || "—"}</td>
                    <td className="px-4 py-3 font-medium text-ink-900">{row.rep_filename || "—"}</td>
                    <td className="px-4 py-3 text-center font-mono-num">{row.hcp_count}</td>
                    <td className="px-4 py-3 text-center font-mono-num">{row.rep_count}</td>
                    <td className="px-4 py-3 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => openUpload(row)}
                        className="text-[12px] font-semibold text-accent-blue hover:underline"
                      >
                        View rows
                      </button>
                      <button
                        type="button"
                        onClick={() => restoreDataset(row.id)}
                        className="text-[12px] font-semibold text-ink-700 hover:underline"
                      >
                        Use in optimizer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {previewError && (
            <div className="lg:col-span-2">
              <ErrorAlert error={previewError} />
            </div>
          )}
          <PreviewTable
            icon={Users}
            title={`Doctors (first ${hcps.length})`}
            rows={hcps}
            columns={["hcp_id", "hcp_name", "phone", "city", "region", "specialty", "workload", "rx_potential", "current_rep"]}
          />
          <PreviewTable
            icon={Building2}
            title={`Representatives (first ${reps.length})`}
            rows={reps}
            columns={["rep_id", "rep_name", "email", "city", "region", "capacity", "medicine_type", "medicine"]}
          />
        </div>
      )}
    </div>
  );
}

function PreviewTable({ icon: Icon, title, rows, columns }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 shadow-xs">
      <div className="flex items-center gap-2 mb-3">
        <Icon size={15} className="text-accent-blue" />
        <h3 className="text-[14px] font-bold text-ink-900">{title}</h3>
      </div>
      <div className="overflow-x-auto border border-border rounded-xl max-h-80">
        <table className="w-full text-[12px] text-left">
          <thead className="bg-surface border-b border-border text-[10.5px] font-semibold text-ink-500 uppercase tracking-wider sticky top-0">
            <tr>
              {columns.map((col) => (
                <th key={col} className="px-3 py-2 whitespace-nowrap">
                  {col.replace(/_/g, " ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, index) => (
              <tr key={index}>
                {columns.map((col) => (
                  <td key={col} className="px-3 py-2 whitespace-nowrap text-ink-700">
                    {row[col] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
