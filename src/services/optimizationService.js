export const BACKEND_PROCESSING_STAGES = [
  { id: 1, key: "dataset_received", label: "Dataset received" },
  { id: 2, key: "data_validation", label: "Data validation" },
  { id: 3, key: "data_preprocessing", label: "Data preprocessing" },
  { id: 4, key: "geographic_processing", label: "Geographic processing" },
  { id: 5, key: "hcp_relationships", label: "HCP relationships processed" },
  { id: 6, key: "territory_clustering", label: "Territory clustering" },
  { id: 7, key: "business_constraints", label: "Business constraints applied" },
  { id: 8, key: "territory_optimization", label: "Hybrid MILP optimization" },
  { id: 9, key: "final_assignments", label: "Final assignments generated" },
];
