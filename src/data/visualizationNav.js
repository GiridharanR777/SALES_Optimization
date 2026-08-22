export const VISUALIZATION_OPTIONS = [
  {
    key: "workload",
    to: "/results/workload",
    label: "Workload",
    title: "Workload by Representative",
    description: "Before optimization, after optimization, and target capacity for each representative",
  },
  {
    key: "potential",
    to: "/results/potential",
    label: "Sales Potential",
    title: "Sales Potential by Representative",
    description: "Rx potential before and after optimization",
  },
  {
    key: "balance",
    to: "/results/balance",
    label: "Territory Balance",
    title: "Territory Balance",
    description: "Share of representatives that are under utilized, balanced, or over utilized",
  },
  {
    key: "reassignment",
    to: "/results/reassignments",
    label: "Reassignment",
    title: "Reassignment Distribution",
    description: "Number of doctors moved between representatives",
  },
];
