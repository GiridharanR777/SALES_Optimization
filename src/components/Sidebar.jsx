import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Sparkles,
  History,
  LineChart,
  Waypoints,
  CheckCircle2,
  Database,
  BarChart3,
  ShieldCheck,
} from "lucide-react";
import { useWorkflow } from "../context/WorkflowContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/new-optimization", label: "New Optimization", icon: Sparkles },
  { to: "/datasets", label: "Uploaded Datasets", icon: Database },
  { to: "/history", label: "Optimization History", icon: History },
  { to: "/results", label: "Results & Insights", icon: LineChart },
  { to: "/visualization", label: "Visualization", icon: BarChart3 },
  { to: "/validation-metrics", label: "Validation Metrics", icon: ShieldCheck },
];

function navClass(isActive) {
  return `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors group ${
    isActive
      ? "bg-accent-blue text-white font-semibold shadow-xs"
      : "text-slate-400 hover:bg-navy-900 hover:text-slate-100"
  }`;
}

export default function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { currentDataset, latestOptimizationResult, apiHealth } = useWorkflow();
  const healthy = apiHealth?.status === "ok";

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-navy-950/70 z-30 md:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-navy-950 text-slate-300 flex flex-col z-40 transition-transform duration-200 ease-in-out md:translate-x-0 border-r border-navy-800 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center gap-3 px-5 h-16 border-b border-navy-800 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-accent-blue flex items-center justify-center shrink-0 shadow-sm shadow-accent-blue/30">
            <Waypoints size={18} className="text-white" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-white font-bold text-[15px] tracking-tight">TerritoryIQ</div>
            <div className="text-[11px] text-slate-400 font-medium">Sales Operations</div>
          </div>
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">
            Commercial Navigation
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onCloseMobile}
                className={({ isActive }) => navClass(isActive)}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={16}
                      strokeWidth={isActive ? 2.3 : 2}
                      className={isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"}
                    />
                    <span className="flex-1">{item.label}</span>
                    {item.to === "/results" && latestOptimizationResult && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? "bg-white" : "bg-accent-teal"
                        }`}
                        title="Latest result available"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-navy-800 space-y-3 shrink-0">
          <div className="rounded-xl bg-navy-900 border border-navy-800 p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-300">Active Dataset</span>
              {currentDataset ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-accent-teal font-semibold">
                  <CheckCircle2 size={11} /> Loaded
                </span>
              ) : (
                <span className="text-[10px] text-slate-400">Ready</span>
              )}
            </div>
            <p className="text-[12px] font-medium text-slate-200 truncate">
              {currentDataset ? currentDataset.hcpFileName || currentDataset.session_id : "No dataset loaded"}
            </p>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-navy-800 font-mono-num">
              <span>{currentDataset ? `${currentDataset.hcp_count ?? 0} HCPs` : "— HCPs"}</span>
              <span>•</span>
              <span>{currentDataset ? `${currentDataset.rep_count ?? 0} Reps` : "— Reps"}</span>
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span className="font-mono">Enterprise v1.2</span>
            <span className={`inline-flex items-center gap-1 font-medium ${healthy ? "text-emerald-400" : "text-rose-400"}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${healthy ? "bg-emerald-400" : "bg-rose-400"}`} />
              {healthy ? "API connected" : "API offline"}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
