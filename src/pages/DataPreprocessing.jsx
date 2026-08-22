import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, AlertTriangle, Sparkles, FileWarning, ShieldCheck } from "lucide-react";
import PageHeader from "../components/PageHeader";
import KPICard from "../components/KPICard";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import Tooltip from "../components/Tooltip";
import { useWorkflow } from "../context/WorkflowContext";
import { DATA_QUALITY_SUMMARY, DATA_QUALITY_CHECKS, getCleanedDataPreview } from "../data/mockData";

export default function DataPreprocessing() {
  const navigate = useNavigate();
  const { datasetLoaded, preprocessingComplete, setPreprocessingComplete } = useWorkflow();
  const [cleaning, setCleaning] = useState(false);
  const [error, setError] = useState("");

  const cleanedPreview = getCleanedDataPreview();

  function handleClean() {
    if (!datasetLoaded) {
      setError("Please load a dataset first.");
      return;
    }
    setError("");
    setCleaning(true);
    setTimeout(() => {
      setCleaning(false);
      setPreprocessingComplete(true);
    }, 1400);
  }

  function handleContinue() {
    if (!preprocessingComplete) {
      setError("Please clean and validate the data before continuing.");
      return;
    }
    navigate("/clustering");
  }

  return (
    <div>
      <PageHeader
        title="Data Preprocessing"
        description="Validate data quality, resolve missing values and duplicates, and prepare the dataset for K-Means clustering."
      />

      {!datasetLoaded && (
        <div className="flex items-center gap-2 bg-warning-bg text-warning rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          No dataset loaded yet. Go back to Data Upload to load a dataset.
        </div>
      )}

      {datasetLoaded && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <KPICard label="Total Records" value={DATA_QUALITY_SUMMARY.totalRecords.toLocaleString()} accent="blue" />
            <KPICard label="Valid Records" value={preprocessingComplete ? DATA_QUALITY_SUMMARY.validRecords.toLocaleString() : "—"} accent="teal" />
            <KPICard label="Missing Locations" value={DATA_QUALITY_SUMMARY.missingLocations} accent="warning" />
            <KPICard label="Missing Rx Potential" value={DATA_QUALITY_SUMMARY.missingPotential} accent="warning" />
            <KPICard label="Duplicate Records" value={DATA_QUALITY_SUMMARY.duplicates} accent="danger" />
          </div>

          <div className="bg-card border border-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-semibold text-ink-900">Field Validation</h3>
                <Tooltip text="Automated checks run against required fields before clustering. Missing values are imputed or flagged for review." />
              </div>
              {preprocessingComplete ? (
                <StatusBadge label="Validated" tone="success" />
              ) : (
                <StatusBadge label="Pending Review" tone="warning" />
              )}
            </div>

            <DataTable
              columns={[
                { key: "field", header: "Field" },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <StatusBadge
                      label={preprocessingComplete ? "Clean" : r.status}
                      tone={preprocessingComplete ? "success" : "info"}
                    />
                  ),
                },
                { key: "detail", header: "Detail" },
              ]}
              rows={DATA_QUALITY_CHECKS}
            />

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                onClick={handleClean}
                disabled={cleaning || preprocessingComplete}
                className="inline-flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-60 text-white text-[13.5px] font-semibold px-4 py-2.5 rounded-lg transition-colors"
              >
                {cleaning ? (
                  <>
                    <Sparkles size={15} className="animate-pulse" />
                    Cleaning data...
                  </>
                ) : preprocessingComplete ? (
                  <>
                    <ShieldCheck size={15} />
                    Data Cleaned
                  </>
                ) : (
                  <>
                    <FileWarning size={15} />
                    Run Data Cleaning
                  </>
                )}
              </button>

              {preprocessingComplete && (
                <div className="flex items-center gap-2 text-success text-[13px] font-medium">
                  <CheckCircle2 size={16} />
                  {DATA_QUALITY_SUMMARY.validRecords.toLocaleString()} records ready for clustering
                </div>
              )}
            </div>
          </div>

          {preprocessingComplete && (
            <div className="bg-card border border-border rounded-xl p-5 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[14px] font-semibold text-ink-900">Cleaned Data Preview</h3>
                  <p className="text-[12px] text-ink-500 mt-0.5">
                    Sample of {DATA_QUALITY_SUMMARY.validRecords.toLocaleString()} validated records after cleaning
                  </p>
                </div>
                <StatusBadge label="Clean" tone="success" />
              </div>
              <DataTable
                columns={[
                  { key: "id", header: "HCP ID" },
                  { key: "name", header: "HCP Name" },
                  { key: "region", header: "Region" },
                  { key: "rxPotential", header: "Rx Potential" },
                  { key: "workload", header: "Workload" },
                  { key: "travelTime", header: "Travel (min)" },
                  { key: "status", header: "Status", render: () => <StatusBadge label="Clean" tone="success" /> },
                ]}
                rows={cleanedPreview}
              />
            </div>
          )}

          {!preprocessingComplete && !cleaning && (
            <EmptyState
              icon={FileWarning}
              title="Data cleaning not yet run"
              description="Run data cleaning to impute missing values, remove duplicates, and validate all required fields."
            />
          )}
        </>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-danger-bg text-danger rounded-lg px-3 py-2.5 mb-6 text-[13px] font-medium">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      <div className="flex justify-end mt-6">
        <button
          onClick={handleContinue}
          disabled={!preprocessingComplete}
          className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
        >
          Continue to Region &amp; Clustering
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
