import { Scale, Gauge, RotateCcw, ChevronDown } from "lucide-react";
import { optionLabel, optionValue } from "../../services/apiClient";
import ErrorAlert from "../ErrorAlert";

const DEFAULT_CONFIG = {
  priority: "",
  capacity: "",
  workloadTolerance: 0.15,
  potentialTolerance: 0.15,
  maxReassignment: 0.2,
};

function SelectField({ label, value, onChange, options, placeholder, disabled }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-bold text-ink-700 uppercase tracking-wide">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled || options.length === 0}
          className={`w-full pl-3.5 pr-9 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] font-medium text-ink-900 focus:outline-none focus:border-accent-blue appearance-none ${
            disabled || options.length === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-ink-400"
          }`}
        >
          <option value="">{placeholder}</option>
          {options.map((item) => {
            const val = optionValue(item);
            return (
              <option key={val} value={val}>
                {optionLabel(item)}
              </option>
            );
          })}
        </select>
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-ink-400">
          <ChevronDown size={15} />
        </div>
      </div>
    </div>
  );
}

export default function PrioritySelector({
  config,
  onChange,
  priorityOptions = [],
  capacityModes = [],
  optionsError,
}) {
  const { priority = "", capacity = "" } = config || {};

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
            4
          </span>
          <div>
            <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
              Optimization Parameters
            </h3>
            <p className="text-[12.5px] text-ink-500 mt-0.5">
              Choose the business goal and capacity mode. Constraint limits are applied automatically from AI intent or backend defaults.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONFIG)}
          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-600 hover:text-ink-900 bg-surface hover:bg-surface-alt px-2.5 py-1.5 rounded-lg border border-border transition-colors cursor-pointer self-start sm:self-center"
        >
          <RotateCcw size={11} />
          <span>Reset Defaults</span>
        </button>
      </div>

      {optionsError && <ErrorAlert error={optionsError} className="mb-4" />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SelectField
          label="Business Goal"
          value={priority}
          onChange={(value) => onChange({ priority: value })}
          options={priorityOptions}
          placeholder={priorityOptions.length ? "Select business goal" : "Loading priority options..."}
        />
        <SelectField
          label="Capacity"
          value={capacity}
          onChange={(value) => onChange({ capacity: value })}
          options={capacityModes}
          placeholder={capacityModes.length ? "Select capacity mode" : "Loading capacity modes..."}
        />
      </div>

      <div className="mt-4 pt-3.5 border-t border-border flex items-center gap-2 text-[11.5px] text-ink-500">
        <span className="flex items-center gap-2">
          <Scale size={12} className="text-accent-blue" />
          {priority || "No goal selected"}
          <span>•</span>
          <Gauge size={12} />
          {capacity || "No capacity mode"}
        </span>
      </div>
    </div>
  );
}
