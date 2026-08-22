import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { checkHealth, setSessionId, clearSessionId, formatApiError } from "../services/apiClient";
import {
  uploadDatasets,
  getRegions,
  getPriorityOptions,
  getCapacityModes,
} from "../services/uploadService";
import { extractIntent, lockAssignment, unlockAssignment } from "../services/intentService";
import { runOptimization, acceptOptimization, rejectOptimization } from "../services/optimizeService";
import { getHypothesisTest } from "../services/analysisService";
import { sendChatMessage } from "../services/chatService";
import { exportExcel } from "../services/exportService";
import { buildHistoryEntry, mapOptimizeResult } from "../services/resultMapper";
import { listHistory, getHistoryRun, getLatestUpload, activateUpload } from "../services/authService";
import { BACKEND_PROCESSING_STAGES } from "../services/optimizationService";

const WorkflowContext = createContext(null);

const DEFAULT_CONFIG = {
  priority: "",
  capacity: "",
  workloadTolerance: 0.15,
  potentialTolerance: 0.15,
  maxReassignment: 0.2,
};

function toRatio(value, fallback) {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (Number.isNaN(n)) return fallback;
  return n > 1 ? n / 100 : n;
}

export function WorkflowProvider({ children }) {
  const [apiHealth, setApiHealth] = useState({
    status: "checking",
    data: null,
    error: null,
  });

  const [sessionId, setSessionIdState] = useState(null);
  const [currentDataset, setCurrentDataset] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const [cities, setCities] = useState([]);
  const [regions, setRegions] = useState([]);
  const [regionsLoading, setRegionsLoading] = useState(false);
  const [regionsError, setRegionsError] = useState(null);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");

  const [priorityOptions, setPriorityOptions] = useState([]);
  const [capacityModes, setCapacityModes] = useState([]);
  const [optionsError, setOptionsError] = useState(null);

  const [prompt, setPrompt] = useState("");
  const [intentExplanation, setIntentExplanation] = useState("");
  const [isExtractingIntent, setIsExtractingIntent] = useState(false);
  const [intentError, setIntentError] = useState(null);

  const [optimizationConfig, setOptimizationConfig] = useState(DEFAULT_CONFIG);

  const [lockedHcps, setLockedHcps] = useState([]);
  const [isLocking, setIsLocking] = useState(false);
  const [lockError, setLockError] = useState(null);

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizeError, setOptimizeError] = useState(null);
  const [processingProgress, setProcessingProgress] = useState({
    stageIndex: 0,
    currentStage: BACKEND_PROCESSING_STAGES[0],
    completedStages: [],
    percent: 0,
  });

  const [latestOptimizationResult, setLatestOptimizationResult] = useState(null);
  const [optimizationHistory, setOptimizationHistory] = useState([]);
  const historyResultsRef = useRef({});

  const [hypothesis, setHypothesis] = useState({ data: null, loading: false, error: null });
  const [chatMessages, setChatMessages] = useState([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(null);
  const [decisionError, setDecisionError] = useState(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const progressTimerRef = useRef(null);

  const applySession = useCallback((id) => {
    setSessionId(id);
    setSessionIdState(id);
  }, []);

  const applyUploadedMeta = useCallback((meta) => {
    if (!meta?.session_id) return;
    applySession(meta.session_id);
    setCurrentDataset({
      session_id: meta.session_id,
      upload_id: meta.upload_id || meta.id,
      hcp_count: meta.hcp_count ?? 0,
      rep_count: meta.rep_count ?? 0,
      cities: meta.cities || [],
      hcpFileName: meta.hcp_filename || meta.hcpFileName,
      repFileName: meta.rep_filename || meta.repFileName,
      user_email: meta.user_email,
    });
    setCities((meta.cities || []).map((item) => (
      typeof item === "string" ? item : item.city || item.name || item.label || String(item)
    )));
    setSelectedCity("");
    setSelectedRegion("");
    setRegions([]);
  }, [applySession]);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const data = await checkHealth();
        if (cancelled) return;
        setApiHealth({ status: "ok", data, error: null });
      } catch (error) {
        if (cancelled) return;
        setApiHealth({
          status: "error",
          data: null,
          error: formatApiError(error),
        });
      }

      try {
        const [priorities, modes] = await Promise.all([
          getPriorityOptions(),
          getCapacityModes(),
        ]);
        if (cancelled) return;
        setPriorityOptions(priorities);
        setCapacityModes(modes);
        setOptionsError(null);
      } catch (error) {
        if (cancelled) return;
        setOptionsError(formatApiError(error));
      }

      try {
        const history = await listHistory();
        if (cancelled) return;
        setOptimizationHistory(history);
      } catch {
        if (cancelled) return;
      }

      try {
        const latest = await getLatestUpload();
        if (cancelled || !latest?.id) return;
        const activated = await activateUpload(latest.id);
        if (cancelled) return;
        applyUploadedMeta(activated);
      } catch {
        if (cancelled) return;
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [applyUploadedMeta]);

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, []);

  async function handleUploadDataset(hcpFile, repFile) {
    setIsUploading(true);
    setUploadError(null);
    try {
      const meta = await uploadDatasets(hcpFile, repFile);
      applyUploadedMeta(meta);
      setLockedHcps([]);
      setLatestOptimizationResult(null);
      setHypothesis({ data: null, loading: false, error: null });
      setChatMessages([]);
      setIsUploading(false);
      return meta;
    } catch (err) {
      const formatted = formatApiError(err);
      setUploadError(formatted.message);
      setIsUploading(false);
      throw err;
    }
  }

  async function handleRestoreDataset(uploadId) {
    const activated = await activateUpload(uploadId);
    applyUploadedMeta(activated);
    return activated;
  }

  function handleRemoveDataset() {
    clearSessionId();
    setSessionIdState(null);
    setCurrentDataset(null);
    setUploadError(null);
    setCities([]);
    setRegions([]);
    setSelectedCity("");
    setSelectedRegion("");
    setLockedHcps([]);
    setPrompt("");
    setIntentExplanation("");
    setOptimizationConfig(DEFAULT_CONFIG);
    setLatestOptimizationResult(null);
  }

  async function handleSelectCity(city) {
    setSelectedCity(city);
    setSelectedRegion("");
    setRegions([]);
    setRegionsError(null);
    if (!city || !sessionId) return;

    setRegionsLoading(true);
    try {
      const nextRegions = await getRegions(city, sessionId);
      setRegions(nextRegions.map((item) => (typeof item === "string" ? item : item.name || item.region || item.label || String(item))));
      setRegionsLoading(false);
    } catch (error) {
      setRegionsError(formatApiError(error));
      setRegionsLoading(false);
    }
  }

  function handleSelectRegion(region) {
    setSelectedRegion(region);
  }

  function handleUpdateConfig(partial) {
    setOptimizationConfig((prev) => ({ ...prev, ...partial }));
  }

  async function handleExtractIntent() {
    setIsExtractingIntent(true);
    setIntentError(null);
    try {
      const intent = await extractIntent(prompt, sessionId);
      setOptimizationConfig((prev) => ({
        ...prev,
        priority: intent.priority || prev.priority,
        capacity: intent.capacity || prev.capacity,
        workloadTolerance: toRatio(intent.workload_tolerance, prev.workloadTolerance),
        potentialTolerance: toRatio(intent.potential_tolerance, prev.potentialTolerance),
        maxReassignment: toRatio(intent.max_reassignment, prev.maxReassignment),
      }));
      if (intent.detected_city) {
        await handleSelectCity(intent.detected_city);
      }
      if (intent.detected_region) {
        setSelectedRegion(intent.detected_region);
      }
      setIntentExplanation(intent.explanation || "");
      setIsExtractingIntent(false);
      return intent;
    } catch (error) {
      const formatted = formatApiError(error);
      setIntentError(formatted);
      setIsExtractingIntent(false);
      throw error;
    }
  }

  function upsertLockedHcp(hcpId, repId) {
    setLockedHcps((prev) => {
      const without = prev.filter((item) => item.hcpId !== hcpId);
      return [...without, { hcpId, repId: repId || "" }];
    });
  }

  async function handleLockHcp(hcpId, repId) {
    setIsLocking(true);
    setLockError(null);
    try {
      await lockAssignment({ hcpId, repId, sessionId });
      upsertLockedHcp(hcpId, repId);
      setIsLocking(false);
    } catch (error) {
      setLockError(formatApiError(error));
      setIsLocking(false);
      throw error;
    }
  }

  async function handleUnlockHcp(hcpId) {
    setIsLocking(true);
    setLockError(null);
    try {
      await unlockAssignment(hcpId, sessionId);
      setLockedHcps((prev) => prev.filter((item) => item.hcpId !== hcpId));
      setIsLocking(false);
    } catch (error) {
      setLockError(formatApiError(error));
      setIsLocking(false);
      throw error;
    }
  }

  function startProgressAnimation() {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    let currentStageIndex = 0;
    const holdAt = BACKEND_PROCESSING_STAGES.length - 2;
    setProcessingProgress({
      stageIndex: 0,
      currentStage: BACKEND_PROCESSING_STAGES[0],
      completedStages: [],
      percent: 8,
    });

    progressTimerRef.current = setInterval(() => {
      currentStageIndex = Math.min(currentStageIndex + 1, holdAt);
      setProcessingProgress({
        stageIndex: currentStageIndex,
        currentStage: BACKEND_PROCESSING_STAGES[currentStageIndex],
        completedStages: BACKEND_PROCESSING_STAGES.slice(0, currentStageIndex),
        percent: Math.min(82, Math.round(((currentStageIndex + 1) / BACKEND_PROCESSING_STAGES.length) * 85)),
      });
      if (currentStageIndex >= holdAt && progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    }, 400);
  }

  function stopProgressAnimation(success) {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (success) {
      setProcessingProgress({
        stageIndex: BACKEND_PROCESSING_STAGES.length - 1,
        currentStage: BACKEND_PROCESSING_STAGES[BACKEND_PROCESSING_STAGES.length - 1],
        completedStages: BACKEND_PROCESSING_STAGES,
        percent: 100,
      });
    }
  }

  async function triggerOptimization() {
    setIsOptimizing(true);
    setOptimizeError(null);
    startProgressAnimation();

    try {
      const result = await runOptimization(
        {
          session_id: sessionId,
          city: selectedCity,
          region: selectedRegion,
          priority: optimizationConfig.priority,
          capacity: optimizationConfig.capacity,
          workload_tolerance: optimizationConfig.workloadTolerance,
          potential_tolerance: optimizationConfig.potentialTolerance,
          max_reassignment: optimizationConfig.maxReassignment,
          prompt,
        },
        {
          city: selectedCity,
          region: selectedRegion,
          hcpCount: currentDataset?.hcp_count,
          repCount: currentDataset?.rep_count,
        }
      );

      stopProgressAnimation(true);
      setLatestOptimizationResult(result);
      setDecisionError(null);
      setHypothesis({ data: null, loading: false, error: null });
      setIsOptimizing(false);
      return result;
    } catch (error) {
      stopProgressAnimation(false);
      const formatted = formatApiError(error);
      setOptimizeError(formatted);
      setIsOptimizing(false);
      throw error;
    }
  }

  async function viewHistoricalResult(jobId) {
    setHypothesis({ data: null, loading: false, error: null });
    const stored = historyResultsRef.current[jobId];
    if (stored) {
      setLatestOptimizationResult({ ...stored, accepted: true, decision: "accepted" });
      return stored;
    }
    const found = optimizationHistory.find((item) => item.id === jobId);
    if (found?.result) {
      setLatestOptimizationResult({ ...found.result, accepted: true, decision: "accepted" });
      return found.result;
    }
    try {
      const raw = await getHistoryRun(jobId);
      const mapped = mapOptimizeResult({ ...raw, accepted: true, decision: "accepted" });
      historyResultsRef.current[jobId] = mapped;
      setLatestOptimizationResult(mapped);
      return mapped;
    } catch {
      return latestOptimizationResult;
    }
  }

  async function handleHypothesisTest() {
    setHypothesis({ data: null, loading: true, error: null });
    try {
      const data = await getHypothesisTest(sessionId, latestOptimizationResult);
      setHypothesis({ data, loading: false, error: null });
      return data;
    } catch (error) {
      const formatted = formatApiError(error);
      setHypothesis({ data: null, loading: false, error: formatted });
      throw error;
    }
  }

  async function handleAcceptOptimization() {
    setIsAccepting(true);
    setDecisionError(null);
    try {
      const saved = await acceptOptimization(sessionId);
      const mapped = mapOptimizeResult(saved);
      setLatestOptimizationResult(mapped);
      historyResultsRef.current[mapped.id] = mapped;
      setOptimizationHistory((prev) => [buildHistoryEntry(mapped), ...prev.filter((item) => item.id !== mapped.id)]);
      setIsAccepting(false);
      return mapped;
    } catch (error) {
      const formatted = formatApiError(error);
      setDecisionError(formatted);
      setIsAccepting(false);
      throw error;
    }
  }

  async function handleRejectOptimization() {
    setIsRejecting(true);
    setDecisionError(null);
    try {
      await rejectOptimization(sessionId);
      setLatestOptimizationResult(null);
      setHypothesis({ data: null, loading: false, error: null });
      setChatMessages([]);
      setIsRejecting(false);
    } catch (error) {
      const formatted = formatApiError(error);
      setDecisionError(formatted);
      setIsRejecting(false);
      throw error;
    }
  }

  async function handleSendChat(message) {
    const trimmed = message.trim();
    if (!trimmed) return;
    setChatError(null);
    setIsChatLoading(true);
    setChatMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: "user", content: trimmed },
    ]);
    try {
      const response = await sendChatMessage(trimmed, sessionId);
      setChatMessages((prev) => [
        ...prev,
        { id: `assistant-${Date.now()}`, role: "assistant", content: response.reply },
      ]);
      setIsChatLoading(false);
      return response;
    } catch (error) {
      const formatted = formatApiError(error);
      setChatError(formatted);
      setIsChatLoading(false);
      throw error;
    }
  }

  async function handleExportExcel() {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportExcel(sessionId);
      setIsExporting(false);
    } catch (error) {
      const formatted = formatApiError(error);
      setExportError(formatted);
      setIsExporting(false);
      throw error;
    }
  }

  const value = {
    apiHealth,
    sessionId,

    currentDataset,
    isUploading,
    uploadError,
    uploadDataset: handleUploadDataset,
    restoreDataset: handleRestoreDataset,
    removeDataset: handleRemoveDataset,

    cities,
    regions,
    regionsLoading,
    regionsError,
    selectedCity,
    selectedRegion,
    selectCity: handleSelectCity,
    selectRegion: handleSelectRegion,

    priorityOptions,
    capacityModes,
    optionsError,
    prompt,
    setPrompt,
    intentExplanation,
    isExtractingIntent,
    intentError,
    extractIntentFromPrompt: handleExtractIntent,

    optimizationConfig,
    updateConfig: handleUpdateConfig,

    lockedHcps,
    isLocking,
    lockError,
    lockHcp: handleLockHcp,
    unlockHcp: handleUnlockHcp,

    isOptimizing,
    optimizeError,
    processingProgress,
    triggerOptimization,

    latestOptimizationResult,
    optimizationHistory,
    viewHistoricalResult,
    acceptOptimizationResult: handleAcceptOptimization,
    rejectOptimizationResult: handleRejectOptimization,
    isAccepting,
    isRejecting,
    decisionError,

    hypothesis,
    runHypothesisTest: handleHypothesisTest,
    chatMessages,
    isChatLoading,
    chatError,
    sendChat: handleSendChat,
    isExporting,
    exportError,
    exportResults: handleExportExcel,
  };

  return <WorkflowContext.Provider value={value}>{children}</WorkflowContext.Provider>;
}

export function useWorkflow() {
  const ctx = useContext(WorkflowContext);
  if (!ctx) throw new Error("useWorkflow must be used within a WorkflowProvider");
  return ctx;
}
