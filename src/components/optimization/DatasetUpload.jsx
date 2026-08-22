import { useState, useRef } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Trash2,
  RefreshCw,
  AlertCircle,
  Building,
  Users,
  MapPin,
  KeyRound,
} from "lucide-react";

function FileDropzone({
  label,
  description,
  file,
  disabled,
  onFile,
  inputRef,
  accept = ".csv,.xlsx,.xls",
}) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) onFile(e.dataTransfer.files[0]);
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 min-h-[170px] ${
        dragActive
          ? "border-accent-blue bg-accent-blue/5 scale-[0.99]"
          : "border-border bg-surface hover:bg-surface-alt/70 hover:border-ink-400"
      } ${disabled ? "opacity-60 pointer-events-none" : ""}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => {
          if (e.target.files?.[0]) onFile(e.target.files[0]);
        }}
        className="hidden"
      />
      <div className="w-9 h-9 rounded-xl bg-accent-blue/10 flex items-center justify-center text-accent-blue mb-2">
        <UploadCloud size={18} />
      </div>
      <p className="text-[13px] font-bold text-ink-900">{label}</p>
      <p className="text-[11.5px] text-ink-500 mt-1 max-w-[220px]">{description}</p>
      {file && (
        <p className="mt-2 text-[11px] font-semibold text-accent-blue truncate max-w-full px-2">
          {file.name}
        </p>
      )}
    </div>
  );
}

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 0.1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function DatasetUpload({
  dataset,
  isUploading,
  uploadError,
  onUpload,
  onRemove,
}) {
  const [hcpFile, setHcpFile] = useState(null);
  const [repFile, setRepFile] = useState(null);
  const hcpRef = useRef(null);
  const repRef = useRef(null);

  const handleSubmit = async () => {
    if (!hcpFile || !repFile || isUploading) return;
    try {
      await onUpload(hcpFile, repFile);
    } catch {
      /* uploadError is rendered by the parent */
    }
  };

  const handleReplace = () => {
    setHcpFile(null);
    setRepFile(null);
    onRemove?.();
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
            1
          </span>
          <div>
            <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
              Upload Organization Datasets
            </h3>
            <p className="text-[12.5px] text-ink-500 mt-0.5">
              Upload the HCP / doctor file and the sales representative file. Both are required. Doctor files may use
              Doctor_ID, Workload_Score, Potential_Score, Latitude, Longitude, Specialty, and Current_Rep. Rep files may
              use Rep_ID, Max_Workload, Medicine_Type, and Medicine.
            </p>
          </div>
        </div>
      </div>

      {uploadError && (
        <div className="flex items-start gap-2.5 bg-danger-bg text-danger border border-danger/20 rounded-lg p-3 mb-4 text-[12.5px]">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Upload failed</p>
            <p className="opacity-90">{uploadError}</p>
          </div>
        </div>
      )}

      {!dataset ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FileDropzone
              label="HCP Dataset"
              description="CSV or Excel with HCP IDs, location, workload, and current assignment"
              file={hcpFile}
              disabled={isUploading}
              onFile={setHcpFile}
              inputRef={hcpRef}
            />
            <FileDropzone
              label="Sales Representative Dataset"
              description="CSV or Excel with rep IDs, capacity, and territory attributes"
              file={repFile}
              disabled={isUploading}
              onFile={setRepFile}
              inputRef={repRef}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[11.5px] text-ink-400">
              Files are sent to the FastAPI backend as <span className="font-mono">hcp_file</span> and{" "}
              <span className="font-mono">rep_file</span>.
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!hcpFile || !repFile || isUploading}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors ${
                hcpFile && repFile && !isUploading
                  ? "bg-accent-blue hover:bg-accent-blue-dark text-white cursor-pointer"
                  : "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
              }`}
            >
              {isUploading ? <RefreshCw size={14} className="animate-spin" /> : <UploadCloud size={14} />}
              <span>{isUploading ? "Uploading..." : "Upload Datasets"}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-4 bg-surface rounded-xl border border-border">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <FileSpreadsheet size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-bold text-ink-900 truncate">{dataset.hcpFileName}</p>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <CheckCircle2 size={11} /> HCP
                  </span>
                </div>
                <p className="text-[11.5px] text-ink-500 mt-0.5">{formatSize(dataset.hcpFileSize)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-surface rounded-xl border border-border">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <FileSpreadsheet size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-bold text-ink-900 truncate">{dataset.repFileName}</p>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <CheckCircle2 size={11} /> Reps
                  </span>
                </div>
                <p className="text-[11.5px] text-ink-500 mt-0.5">{formatSize(dataset.repFileSize)}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleReplace}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-700 bg-card hover:bg-surface border border-border px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw size={11} />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-danger hover:bg-danger-bg border border-danger/20 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 size={11} />
              <span>Remove</span>
            </button>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider mb-2">
              Detected Dataset Structure
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-surface rounded-lg border border-border p-3">
                <div className="flex items-center gap-1.5 text-ink-500 mb-1">
                  <Users size={13} className="text-accent-blue" />
                  <span className="text-[11px] font-medium">HCPs Detected</span>
                </div>
                <p className="text-[16px] font-bold text-ink-900 font-mono-num">
                  {dataset.hcp_count?.toLocaleString() ?? "—"}
                </p>
              </div>
              <div className="bg-surface rounded-lg border border-border p-3">
                <div className="flex items-center gap-1.5 text-ink-500 mb-1">
                  <Building size={13} className="text-accent-teal" />
                  <span className="text-[11px] font-medium">Sales Reps</span>
                </div>
                <p className="text-[16px] font-bold text-ink-900 font-mono-num">
                  {dataset.rep_count?.toLocaleString() ?? "—"}
                </p>
              </div>
              <div className="bg-surface rounded-lg border border-border p-3">
                <div className="flex items-center gap-1.5 text-ink-500 mb-1">
                  <MapPin size={13} className="text-accent-blue" />
                  <span className="text-[11px] font-medium">Cities Detected</span>
                </div>
                <p className="text-[16px] font-bold text-ink-900 font-mono-num">
                  {dataset.cities?.length ?? 0}
                </p>
              </div>
              <div className="bg-surface rounded-lg border border-border p-3">
                <div className="flex items-center gap-1.5 text-ink-500 mb-1">
                  <KeyRound size={13} className="text-warning" />
                  <span className="text-[11px] font-medium">Session</span>
                </div>
                <p className="text-[12px] font-bold text-ink-900 font-mono truncate" title={dataset.session_id}>
                  {dataset.session_id || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
