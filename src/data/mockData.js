// =====================================================================
// MOCK DATA — TerritoryIQ
// -----------------------------------------------------------------------
// Everything on this page is synthetic demo data used to simulate the
// K-Means + MILP territory optimization workflow on the frontend only.
// When the real backend is ready, replace the exported constants /
// generator functions below with API calls (see comments per section).
// =====================================================================

// Simple deterministic PRNG so mock numbers stay stable across renders.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20240611);

export const REGIONS = [
  { id: "north", name: "North", center: [28.61, 77.21], city: "Delhi NCR" },
  { id: "south", name: "South", center: [12.97, 79.5], city: "Chennai / Bengaluru / Kochi" },
  { id: "east", name: "East", center: [22.57, 88.36], city: "Kolkata" },
  { id: "west", name: "West", center: [19.08, 72.88], city: "Mumbai / Pune" },
  { id: "central", name: "Central", center: [23.26, 77.41], city: "Bhopal / Nagpur" },
];

const FIRST_NAMES = ["Ananya", "Ravi", "Priya", "Arjun", "Divya", "Karthik", "Meera", "Sanjay", "Neha", "Vikram", "Anita", "Rahul", "Pooja", "Suresh", "Kavya", "Manoj", "Deepa", "Rohit", "Shreya", "Ajay"];
const LAST_NAMES = ["Rao", "Kumar", "Shah", "Iyer", "Nair", "Reddy", "Menon", "Gupta", "Verma", "Pillai", "Chatterjee", "Bose", "Desai", "Joshi", "Krishnan"];

function randRange(min, max) { return min + rand() * (max - min); }
function randInt(min, max) { return Math.floor(randRange(min, max + 1)); }
function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

// 25 sales reps
export const SALES_REPS = Array.from({ length: 25 }, (_, i) => ({
  id: `REP${String(i + 1).padStart(2, "0")}`,
  name: `Rep ${String(i + 1).padStart(2, "0")}`,
  region: REGIONS[i % REGIONS.length].name,
}));

// 25 current territories
export const CURRENT_TERRITORIES = Array.from({ length: 25 }, (_, i) => ({
  id: `T${String(i + 1).padStart(2, "0")}`,
  rep: SALES_REPS[i].name,
  region: SALES_REPS[i].region,
}));

// 1,250 HCP records spread across regions, jittered around each region center
export const HCP_DATA = Array.from({ length: 1250 }, (_, i) => {
  const region = REGIONS[i % REGIONS.length];
  const territory = CURRENT_TERRITORIES[i % CURRENT_TERRITORIES.length];
  const lat = region.center[0] + randRange(-0.9, 0.9);
  const lng = region.center[1] + randRange(-0.9, 0.9);
  const missingLocation = i % 104 === 0;
  const missingPotential = i % 156 === 0;
  const duplicate = i % 312 === 0;
  return {
    id: `HCP${String(i + 1).padStart(4, "0")}`,
    name: `Dr. ${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    lat: missingLocation ? null : Number(lat.toFixed(4)),
    lng: missingLocation ? null : Number(lng.toFixed(4)),
    region: region.name,
    rxPotential: missingPotential ? null : randInt(35, 98),
    currentRep: territory.rep,
    currentTerritory: territory.id,
    workload: randInt(55, 95),
    travelTime: randInt(15, 65),
    duplicate,
  };
});

export const DATA_QUALITY_SUMMARY = {
  totalRecords: HCP_DATA.length,
  missingLocations: HCP_DATA.filter((h) => h.lat === null).length,
  missingPotential: HCP_DATA.filter((h) => h.rxPotential === null).length,
  duplicates: HCP_DATA.filter((h) => h.duplicate).length,
};
DATA_QUALITY_SUMMARY.validRecords =
  DATA_QUALITY_SUMMARY.totalRecords -
  DATA_QUALITY_SUMMARY.missingLocations -
  DATA_QUALITY_SUMMARY.missingPotential -
  DATA_QUALITY_SUMMARY.duplicates;

export const DATA_QUALITY_CHECKS = [
  { field: "Location (Lat / Long)", status: "Valid", detail: `${DATA_QUALITY_SUMMARY.missingLocations} missing values imputed / flagged` },
  { field: "Rx Potential", status: "Valid", detail: `${DATA_QUALITY_SUMMARY.missingPotential} missing values imputed / flagged` },
  { field: "Current Rep", status: "Valid", detail: "No inconsistencies found" },
  { field: "Workload", status: "Valid", detail: "Within expected range" },
  { field: "Travel Time", status: "Valid", detail: "Within expected range" },
];

// Dashboard summary KPIs
export const DASHBOARD_KPIS = {
  totalHCPs: 1250,
  salesReps: 25,
  regions: 5,
  currentTerritories: 25,
  avgWorkload: 78.4,
  avgTravelTime: 42,
  totalRxPotential: "184K",
};

export const WORKLOAD_DISTRIBUTION = CURRENT_TERRITORIES.slice(0, 10).map((t, i) => ({
  territory: t.id,
  workload: randInt(60, 95),
}));

export const HCP_BY_REGION = REGIONS.map((r) => ({
  region: r.name,
  hcps: HCP_DATA.filter((h) => h.region === r.name).length,
}));

export const RECENT_ACTIVITY = [
  { id: 1, label: "Territory realignment — South region", status: "Completed", time: "2 days ago" },
  { id: 2, label: "Workload rebalancing — West region", status: "Completed", time: "6 days ago" },
  { id: 3, label: "Q2 territory review", status: "In Review", time: "11 days ago" },
  { id: 4, label: "New rep onboarding — Central region", status: "Completed", time: "3 weeks ago" },
];

// ---------------------------------------------------------------------
// K-MEANS (mock) — initial geographical clustering only.
// In production this comes from POST /api/clustering/run
// ---------------------------------------------------------------------
export function generateMockClusters(numClusters, regionFilter) {
  const pool = regionFilter && regionFilter !== "All Regions"
    ? HCP_DATA.filter((h) => h.region === regionFilter && h.lat)
    : HCP_DATA.filter((h) => h.lat);

  const clusters = Array.from({ length: numClusters }, (_, i) => {
    const slice = pool.filter((_, idx) => idx % numClusters === i);
    const avgLat = slice.reduce((s, h) => s + h.lat, 0) / (slice.length || 1);
    const avgLng = slice.reduce((s, h) => s + h.lng, 0) / (slice.length || 1);
    const avgWorkload = slice.reduce((s, h) => s + h.workload, 0) / (slice.length || 1);
    const avgTravel = slice.reduce((s, h) => s + h.travelTime, 0) / (slice.length || 1);
    const totalPotential = slice.reduce((s, h) => s + (h.rxPotential || 0), 0);
    return {
      id: i + 1,
      name: `Cluster ${i + 1}`,
      hcpCount: slice.length,
      potential: totalPotential,
      avgWorkload: Number(avgWorkload.toFixed(1)),
      avgTravel: Math.round(avgTravel),
      center: [Number(avgLat.toFixed(3)), Number(avgLng.toFixed(3))],
      hcps: slice,
    };
  });
  return clusters;
}

export const CLUSTER_COLORS = [
  "#2F6FED", "#0FA8A0", "#C2760C", "#8B5CF6", "#DB2777",
  "#16A34A", "#0EA5E9", "#D2372C", "#7C3AED", "#059669",
];

// ---------------------------------------------------------------------
// Business requirements — default weights/constraints
// ---------------------------------------------------------------------
export const DEFAULT_BUSINESS_REQUIREMENTS = {
  numReps: 8,
  workloadWeight: 45,
  travelWeight: 30,
  potentialWeight: 25,
  maxTravelTime: 60,
  minHcps: 80,
  maxHcps: 130,
  maxDisruption: 15,
  maintainContiguity: true,
  allowReassignment: true,
};

// ---------------------------------------------------------------------
// MILP (mock) — final constrained optimization result.
// In production this comes from POST /api/optimization/run
// ---------------------------------------------------------------------
export const MOCK_SOLVER_RESULT = {
  status: "Optimal",
  objectiveScore: 0.87,
  iterations: 1284,
  runtimeSeconds: 18.4,
};

const TERRITORY_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

export function generateOptimizedTerritories(numReps, numClusters = numReps) {
  return Array.from({ length: numReps }, (_, i) => {
    const hcpCount = randInt(88, 128);
    const workload = Number(randRange(74, 84).toFixed(1));
    const potential = Number(randRange(70, 92).toFixed(1));
    const travel = randInt(22, 34);
    const clusterIdx = i % numClusters;
    return {
      id: `OPT-${String(i + 1).padStart(2, "0")}`,
      rep: SALES_REPS[i]?.name || `Rep ${String(i + 1).padStart(2, "0")}`,
      territory: `Territory ${TERRITORY_LETTERS[i % TERRITORY_LETTERS.length]}`,
      cluster: `Cluster ${clusterIdx + 1}`,
      region: REGIONS[i % REGIONS.length].name,
      hcpCount,
      potential,
      workload,
      travelTime: travel,
      status: workload >= 74 && workload <= 84 ? "Balanced" : "Review",
    };
  });
}

export const HCP_REASSIGNMENTS = [
  { hcp: "HCP0021", name: "Dr. Karthik Iyer", currentRep: "Rep 03", recommendedRep: "Rep 07", reason: "Better geographic fit" },
  { hcp: "HCP0154", name: "Dr. Meera Nair", currentRep: "Rep 11", recommendedRep: "Rep 02", reason: "Workload balancing" },
  { hcp: "HCP0288", name: "Dr. Sanjay Gupta", currentRep: "Rep 05", recommendedRep: "Rep 05", reason: "Reduced travel" },
  { hcp: "HCP0341", name: "Dr. Divya Menon", currentRep: "Rep 14", recommendedRep: "Rep 09", reason: "Potential balancing" },
  { hcp: "HCP0402", name: "Dr. Vikram Reddy", currentRep: "Rep 08", recommendedRep: "Rep 12", reason: "Better geographic fit" },
  { hcp: "HCP0517", name: "Dr. Anita Bose", currentRep: "Rep 19", recommendedRep: "Rep 06", reason: "Workload balancing" },
  { hcp: "HCP0623", name: "Dr. Rahul Verma", currentRep: "Rep 02", recommendedRep: "Rep 02", reason: "Reduced travel" },
  { hcp: "HCP0710", name: "Dr. Pooja Desai", currentRep: "Rep 16", recommendedRep: "Rep 04", reason: "Potential balancing" },
  { hcp: "HCP0845", name: "Dr. Suresh Pillai", currentRep: "Rep 09", recommendedRep: "Rep 15", reason: "Better geographic fit" },
  { hcp: "HCP0967", name: "Dr. Kavya Chatterjee", currentRep: "Rep 21", recommendedRep: "Rep 10", reason: "Workload balancing" },
];

// ---------------------------------------------------------------------
// Before / after comparison metrics for Results & Insights
// ---------------------------------------------------------------------
export const BEFORE_AFTER_METRICS = [
  { metric: "Average Travel Time", before: 42, after: 28, unit: "min", improved: "down" },
  { metric: "Workload Deviation", before: 18.4, after: 7.2, unit: "%", improved: "down" },
  { metric: "HCP Coverage", before: 87, after: 96, unit: "%", improved: "up" },
  { metric: "Territory Imbalance", before: 31, after: 12, unit: "%", improved: "down" },
  { metric: "Rx Potential Balance", before: 21, after: 9, unit: "%", improved: "down" },
];

export const KEY_IMPROVEMENTS = [
  { label: "Travel time", direction: "down", detail: "33% reduction in average rep travel time" },
  { label: "Workload imbalance", direction: "down", detail: "Deviation cut from 18.4% to 7.2%" },
  { label: "HCP coverage", direction: "up", detail: "Coverage improved from 87% to 96%" },
  { label: "Territory equity", direction: "up", detail: "Imbalance reduced from 31% to 12%" },
];

export const EXECUTIVE_SUMMARY =
  "The recommended alignment reduces travel burden and improves workload equity while maintaining strong HCP coverage. Territories generated by K-Means were refined under MILP optimization to balance workload, travel efficiency, and Rx potential across all 8 recommended territories.";

// ---------------------------------------------------------------------
// Dataset metadata — used by Data Upload page
// ---------------------------------------------------------------------
export const DATASET_COLUMNS = [
  { name: "hcp_id", type: "String", required: true },
  { name: "hcp_name", type: "String", required: true },
  { name: "latitude", type: "Float", required: true },
  { name: "longitude", type: "Float", required: true },
  { name: "region", type: "String", required: true },
  { name: "rx_potential", type: "Integer", required: true },
  { name: "current_rep", type: "String", required: false },
  { name: "current_territory", type: "String", required: false },
  { name: "workload", type: "Integer", required: true },
  { name: "travel_time", type: "Integer", required: true },
];

export const DEMO_DATASET = {
  fileName: "hcp_territory_data_demo.csv",
  recordCount: HCP_DATA.length,
  columns: DATASET_COLUMNS,
  source: "demo",
};

export function getCleanedDataPreview() {
  return HCP_DATA.filter((h) => !h.duplicate && h.lat && h.rxPotential).slice(0, 8).map((h) => ({
    id: h.id,
    name: h.name,
    lat: h.lat,
    lng: h.lng,
    region: h.region,
    rxPotential: h.rxPotential,
    currentRep: h.currentRep,
    workload: h.workload,
    travelTime: h.travelTime,
    status: "Clean",
  }));
}

// ---------------------------------------------------------------------
// Before / after territory comparison metrics
// ---------------------------------------------------------------------
export const CURRENT_STATE_SUMMARY = {
  territoryCount: 25,
  avgWorkload: 78.4,
  workloadDeviation: 18.4,
  avgTravelTime: 42,
  hcpCoverage: 87,
  rxPotentialBalance: 21,
  totalRxPotential: 184000,
};

export const OPTIMIZED_STATE_SUMMARY = {
  territoryCount: 8,
  avgWorkload: 79.2,
  workloadDeviation: 7.2,
  avgTravelTime: 28,
  hcpCoverage: 96,
  rxPotentialBalance: 9,
  totalRxPotential: 186500,
};

export const WORKLOAD_COMPARISON = [
  { label: "Current", value: CURRENT_STATE_SUMMARY.workloadDeviation, fill: "#94A3B8" },
  { label: "Optimized", value: OPTIMIZED_STATE_SUMMARY.workloadDeviation, fill: "#0FA8A0" },
];

export const TRAVEL_COMPARISON = [
  { label: "Current", minutes: CURRENT_STATE_SUMMARY.avgTravelTime },
  { label: "Optimized", minutes: OPTIMIZED_STATE_SUMMARY.avgTravelTime },
];

export const TERRITORY_COUNT_COMPARISON = [
  { label: "Current Territories", count: CURRENT_STATE_SUMMARY.territoryCount },
  { label: "Optimized Territories", count: OPTIMIZED_STATE_SUMMARY.territoryCount },
];

export const HCP_DISTRIBUTION_COMPARISON = [
  { territory: "T01", current: 52, optimized: 0 },
  { territory: "T02", current: 48, optimized: 0 },
  { territory: "T03", current: 55, optimized: 0 },
  { territory: "T04", current: 47, optimized: 0 },
  { territory: "T05", current: 51, optimized: 0 },
  { territory: "Terr A", current: 0, optimized: 112 },
  { territory: "Terr B", current: 0, optimized: 118 },
  { territory: "Terr C", current: 0, optimized: 105 },
  { territory: "Terr D", current: 0, optimized: 121 },
  { territory: "Terr E", current: 0, optimized: 109 },
];

export const RESULTS_KPIS = [
  { label: "Workload Balance", before: "18.4% deviation", after: "7.2% deviation", improvement: 61, direction: "down" },
  { label: "Travel Efficiency", before: "42 min avg", after: "28 min avg", improvement: 33, direction: "down" },
  { label: "Territory Count", before: "25 territories", after: "8 territories", improvement: 68, direction: "down" },
  { label: "HCP Coverage", before: "87%", after: "96%", improvement: 10, direction: "up" },
  { label: "Rx Potential Balance", before: "21% gap", after: "9% gap", improvement: 57, direction: "down" },
  { label: "Total Rx Potential", before: "184K", after: "186.5K", improvement: 1, direction: "up" },
];

export function getClusterDistribution(clusters) {
  return clusters.map((c, i) => ({
    cluster: c.name,
    hcps: c.hcpCount,
    fill: CLUSTER_COLORS[i % CLUSTER_COLORS.length],
  }));
}
