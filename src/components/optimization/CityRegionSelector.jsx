import { MapPin, Compass, ChevronDown, CheckCircle2, Loader2 } from "lucide-react";
import EmptyState from "../EmptyState";
import ErrorAlert from "../ErrorAlert";

export default function CityRegionSelector({
  cities = [],
  regions = [],
  selectedCity = "",
  selectedRegion = "",
  onSelectCity,
  onSelectRegion,
  regionsLoading = false,
  regionsError = null,
  disabled = false,
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-start gap-3 mb-5">
        <span className="w-6 h-6 rounded-md bg-accent-blue text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
          2
        </span>
        <div>
          <h3 className="text-[15px] font-bold text-ink-900 leading-tight">
            Select Commercial Geography
          </h3>
          <p className="text-[12.5px] text-ink-500 mt-0.5">
            Choose the target commercial market city and specific operational sub-region
          </p>
        </div>
      </div>

      {disabled && (
        <EmptyState
          icon={MapPin}
          title="Upload datasets first"
          description="City options are returned by the backend after a successful upload."
        />
      )}

      {!disabled && cities.length === 0 && (
        <EmptyState
          icon={MapPin}
          title="No cities returned"
          description="The upload succeeded but the backend did not return any cities for this session."
        />
      )}

      {!disabled && cities.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <div className="space-y-1.5">
            <label className="block text-[12px] font-bold text-ink-700 uppercase tracking-wide">
              Commercial City
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-400">
                <MapPin size={15} />
              </div>
              <select
                value={selectedCity}
                onChange={(e) => onSelectCity(e.target.value)}
                className="w-full pl-9 pr-9 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] font-medium text-ink-900 focus:outline-none focus:border-accent-blue transition-all appearance-none cursor-pointer hover:border-ink-400"
              >
                <option value="" disabled>
                  Select City
                </option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-ink-400">
                <ChevronDown size={15} />
              </div>
            </div>
            <p className="text-[11px] text-ink-400">Populated from POST /api/upload</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12px] font-bold text-ink-700 uppercase tracking-wide flex items-center justify-between">
              <span>Operating Region</span>
              {selectedRegion && (
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 size={11} /> Selected
                </span>
              )}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-400">
                {regionsLoading ? <Loader2 size={15} className="animate-spin" /> : <Compass size={15} />}
              </div>
              <select
                value={selectedRegion}
                onChange={(e) => onSelectRegion(e.target.value)}
                disabled={!selectedCity || regionsLoading || regions.length === 0}
                className={`w-full pl-9 pr-9 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] font-medium text-ink-900 focus:outline-none focus:border-accent-blue transition-all appearance-none ${
                  !selectedCity || regionsLoading ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-ink-400"
                }`}
              >
                <option value="" disabled>
                  {regionsLoading
                    ? "Loading regions..."
                    : selectedCity
                    ? "Select Operating Region"
                    : "Select a city first"}
                </option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-ink-400">
                <ChevronDown size={15} />
              </div>
            </div>
            <p className="text-[11px] text-ink-400">
              {selectedCity ? `Loaded from GET /api/regions for ${selectedCity}` : "Dependent on selected city"}
            </p>
          </div>
        </div>
      )}

      {regionsError && <ErrorAlert error={regionsError} className="mt-4" />}

      {selectedCity && selectedRegion && (
        <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between text-[12.5px] bg-surface rounded-lg px-3.5 py-2.5">
          <span className="text-ink-500 font-medium">Selected Scope:</span>
          <span className="font-bold text-ink-900 flex items-center gap-1.5">
            <span>{selectedCity}</span>
            <span className="text-accent-blue font-bold">→</span>
            <span className="text-accent-blue font-bold">{selectedRegion}</span>
          </span>
        </div>
      )}
    </div>
  );
}
