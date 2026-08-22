import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Database, ArrowRight, AlertTriangle, FileSpreadsheet, Loader2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import UploadBox from "../components/UploadBox";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import Tooltip from "../components/Tooltip";
import { useWorkflow } from "../context/WorkflowContext";
import { HCP_DATA, DATASET_COLUMNS } from "../data/mockData";

export default function DataUpload() {
  const navigate = useNavigate();
  const { datasetLoaded, loadDataset, demoDataset, uploadMetadata, setUploadMetadata } = useWorkflow();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function handleUploadStart() {
    setError("");
    setUploading(true);
    setUploadMetadata({ status: "uploading" });
  }

  function handleUploadComplete(meta) {
    setUploading(false);
    loadDataset({
      fileName: meta.fileName,
      recordCount: meta.recordCount,
      columnCount: meta.columns,
      source: meta.source,
      fileSize: meta.fileSize,
    });
  }

  function loadDemoDataset() {
    setError("");
    setUploading(true);
    setUploadMetadata({ status: "uploading" });
    setTimeout(() => {
      setUploading(false);
      loadDataset({
        fileName: demoDataset.fileName,
        recordCount: demoDataset.recordCount,
        columnCount: demoDataset.columns.length,
        source: "demo",
      });
    }, 700);
  }

  function handleContinue() {
    if (!datasetLoaded) {
      setError("Please upload or load a dataset first.");
      return;
    }
    navigate("/preprocessing");
  }

  const preview = HCP_DATA.slice(0, 8);
  const meta = uploadMetadata;

  return (
    <div>
      <PageHeader
        title="Upload HCP & Territory Data"
        description="Upload the HCP location, workload, and territory assignment data required for K-Means clustering and MILP optimization."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-[14px] font-semibold text-ink-900">Upload File</h3>
            <Tooltip text="Select a CSV file containing HCP records with location, workload, and Rx potential fields. Files are processed locally in this demo." />
          </div>
          <UploadBox onUploadStart={handleUploadStart} onUploadComplete={handleUploadComplete} />
          <p className="text-[11.5px] text-ink-400 mt-3">
            Accepted formats: CSV, XLSX. Frontend simulation only — no data is sent to a server.
          </p>
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 flex flex-col">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-1">Or use sample data</h3>
          <p className="text-[12.5px] text-ink-500 mb-4 flex-1">
            Load a realistic demo dataset of 1,250 HCP records spanning 5 regions to explore the full optimization workflow.
          </p>
          <button
            onClick={loadDemoDataset}
            disabled={uploading}
            className="inline-flex items-center justify-center gap-2 border-2 border-accent-blue text-accent-blue hover:bg-accent-blue/5 disabled:opacity-60 font-semibold text-[13.5px] px-4 py-2.5 rounded-lg transition-colors"
          >
            <Database size={15} />
            Use Demo Dataset
          </button>
        </div>
      </div>

      {(uploading || meta?.status === "uploading") && (
        <div className="flex items-center gap-3 bg-accent-blue/5 border border-accent-blue/20 rounded-xl px-4 py-3 mb-6">
          <Loader2 size={18} className="text-accent-blue animate-spin shrink-0" />
          <div>
            <p className="text-[13px] font-medium text-ink-900">Uploading and validating dataset...</p>
            <p className="text-[12px] text-ink-500">Checking file format, column headers, and record count</p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-danger-bg text-danger rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      {datasetLoaded && meta && (
        <>
          <div className="bg-card border border-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-ink-900">Upload Summary</h3>
              <StatusBadge label="Upload Complete" tone="success" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetaItem icon={FileSpreadsheet} label="Filename" value={meta.fileName} />
              <MetaItem label="Records" value={meta.recordCount?.toLocaleString()} />
              <MetaItem label="Columns" value={meta.columnCount ?? DATASET_COLUMNS.length} />
              <MetaItem label="Source" value={meta.source === "demo" ? "Demo Dataset" : "User Upload"} />
            </div>
            <div className="mt-4 flex items-center gap-2 bg-success-bg text-success rounded-lg px-3 py-2.5">
              <CheckCircle2 size={16} />
              <span className="text-[13px] font-medium">Dataset validated and ready for preprocessing</span>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-semibold text-ink-900">Column Schema</h3>
                <p className="text-[12px] text-ink-500 mt-0.5">{DATASET_COLUMNS.length} fields detected</p>
              </div>
            </div>
            <DataTable
              columns={[
                { key: "name", header: "Column" },
                { key: "type", header: "Type" },
                { key: "required", header: "Required", render: (r) => (
                  <StatusBadge label={r.required ? "Required" : "Optional"} tone={r.required ? "info" : "neutral"} />
                )},
              ]}
              rows={DATASET_COLUMNS}
              dense
            />
          </div>

          <div className="bg-card border border-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14px] font-semibold text-ink-900">Data Preview</h3>
                <p className="text-[12px] text-ink-500 mt-0.5">First 8 of {HCP_DATA.length.toLocaleString()} records</p>
              </div>
            </div>
            <DataTable
              columns={[
                { key: "id", header: "HCP ID" },
                { key: "name", header: "HCP Name" },
                { key: "lat", header: "Latitude", render: (r) => r.lat ?? "—" },
                { key: "lng", header: "Longitude", render: (r) => r.lng ?? "—" },
                { key: "region", header: "Region" },
                { key: "rxPotential", header: "Rx Potential", render: (r) => r.rxPotential ?? "—" },
                { key: "currentRep", header: "Current Rep" },
                { key: "workload", header: "Workload" },
                { key: "travelTime", header: "Travel (min)" },
              ]}
              rows={preview}
            />
          </div>
        </>
      )}

      {!datasetLoaded && !uploading && (
        <EmptyState
          icon={FileSpreadsheet}
          title="No dataset loaded"
          description="Upload a CSV file or load the demo dataset to preview HCP records and continue to preprocessing."
        />
      )}

      <div className="flex justify-end mt-6">
        <button
          onClick={handleContinue}
          disabled={!datasetLoaded}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Continue to Data Preprocessing
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="bg-surface/60 rounded-lg px-3 py-2.5">
      <div className="flex items-center gap-1.5 mb-1">
        {Icon && <Icon size={13} className="text-ink-400" />}
        <span className="text-[11px] font-medium text-ink-500 uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-[14px] font-semibold text-ink-900 truncate">{value}</p>
    </div>
  );
}
