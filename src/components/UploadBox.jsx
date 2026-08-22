import { useState, useRef } from "react";
import { UploadCloud, FileSpreadsheet, Loader2 } from "lucide-react";

export default function UploadBox({ onUploadStart, onUploadComplete }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState(null);
  const inputRef = useRef(null);

  function handleFiles(files) {
    if (!files || files.length === 0 || uploading) return;
    const file = files[0];
    setFileName(file.name);
    setUploading(true);
    onUploadStart?.(file.name);

    // Simulate file read + validation delay (no server upload).
    setTimeout(() => {
      setUploading(false);
      onUploadComplete?.({
        fileName: file.name,
        recordCount: 1250,
        columns: 10,
        source: "file",
        fileSize: file.size,
      });
    }, 900);
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
      onClick={() => !uploading && inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl px-6 py-10 flex flex-col items-center justify-center text-center transition-colors ${
        uploading ? "cursor-wait opacity-80" : "cursor-pointer"
      } ${
        dragging ? "border-accent-blue bg-accent-blue/5" : "border-border bg-surface/60 hover:bg-surface"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="w-11 h-11 rounded-full bg-accent-blue/10 flex items-center justify-center mb-3">
        {uploading ? (
          <Loader2 size={20} className="text-accent-blue animate-spin" />
        ) : (
          <UploadCloud size={20} className="text-accent-blue" />
        )}
      </div>
      <p className="text-[14px] font-semibold text-ink-900">
        {uploading ? "Processing file..." : "Drag and drop your CSV file here"}
      </p>
      <p className="text-[12.5px] text-ink-500 mt-1">
        {uploading ? "Validating columns and record count" : "or click to browse — CSV, XLSX supported"}
      </p>

      {fileName && (
        <div className="mt-4 flex items-center gap-2 bg-white border border-border rounded-md px-3 py-1.5">
          <FileSpreadsheet size={14} className="text-accent-teal-dark" />
          <span className="text-[12.5px] text-ink-700">{fileName}</span>
          {uploading && <Loader2 size={12} className="text-accent-blue animate-spin ml-1" />}
        </div>
      )}
    </div>
  );
}
