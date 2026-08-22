// =====================================================================
// MOCK OPTIMIZATION DATA — TerritoryIQ
// ---------------------------------------------------------------------
// Centralized mock data store for Sales Territory Optimization & Alignment.
// Structured to mirror the future backend API payloads for seamless integration.
// =====================================================================

// Geographic Hierarchy: Cities and their dependent Regions
export const CITIES_AND_REGIONS = [
  {
    city: "Chennai",
    regions: ["Chennai East", "Chennai West", "Chennai North", "Chennai South"],
  },
  {
    city: "Mumbai",
    regions: ["Mumbai Central", "Mumbai North", "Mumbai South", "Mumbai West"],
  },
  {
    city: "Bangalore",
    regions: ["Bangalore East", "Bangalore West", "Bangalore North", "Bangalore South"],
  },
  {
    city: "Hyderabad",
    regions: ["Hyderabad Central", "Hyderabad East", "Hyderabad West", "Hyderabad North"],
  },
  {
    city: "Delhi",
    regions: ["Delhi North", "Delhi South", "Delhi East", "Delhi West"],
  },
];

// Organization Level Dataset Metadata (Simulated CSV detection stats)
export const DEFAULT_DATASET_INFO = {
  fileName: "sales_operations_hcp_dataset.csv",
  fileSize: "2.4 MB",
  detectedHCPs: 1250,
  salesReps: 25,
  citiesDetected: 5,
  regionsDetected: 20,
  uploadDate: "2026-08-15",
  status: "verified",
};

// Default Optimization Priorities (Business friendly weights)
export const DEFAULT_PRIORITIES = {
  workloadBalance: 45,
  travelEfficiency: 30,
  rxPotential: 25,
};

// Canonical Optimization Result for Chennai -> Chennai West
export const PRIMARY_OPTIMIZATION_RESULT = {
  id: "OPT-2026-0815-01",
  createdAt: "2026-08-15T14:32:00Z",
  status: "Completed",
  regionSummary: {
    city: "Chennai",
    region: "Chennai West",
    hcpCount: 51,
    salesRepCount: 4,
    rxPotential: 31473,
    status: "Optimal",
  },
  prioritiesApplied: {
    workloadBalance: 45,
    travelEfficiency: 30,
    rxPotential: 25,
  },
  beforeAfter: [
    {
      kpi: "Total HCPs",
      before: "51",
      after: "51",
      change: "—",
      trend: "neutral",
      isImproved: null,
    },
    {
      kpi: "Rx Potential",
      before: "31,473",
      after: "31,473",
      change: "—",
      trend: "neutral",
      isImproved: null,
    },
    {
      kpi: "Workload Imbalance",
      before: "88.1%",
      after: "25.2%",
      change: "↓ 62.9%",
      trend: "down",
      isImproved: true,
      highlight: true,
    },
    {
      kpi: "Average Travel Time",
      before: "30.6 min",
      after: "28.5 min",
      change: "↓ 6.9%",
      trend: "down",
      isImproved: true,
    },
    {
      kpi: "Max Rep Workload",
      before: "55",
      after: "45",
      change: "↓ 18.2%",
      trend: "down",
      isImproved: true,
    },
    {
      kpi: "Min Rep Workload",
      before: "20",
      after: "35",
      change: "↑ 75.0%",
      trend: "up",
      isImproved: true,
    },
  ],
  salesRepChanges: [
    {
      repId: "REP013",
      repName: "Sales Rep 13",
      hcpsBefore: 18,
      hcpsAfter: 15,
      workloadBefore: 53,
      workloadAfter: 43,
      travelBefore: "28.5 min",
      travelAfter: "22.7 min",
      status: "Optimized",
    },
    {
      repId: "REP014",
      repName: "Sales Rep 14",
      hcpsBefore: 10,
      hcpsAfter: 12,
      workloadBefore: 31,
      workloadAfter: 35,
      travelBefore: "30.0 min",
      travelAfter: "23.8 min",
      status: "Optimized",
    },
    {
      repId: "REP015",
      repName: "Sales Rep 15",
      hcpsBefore: 16,
      hcpsAfter: 14,
      workloadBefore: 55,
      workloadAfter: 45,
      travelBefore: "29.8 min",
      travelAfter: "29.7 min",
      status: "Optimized",
    },
    {
      repId: "REP016",
      repName: "Sales Rep 16",
      hcpsBefore: 7,
      hcpsAfter: 10,
      workloadBefore: 20,
      workloadAfter: 36,
      travelBefore: "38.7 min",
      travelAfter: "41.0 min",
      status: "Optimized",
    },
  ],
  hcpReassignment: {
    reassignedCount: 11,
    totalHCPs: 51,
    relationshipContinuity: 78.4, // percentage preserved
    continuityPreservedCount: 40,
    sampleReassignments: [
      {
        hcpId: "HCP-1042",
        hcpName: "Dr. Arvind Iyer",
        specialty: "Cardiology",
        previousRep: "REP013",
        newRep: "REP014",
        reason: "Geographic proximity & workload rebalancing",
        rxPotential: 920,
      },
      {
        hcpId: "HCP-1088",
        hcpName: "Dr. Sunita Menon",
        specialty: "Endocrinology",
        previousRep: "REP015",
        newRep: "REP016",
        reason: "Reduced transit time across arterial corridor",
        rxPotential: 840,
      },
      {
        hcpId: "HCP-1115",
        hcpName: "Dr. Vikram Reddy",
        specialty: "Internal Medicine",
        previousRep: "REP013",
        newRep: "REP016",
        reason: "Minimum workload threshold fulfillment",
        rxPotential: 680,
      },
      {
        hcpId: "HCP-1172",
        hcpName: "Dr. Deepa Nair",
        specialty: "Oncology",
        previousRep: "REP015",
        newRep: "REP014",
        reason: "Territory contiguity alignment",
        rxPotential: 1150,
      },
    ],
  },
  optimizationImpact: {
    travelImprovement: "6.9%",
    travelDirection: "down",
    workloadImprovement: "62.9%",
    workloadDirection: "down",
    accountContinuity: "78.4%",
    continuityDirection: "neutral",
    reassignedHCPs: 11,
  },
  completionMessage: {
    title: "Optimization Completed Successfully",
    description:
      "Territory workload and travel were improved with minimal disruption to existing HCP relationships.",
  },
};

// Dynamic Mock Result Generator for Any City & Region Combination
export function generateMockOptimizationResult(city, region, priorities = DEFAULT_PRIORITIES) {
  if (city === "Chennai" && region === "Chennai West") {
    return {
      ...PRIMARY_OPTIMIZATION_RESULT,
      prioritiesApplied: priorities,
    };
  }

  // Generate deterministic variations for other cities/regions
  const hash = (city + region).split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hcpCount = 45 + (hash % 25);
  const repCount = 4 + (hash % 3);
  const rxPotential = 28000 + (hash % 12000);
  const reassignedCount = Math.round(hcpCount * (0.18 + (hash % 10) / 100));
  const continuity = Number((100 - (reassignedCount / hcpCount) * 100).toFixed(1));

  const reps = Array.from({ length: repCount }, (_, i) => {
    const repNum = 10 + (hash % 15) + i;
    const beforeHcp = Math.round(hcpCount / repCount) + (i % 2 === 0 ? 5 : -4);
    const afterHcp = Math.round(hcpCount / repCount) + (i % 2 === 0 ? -1 : 1);
    return {
      repId: `REP0${repNum}`,
      repName: `Sales Rep ${repNum}`,
      hcpsBefore: beforeHcp,
      hcpsAfter: afterHcp,
      workloadBefore: 30 + ((hash + i * 11) % 30),
      workloadAfter: 38 + ((hash + i * 3) % 8),
      travelBefore: `${(28 + (hash % 12) + i * 2.1).toFixed(1)} min`,
      travelAfter: `${(24 + (hash % 6) + i * 1.4).toFixed(1)} min`,
      status: "Optimized",
    };
  });

  return {
    id: `OPT-${new Date().getFullYear()}-${hash}`,
    createdAt: new Date().toISOString(),
    status: "Completed",
    regionSummary: {
      city,
      region,
      hcpCount,
      salesRepCount: repCount,
      rxPotential,
      status: "Optimal",
    },
    prioritiesApplied: priorities,
    beforeAfter: [
      {
        kpi: "Total HCPs",
        before: String(hcpCount),
        after: String(hcpCount),
        change: "—",
        trend: "neutral",
        isImproved: null,
      },
      {
        kpi: "Rx Potential",
        before: rxPotential.toLocaleString(),
        after: rxPotential.toLocaleString(),
        change: "—",
        trend: "neutral",
        isImproved: null,
      },
      {
        kpi: "Workload Imbalance",
        before: `${(75 + (hash % 20)).toFixed(1)}%`,
        after: `${(22 + (hash % 10)).toFixed(1)}%`,
        change: `↓ ${(52 + (hash % 18)).toFixed(1)}%`,
        trend: "down",
        isImproved: true,
        highlight: true,
      },
      {
        kpi: "Average Travel Time",
        before: `${(32 + (hash % 8)).toFixed(1)} min`,
        after: `${(26 + (hash % 5)).toFixed(1)} min`,
        change: `↓ ${(8 + (hash % 8)).toFixed(1)}%`,
        trend: "down",
        isImproved: true,
      },
      {
        kpi: "Max Rep Workload",
        before: String(54 + (hash % 10)),
        after: String(44 + (hash % 5)),
        change: `↓ ${(15 + (hash % 8)).toFixed(1)}%`,
        trend: "down",
        isImproved: true,
      },
      {
        kpi: "Min Rep Workload",
        before: String(22 - (hash % 5)),
        after: String(34 + (hash % 4)),
        change: `↑ ${(60 + (hash % 25)).toFixed(1)}%`,
        trend: "up",
        isImproved: true,
      },
    ],
    salesRepChanges: reps,
    hcpReassignment: {
      reassignedCount,
      totalHCPs: hcpCount,
      relationshipContinuity: continuity,
      continuityPreservedCount: hcpCount - reassignedCount,
      sampleReassignments: [
        {
          hcpId: `HCP-${1000 + hash}`,
          hcpName: "Dr. K. Ramanathan",
          specialty: "Cardiology",
          previousRep: reps[0]?.repId || "REP013",
          newRep: reps[1]?.repId || "REP014",
          reason: "Geographic proximity & workload balance",
          rxPotential: 910,
        },
        {
          hcpId: `HCP-${1020 + hash}`,
          hcpName: "Dr. S. Meenakshi",
          specialty: "Neurology",
          previousRep: reps[2]?.repId || "REP015",
          newRep: reps[0]?.repId || "REP013",
          reason: "Travel distance optimization",
          rxPotential: 830,
        },
      ],
    },
    optimizationImpact: {
      travelImprovement: `${(7 + (hash % 7)).toFixed(1)}%`,
      travelDirection: "down",
      workloadImprovement: `${(55 + (hash % 15)).toFixed(1)}%`,
      workloadDirection: "down",
      accountContinuity: `${continuity}%`,
      continuityDirection: "neutral",
      reassignedHCPs: reassignedCount,
    },
    completionMessage: {
      title: "Optimization Completed Successfully",
      description:
        "Territory workload and travel were improved with minimal disruption to existing HCP relationships.",
    },
  };
}

// Optimization History (Runs log)
export const INITIAL_OPTIMIZATION_HISTORY = [
  {
    id: "OPT-2026-0815-01",
    date: "Aug 15, 2026",
    time: "02:32 PM",
    city: "Chennai",
    region: "Chennai West",
    status: "Completed",
    hcps: 51,
    salesReps: 4,
    rxPotential: "31,473",
    improvement: "62.9% workload improvement",
    travelReduction: "6.9%",
    continuity: "78.4%",
  },
  {
    id: "OPT-2026-0812-02",
    date: "Aug 12, 2026",
    time: "11:15 AM",
    city: "Mumbai",
    region: "Mumbai South",
    status: "Completed",
    hcps: 64,
    salesReps: 5,
    rxPotential: "48,200",
    improvement: "58.4% workload improvement",
    travelReduction: "11.2%",
    continuity: "82.0%",
  },
  {
    id: "OPT-2026-0808-03",
    date: "Aug 08, 2026",
    time: "04:45 PM",
    city: "Bangalore",
    region: "Bangalore East",
    status: "Completed",
    hcps: 48,
    salesReps: 4,
    rxPotential: "36,890",
    improvement: "64.1% workload improvement",
    travelReduction: "8.5%",
    continuity: "76.5%",
  },
  {
    id: "OPT-2026-0728-04",
    date: "Jul 28, 2026",
    time: "10:20 AM",
    city: "Delhi",
    region: "Delhi South",
    status: "Completed",
    hcps: 72,
    salesReps: 6,
    rxPotential: "54,120",
    improvement: "61.7% workload improvement",
    travelReduction: "9.3%",
    continuity: "80.2%",
  },
  {
    id: "OPT-2026-0715-05",
    date: "Jul 15, 2026",
    time: "03:10 PM",
    city: "Hyderabad",
    region: "Hyderabad Central",
    status: "Completed",
    hcps: 58,
    salesReps: 5,
    rxPotential: "41,350",
    improvement: "57.3% workload improvement",
    travelReduction: "7.8%",
    continuity: "84.1%",
  },
];

// Enterprise Overview Dashboard KPIs
export const DASHBOARD_OVERVIEW_KPIS = {
  totalHCPs: 1250,
  salesRepresentatives: 25,
  regions: 5,
  currentTerritories: 25,
  avgWorkload: 78.4,
  avgTravelTime: 42,
  totalRxPotential: "184K",
};
