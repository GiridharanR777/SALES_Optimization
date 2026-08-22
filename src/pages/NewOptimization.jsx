import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import DatasetUpload from "../components/optimization/DatasetUpload";
import CityRegionSelector from "../components/optimization/CityRegionSelector";
import PromptIntent from "../components/optimization/PromptIntent";
import PrioritySelector from "../components/optimization/PrioritySelector";
import LockAssignments from "../components/optimization/LockAssignments";
import ProcessingStatusModal from "../components/optimization/ProcessingStatusModal";
import ErrorAlert from "../components/ErrorAlert";
import { useWorkflow } from "../context/WorkflowContext";

export default function NewOptimization() {
  const navigate = useNavigate();
  const {
    currentDataset,
    isUploading,
    uploadError,
    uploadDataset,
    removeDataset,

    cities,
    regions,
    regionsLoading,
    regionsError,
    selectedCity,
    selectedRegion,
    selectCity,
    selectRegion,

    priorityOptions,
    capacityModes,
    optionsError,
    prompt,
    setPrompt,
    intentExplanation,
    isExtractingIntent,
    intentError,
    extractIntentFromPrompt,

    optimizationConfig,
    updateConfig,

    lockedHcps,
    isLocking,
    lockError,
    lockHcp,
    unlockHcp,

    isOptimizing,
    optimizeError,
    processingProgress,
    triggerOptimization,
  } = useWorkflow();

  const [validationErrors, setValidationErrors] = useState([]);

  const getMissingRequirements = () => {
    const errors = [];
    if (!currentDataset?.session_id) errors.push("Upload both the HCP dataset and the sales representative dataset.");
    if (!selectedCity) errors.push("Please select a commercial city.");
    if (!selectedRegion) errors.push("Please select an operating region within the city.");
    if (!optimizationConfig?.priority) errors.push("Select a business goal or extract AI intent first.");
    if (!optimizationConfig?.capacity) errors.push("Select a capacity mode or extract AI intent first.");
    return errors;
  };

  const isFormValid = getMissingRequirements().length === 0;

  const handleRunOptimization = async () => {
    const errors = getMissingRequirements();
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
    try {
      await triggerOptimization();
      navigate("/results");
    } catch {
      /* optimizeError is shown below */
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <PageHeader
        title="New Territory Optimization"
        description="Upload datasets, set geography and intent, then run hybrid MILP optimization against the FastAPI backend."
      />

      <DatasetUpload
        dataset={currentDataset}
        isUploading={isUploading}
        uploadError={uploadError}
        onUpload={uploadDataset}
        onRemove={removeDataset}
      />

      <CityRegionSelector
        cities={cities}
        regions={regions}
        selectedCity={selectedCity}
        selectedRegion={selectedRegion}
        onSelectCity={selectCity}
        onSelectRegion={selectRegion}
        regionsLoading={regionsLoading}
        regionsError={regionsError}
        disabled={!currentDataset}
      />

      <PromptIntent
        prompt={prompt}
        onPromptChange={setPrompt}
        explanation={intentExplanation}
        isExtracting={isExtractingIntent}
        error={intentError}
        onExtract={extractIntentFromPrompt}
        disabled={!currentDataset}
      />

      <PrioritySelector
        config={optimizationConfig}
        onChange={updateConfig}
        priorityOptions={priorityOptions}
        capacityModes={capacityModes}
        optionsError={optionsError}
      />

      <LockAssignments
        lockedHcps={lockedHcps}
        isLocking={isLocking}
        error={lockError}
        onLock={lockHcp}
        onUnlock={unlockHcp}
        disabled={!currentDataset}
      />

      {validationErrors.length > 0 && (
        <div className="bg-danger-bg border border-danger/30 rounded-xl p-4 space-y-1">
          <div className="flex items-center gap-2 text-danger font-semibold text-[13px]">
            <AlertCircle size={15} />
            <span>Required inputs missing before optimization can run:</span>
          </div>
          <ul className="list-disc list-inside text-[12px] text-danger/90 pl-5 space-y-0.5">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {optimizeError && <ErrorAlert error={optimizeError} />}

      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
              6
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
                Execute Territory Optimization
              </h3>
              <p className="text-[12px] text-ink-500 mt-0.5">
                {isFormValid ? (
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 size={13} /> Ready to optimize {selectedCity} → {selectedRegion}
                  </span>
                ) : (
                  "Complete upload, geography, and parameter steps to start hybrid MILP optimization."
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunOptimization}
            disabled={!isFormValid || isOptimizing}
            className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-bold text-[13.5px] transition-all shadow-xs shrink-0 ${
              isFormValid && !isOptimizing
                ? "bg-accent-blue hover:bg-accent-blue-dark text-white cursor-pointer"
                : "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
            }`}
          >
            <Sparkles size={15} />
            <span>{isOptimizing ? "Running..." : "Run Optimization"}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {isOptimizing && (
        <ProcessingStatusModal
          progress={processingProgress}
          city={selectedCity}
          region={selectedRegion}
        />
      )}
    </div>
  );
}
